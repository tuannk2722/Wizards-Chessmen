"""Measure r12 against the approved static knight in attack-local millimetres."""

import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
assert re.fullmatch(r"[\w-]+", sys.argv[-1])
out = ROOT / "artifacts/m2" / sys.argv[-1]
out.mkdir(parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
distance = math.hypot(60, 60)
advance = 10


def load(path):
    bpy.ops.import_scene.gltf(filepath=str(ROOT / path), import_pack_images=False)


load("artifacts/6e/m2/motion.glb")
chair = scene.objects["ThroneMesh"]
bpy.data.objects.remove(scene.objects["Probe55"], do_unlink=True)
queen = set(scene.objects)
load("artifacts/knight-runtime/r6/48/knight.glb")
knight = set(scene.objects) - queen
for ob in knight:
    if ob.type == "ARMATURE":
        ob.data.pose_position = "REST"
    if not ob.parent:
        ob.matrix_world = (
            Matrix.Translation((0, -distance / 1000, 0))
            @ Matrix.Rotation(3 * math.pi / 4, 4, "Z")
            @ ob.matrix_world
        )
scene.frame_set(0)


def tree(obj, offset=0):
    obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    verts = [
        (obj.matrix_world @ v.co) * 1000 - Vector((0, offset, 0))
        for v in obj.data.vertices
    ]
    faces = [p.vertices[:] for p in obj.data.polygons]
    return BVHTree.FromPolygons(verts, faces, all_triangles=True), verts, faces


targets = {
    o.name: tree(o)[0] for o in sorted(knight, key=lambda x: x.name) if o.type == "MESH"
}


def sample(f):
    scene.frame_set(int(f), subframe=f - int(f))
    return tree(chair, advance)


def contacts(data):
    return {
        name: pairs
        for name, target in targets.items()
        if (pairs := data[0].overlap(target))
    }


def xyz(v):
    return [v.x, v.z, -v.y]


for i in range(4 * 24, 4 * 115):
    if contacts(sample(i / 4)):
        break
else:
    raise ValueError("Miss")
lo, hi = (i - 1) / 4, i / 4
for _ in range(12):
    mid = (lo + hi) / 2
    if contacts(sample(mid)):
        hi = mid
    else:
        lo = mid
data = sample(hi)
name, pairs = next(iter(contacts(data).items()))
tri = data[2][pairs[0][0]]
index = min(tri, key=lambda v: targets[name].find_nearest(data[1][v])[3])
point, _, _, gap = targets[name].find_nearest(data[1][index])
direction = (data[1][index] - sample(hi - 0.1)[1][index]).normalized()
report = {
    "attackReach": distance - advance,
    "impactFrame": hi,
    "impactPoint": xyz(point),
    "impactDir": xyz(direction),
    "force": 1,
    "surface": name,
    "vertexGap": gap,
    "sweep": {
        str(i / 4): list(contacts(sample(i / 4))) for i in range(int(hi * 4), 4 * 99)
    },
}
print(report)
assert gap < 3 and hi > 89
(out / "impact.json").write_text(json.dumps(report, indent=2))
