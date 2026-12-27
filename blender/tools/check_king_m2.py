"""Verify installed King default against Blender and record 6C bone samples."""

import json
import sys
from pathlib import Path

import bpy
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import ASSETS, ROOT, verify

source = ASSETS / "characters/king"
library = ASSETS / "animations/humanoid/king"
lock = json.loads((source / "runtime.json").read_text())
report = ROOT / "artifacts/king-m2"
report.mkdir(parents=True, exist_ok=True)


def meshes(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    return {
        obj.data.name: positions(obj.evaluated_get(graph)) * 1000
        for obj in scene.objects
        if obj.type == "MESH" and obj.data.name in lock["triangles"]
    }


bpy.ops.wm.open_mainfile(
    filepath=str(verify(source / "runtime.blend", lock["sha256"]["runtime.blend"])),
    load_ui=False,
    use_scripts=False,
)
scene = bpy.context.scene
if scene.frame_current != 0 or scene.render.fps != 30:
    raise ValueError("Expected the standing pose at 30 fps")
expected = meshes(scene)
bones = scene.objects["ARM_King"].pose.bones
tracks = []
for f in range(scene.frame_end + 1):
    scene.frame_set(f)
    tracks.append({b.name: list(b.head * 1000) for b in bones if b.bone.use_deform})
if len(tracks[0]) != lock["bones"]:
    raise ValueError("Deformation skeleton changed")

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(
    filepath=str(verify(library / "model.glb", lock["sha256"]["model.glb"])),
    disable_bone_shape=True,
)
actual = meshes(bpy.context.scene)
if actual.keys() != expected.keys() or expected.keys() != lock["triangles"].keys():
    raise ValueError((actual.keys(), expected.keys()))
# UV seams split vertices during glTF export. Compare both point clouds.
for name, points in expected.items():
    restored = actual[name]
    peak = 0
    for a, b in [(points, restored), (restored, points)]:
        tree = KDTree(len(a))
        for i, v in enumerate(a):
            tree.insert(v, i)
        tree.balance()
        peak = max(peak, max(tree.find(v)[2] for v in b))
    print(name, peak, "mm", flush=True)
    if peak > 0.005:
        raise ValueError("Standing pose mismatch: " + name)
(report / "tracks.json").write_text(json.dumps(tracks))
