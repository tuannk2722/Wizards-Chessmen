"""Freeze approved King r11 in native rig units for the 70 mm board."""

import json
import re
import sys
from pathlib import Path

import bpy

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from king_lap import measure, points, review
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import triangle_indices
from pipeline.sources import ASSETS, ROOT, verify

take = sys.argv[-1]
assert bpy.app.background and re.fullmatch(r"f-[a-z0-9-]+", take)
lock = json.loads((ASSETS / "characters/king/lap.json").read_bytes())
scale = json.loads((ASSETS / "scale.json").read_bytes())
assert lock["status"] == "approved" and scale["take"] == lock["scaleTake"]
assert scale["percent"]["k"] == lock["percent"]
src = ROOT / "artifacts/king-lap" / lock["take"]
path = verify(src / "m2/king.blend", lock["sha256"]["m2/king.blend"])
out = ROOT / "artifacts/scale-review" / take
out.mkdir()
bpy.ops.wm.open_mainfile(filepath=str(path), use_scripts=False, load_ui=False)
scene = bpy.context.scene
scene.frame_set(lock["frame"])
bpy.ops.object.select_all(action="DESELECT")
# The nine skinned layers retain the approved UVs and all evaluated vertices.
# Only the high resolution rigid props are reduced for use at board distance.
original = points(scene)["ScabbardMesh"]
for name, count in [
    ("KingThroneMesh", 16000),
    ("SwordMesh", 10000),
    ("ScabbardMesh", 22000),
]:
    obj = scene.objects[name]
    bpy.context.view_layer.objects.active = obj
    mod = obj.modifiers.new("Board", "DECIMATE")
    obj.data.calc_loop_triangles()
    mod.ratio = count / len(obj.data.loop_triangles)
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.context.view_layer.update()
result = measure(scene, out, lock["percent"] / 100)
# Collapsing long, flat triangles removes vertices in the bearing area.
# Sample the two surfaces on identical vertical rays before and after.
v = points(scene)
shell, robe = [
    BVHTree.FromPolygons(
        v[n], triangle_indices(scene.objects[n].data), all_triangles=True
    )
    for n in ("ScabbardMesh", "Robe")
]
for side, sign in (("R", -1), ("L", 1)):
    gaps = []
    for x, y, z in original:
        if 1 < sign * x < 10 and z < 38.5:
            base = shell.ray_cast((x, y, 29), (0, 0, 1))[0]
            top = robe.ray_cast((x, y, 45), (0, 0, -1))[0]
            if base and top:
                gaps.append((base.z - top.z) * lock["percent"] / 100)
    print("Measured", side, min(gaps), flush=True)
    assert -0.15 <= min(gaps) <= 0
    result["lapMm"]["ScabbardMesh_" + side] = min(gaps)
(out / "checks.json").write_text(json.dumps(result, indent=2))
for group in ("lapMm", "handMm", "armrestMm"):
    assert all(-0.15 <= d <= 0 for d in result[group].values()), result[group]
review(scene, out)
for obj in scene.objects:
    if obj.type == "MESH":
        obj.hide_render = False
        obj.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=str(out / "lap.glb"),
    use_selection=True,
    export_animations=False,
    export_apply=True,
    export_skins=False,
    export_morph=False,
    export_materials="NONE",
)
