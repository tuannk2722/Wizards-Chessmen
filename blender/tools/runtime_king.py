"""4D comparison meshes. Reduce in memory before binding the 4C correctives."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.king.binding import weights
from characters.king.garments import shell
from motion_king import build
from pipeline.geometry.inspect_mesh import inspect_mesh, positions
from pipeline.rigging.skin import skin
from pipeline.sources import REPORTS

OUT = REPORTS / "king-4d"
# Independent of the character budget, identical across all three tests.
PROPS = {"SwordMesh": 4800, "ScabbardMesh": 3200, "KingThroneMesh": 12000}
RINGS = {12: ((12, 36), (10, 14)), 16: ((14, 42), (12, 16)), 20: ((16, 48), (14, 18))}
SHARES = {"Tunic": 5, "Belt": 2, "Crown": 7, "HairBeard": 9, "Cloak": 20}


def garment(obj, rig, dims):
    # The two skins share the 4A sampling grid. Keep both endpoints and
    # generate matching returns even at the lowest circumferential resolution.
    robe = obj.name == "Robe"
    grid = positions(obj).reshape(2, 99 if robe else 101, -1, 3).astype(float) * 1000
    h, w = dims
    rows = np.linspace(0, grid.shape[1] - 1, h).round().astype(int)
    cols = np.linspace(0, grid.shape[2], w, endpoint=False).round().astype(int)
    xyz, faces = shell(*grid[:, rows][:, :, cols])
    if obj.name == "Sleeve_R":
        faces = faces[:, ::-1]
    obj.modifiers.clear()
    obj.vertex_groups.clear()
    mesh = obj.data
    mesh.clear_geometry()
    mesh.from_pydata((xyz / 1000).tolist(), [], faces.tolist(), shade_flat=False)
    groups = weights(obj.name, xyz, None)
    skin(obj, rig, xyz, groups, dict.fromkeys(groups, np.eye(4)))


def collapse(obj, budget, bound=True):
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    mesh = obj.data
    for uv in list(mesh.uv_layers):
        mesh.uv_layers.remove(uv)
    mod = obj.modifiers.new("Runtime", "DECIMATE")
    mod.ratio = budget / (len(mesh.loops) - 2 * len(mesh.polygons))
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    if bound:
        bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
        bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    obj.select_set(False)
    if obj.name == "Body":
        for v in obj.data.vertices:
            if v.co.z < 0.00035:
                v.co.z = 0


def run(level):
    out = OUT / str(level)
    counts = {}

    def measure(obj):
        data = inspect_mesh(obj)
        counts[obj.name] = data["triangles"]
        print(obj.name, counts[obj.name], flush=True)
        if obj.name not in PROPS:
            for v in obj.data.vertices:
                if len(v.groups) > 4 or abs(sum(g.weight for g in v.groups) - 1) > 1e-5:
                    raise ValueError(obj.name)

    def character(scene):
        bpy.ops.object.select_all(action="DESELECT")
        robe, sleeve = RINGS[level]
        for name, dims in [("Robe", robe), ("Sleeve_L", sleeve), ("Sleeve_R", sleeve)]:
            obj = scene.objects[name]
            garment(obj, scene.objects["ARM_King"], dims)
            measure(obj)
        for name, percent in SHARES.items():
            obj = scene.objects[name]
            collapse(obj, level * 10 * percent)
            measure(obj)
        body = scene.objects["Body"]
        collapse(body, level * 1000 - sum(counts.values()))
        measure(body)
        if abs(sum(counts.values()) - level * 1000) > 4:
            raise ValueError(counts)
        bpy.context.view_layer.objects.active = scene.objects["ARM_King"]

    def props(scene):
        for name, budget in PROPS.items():
            obj = scene.objects[name]
            collapse(obj, budget, False)
            measure(obj)
        bpy.context.view_layer.objects.active = scene.objects["ARM_King"]

    build(out, character, props)
    (out / "triangles.json").write_text(json.dumps(counts, indent=2))


if __name__ == "__main__":
    for level in sys.argv[sys.argv.index("--") + 1 :]:
        run(int(level))
