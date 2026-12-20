"""Build single-draw load proxies from the centered M3B studies, in metres."""

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import REPORTS, master

OUT = REPORTS / "queen-runtime"


def shell(points):
    # Sample the dense M3B sculpts into a common 0.65 mm grid. Close thin
    # seams before extracting a single exterior for a rigid load proxy.
    step = 0.00065
    origin = points.min(0) - step * 4
    cells = np.rint((points - origin) / step).astype(int)
    grid = np.zeros(cells.max(0) + 5, dtype=bool)
    grid[tuple(cells.T)] = True

    def dilate(mask):
        for axis in range(3):
            mask = mask | np.roll(mask, -1, axis) | np.roll(mask, 1, axis)
        return mask

    grid = ~dilate(~dilate(dilate(grid)))
    outside = np.zeros_like(grid)
    outside[0] = True
    while True:
        old = outside
        outside = dilate(old) & ~grid
        if np.array_equal(outside, old):
            break
    vertices = []
    for axis in range(3):
        a, b, c = np.roll(np.eye(3, dtype=int), -axis, axis=0)
        for sign in (-1, 1):
            centers = np.argwhere(~outside & np.roll(outside, -sign, axis))
            corners = np.array(
                [a * sign - b - c, a * sign + b - c, a * sign + b + c, a * sign - b + c]
            )
            vertices.append(centers[:, None, :] * 2 + corners[None, ::sign, :])
    xyz, ids = np.unique(
        np.concatenate(vertices).reshape(-1, 3), axis=0, return_inverse=True
    )
    return xyz * step * 0.5 + origin, ids.reshape(-1, 4)


def proxy(name, count):
    path = master(f"m3b/centered/{name}.blend")
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    xyz = np.concatenate(
        [positions(o) for o in bpy.context.scene.objects if o.type == "MESH"]
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mesh = bpy.data.meshes.new(name)
    verts, faces = shell(xyz)
    mesh.from_pydata(verts.tolist(), [], faces.tolist())
    mesh.validate()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    smooth = obj.modifiers.new("Relax", "SMOOTH")
    smooth.iterations = 6
    smooth.factor = 0.8
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    mesh = obj.data
    mesh.calc_loop_triangles()
    mod = obj.modifiers.new("Budget", "DECIMATE")
    mod.ratio = min(1, count / len(mesh.loop_triangles))
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.shade_smooth()
    print(name, len(obj.data.polygons), flush=True)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / (name + ".glb")),
        use_selection=True,
        export_animations=False,
        export_materials="NONE",
    )


OUT.mkdir(exist_ok=True, parents=True)
for name, count in {
    "pawn": 3000,
    "rook": 7000,
    "bishop": 8000,
    "knight": 12000,
    "king": 12000,
}.items():
    proxy(name, count)
