"""Measure evaluated surfaces and record matching views for the mounted study."""

import json
import math
import sys
from itertools import combinations
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.form import RIDER
from characters.knight.rig import CX
from knight_review import folder
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import verify
from review_camera import review_camera

SUPPORTS = [
    (RIDER, b) for b in ("seat", "frameL", "frameR", "knight_spear", "knight_shield")
]
SUPPORTS += [
    ("horse", "seat"),
    ("seat", "strapL"),
    ("seat", "strapR"),
    ("frameL", "strapL"),
    ("frameR", "strapR"),
]
EXTRA = [(RIDER, "knight_rider." + n) for n in ("fabric", "sleeveL", "sleeveR")] + [
    ("seat", "knight_rider.fabric")
]


def pair(a, b):
    return "/".join(sorted((a, b)))


def surfaces(objs, deps):
    trees = {n: BVHTree.FromObject(o, deps) for n, o in objs.items()}
    found = {}
    for a, b in combinations(sorted(objs), 2):
        hits = trees[a].overlap(trees[b])
        if hits:
            polygons = objs[a].evaluated_get(deps).data.polygons
            p = np.asarray([polygons[i].center for i, _ in hits]) * 1000
            found[pair(a, b)] = {
                "pairs": len(hits),
                "low": p.min(0).tolist(),
                "high": p.max(0).tolist(),
            }
    return found


def capture(scene, objs, cam, folder, frame):
    omit = {"knight_shield"}
    off = {n for n in objs if not n.startswith("knight_rider.")}
    views = {str(a): (a, 0, (0, 0, 43), 100, set()) for a in (0, 45, 90, 180, 270, 315)}
    views.update(
        {
            "saddle": (154, 8, (-1, 3.4, 45), 47, omit),
            "spear": (-42, 12, (-15.44, -4.51, 47.05), 22, set()),
            "handle": (-12, 48, (10, -8.8, 54.5), 16, set()),
            "sole": (-4, -28, (-1, -6.6, 28.2), 48, omit | {"horse", "seat"}),
            "below": (0, -82, (0, 0, 17), 72, set()),
            "under": (15, -68, (-1.3, 2.4, 46), 36, off),
            "rider": (28, -15, (-1, 0, 54), 80, set(objs) - {RIDER}),
            "horse": (85, 4, (-1, 0, 30), 68, set(objs) - {"horse"}),
            "knees": (-50, 3, (-1, 0, 13.5), 52, set(objs) - {"horse"}),
            "cuff": (-70, -28, (-12, 0, 54), 26, omit),
        }
    )
    for name, (yaw, pitch, target, width, hide) in views.items():
        for n, o in objs.items():
            o.hide_render = n in hide
        a, b = map(math.radians, (yaw, pitch))
        axis = Vector(
            (math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))
        )
        cam.location = Vector(target) * 0.001 + axis * 0.25
        cam.rotation_euler = (-axis).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = width * 0.001
        scene.render.filepath = str(folder / f"{frame}-{name}.png")
        bpy.ops.render.render(write_still=True)
    for o in objs.values():
        o.hide_render = False


def run(out, level, render):
    report = json.loads((out / (level + ".json")).read_text())
    path = verify(out / (level + ".blend"), report["blendSha256"])
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    objs = {o.name: o for o in scene.objects if o.type == "MESH"}
    if render:
        dest = out / (level + "-views")
        dest.mkdir()
        cam = review_camera(scene, 600, (0.86, 0.72, 0.50))
        scene.display.render_aa = "5"
        scene.display.shading.cavity_type = "BOTH"
        scene.display.shading.show_specular_highlight = False
        for frame in (1, 31, 61):
            scene.frame_set(frame)
            capture(scene, objs, cam, dest, frame)
        return
    results = {}
    errors = []
    base = positions(objs["horse"]) * 1000
    footprints = []
    for s in (1, -1):
        for t in (1, -1):
            mask = (
                ((base[:, 0] - CX) * s > 0) & (base[:, 1] * t > 0) & (base[:, 2] < 0.1)
            )
            footprints.append(mask)
    for frame in (1, 16, 31, 46, 61, 76, 91):
        scene.frame_set(frame)
        deps = bpy.context.evaluated_depsgraph_get()
        horse = positions(objs["horse"].evaluated_get(deps)) * 1000
        drift = [
            float(np.linalg.norm(horse[m] - base[m], axis=1).max()) for m in footprints
        ]
        if max(drift) > 0.001 or abs(horse[:, 2].min()) > 0.001:
            errors.append(f"hoof {frame}")
        row = results[frame] = {
            "hoovesMm": drift,
            "bones": {
                b.name: list(b.head * 1000) for b in rig.pose.bones if b.bone.use_deform
            },
        }
        if frame in (1, 31, 61):
            found = row["contacts"] = surfaces(objs, deps)
            lost = {pair(*p) for p in SUPPORTS} - found.keys()
            extra = found.keys() - {pair(*p) for p in SUPPORTS + EXTRA}
            print(frame, "missing", lost, "extra", extra, flush=True)
            if lost or extra:
                errors.append(f"contacts {frame}: {lost} {extra}")
    (out / (level + "-checks.json")).write_text(
        json.dumps({"samples": results, "errors": errors}, indent=2)
    )
    if errors:
        raise ValueError(errors)


if __name__ == "__main__":
    take, level, *opts = sys.argv[sys.argv.index("--") + 1 :]
    if level not in ("master", "preview"):
        raise ValueError(level)
    run(folder(take).parents[1] / "knight-rig" / take, level, opts == ["--render"])
