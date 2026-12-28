"""Read both M2 scenes without changing their approved rigs, meshes or clips."""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import ASSETS, verify
from review_camera import review_camera
from scale_rook import room


def measure(name, out):
    src = ASSETS / "characters" / name
    lock = json.loads((src / "runtime.json").read_bytes())
    path = verify(src / "runtime.blend", lock["sha256"]["runtime.blend"])
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    layers = [scene.objects[key] for key in lock["triangles"]]
    camera = review_camera(scene, 420, (0.77, 0.62, 0.41))
    camera.data.ortho_scale = 0.14
    track = []
    for f in range(197):
        # Global frames in each production scene. The Queen's two clips share F92.
        scene.frame_set(
            301 + f if name == "king" else (210 + f if f <= 92 else 423 + f - 92)
        )
        graph = bpy.context.evaluated_depsgraph_get()
        points = (
            np.concatenate([positions(o.evaluated_get(graph)) for o in layers]) * 1000
        )
        track.append(np.ptp(points, axis=0).tolist())
        if f == 0:
            x, y, _ = (points.min(axis=0) + points.max(axis=0)) / 2000
            target = Vector((x, y, 0.056))
        if f not in (0, 55, 92, 132, 196):
            continue
        for deg in (0, 90, -90, 180, -35):
            angle = math.radians(deg)
            offset = Vector(
                (math.sin(angle), -math.cos(angle), 0.22 if deg == -35 else 0)
            )
            camera.location = target + offset
            camera.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
            scene.render.filepath = str(out / f"{name}-{f}-{deg}.png")
            bpy.ops.render.render(write_still=True)
    return track


(take,) = sys.argv[sys.argv.index("--") + 1 :]
dest = room(take) / "blender-balance"
dest.mkdir()
data = {name: measure(name, dest) for name in ("queen", "king")}
(dest / "body.json").write_text(json.dumps(data, indent=2))
print("F92", {k: v[92] for k, v in data.items()})
