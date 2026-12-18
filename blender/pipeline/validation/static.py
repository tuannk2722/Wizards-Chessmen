"""Check geometry before exporting, then compare the reopened GLB corner by corner."""
from itertools import combinations

import bpy
import numpy as np
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

from pipeline.geometry.inspect_mesh import inspect_mesh, positions, values


def corners(obj):
    mesh = obj.data
    mesh.calc_loop_triangles()
    faces = values(mesh.loop_triangles, "vertices", 3)
    loops = values(mesh.loop_triangles, "loops", 3)
    uv = values(mesh.uv_layers.active.data, "uv", 2, np.float32)[loops]
    return positions(obj) * 1000, faces, uv


def validate_meshes(parts, expected):
    total = 0
    trees, original = {}, {}
    for obj, config in parts.items():
        name = obj.name
        info = inspect_mesh(obj)
        if (info["boundary"] != config["boundary"] or info["ngons"] or info["multiFaceEdges"]
                or info["looseEdges"] or info["looseVertices"] or info["minMm"][2] < -0.001
                or obj.matrix_world != Matrix.Identity(4) or obj.modifiers or obj.data.shape_keys):
            raise ValueError(f"Geometry changed: {name} {info}")
        vertices, faces, uv = corners(obj)
        if not np.isfinite(uv).all():
            raise ValueError(name)
        tree = BVHTree.FromPolygons(vertices.tolist(), faces.tolist(), all_triangles=True)
        for a, b in tree.overlap(tree):
            if a < b and set(faces[a]).isdisjoint(faces[b]):
                raise ValueError(f"Self intersection: {name}")
        trees[name] = tree
        original[name] = (vertices[faces], uv)
        total += len(faces)
    for a, b in combinations(trees, 2):
        if trees[a].overlap(trees[b]):
            raise ValueError(f"Layer intersection: {a} / {b}")
    if total != expected:
        raise ValueError(f"{total} triangles, expected {expected}")
    return original


def check_export(file, original):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(file))
    meshes = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    if original.keys() != meshes.keys():
        raise ValueError(f"GLB mesh mismatch: {list(meshes)}")
    delta = 0
    for name, obj in meshes.items():
        xyz, uv = original[name]
        verts, faces, imported_uv = corners(obj)
        np.testing.assert_allclose(imported_uv, uv, rtol=0, atol=1e-6)
        np.testing.assert_allclose(verts[faces], xyz, rtol=0, atol=1e-4)
        delta = max(delta, float(abs(verts[faces] - xyz).max()))
    return delta
