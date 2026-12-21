"""Reduce a working mesh before armature evaluation and corrective shapes."""

import bpy
import numpy as np
from pipeline.geometry.inspect_mesh import values


def collapse(obj, budget, *, bound=True, sole=None):
    mesh = obj.data
    if mesh.shape_keys or budget <= 0:
        raise ValueError(f"Invalid reduction input: {obj.name}")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    for layer in list(mesh.uv_layers):
        mesh.uv_layers.remove(layer)
    mod = obj.modifiers.new("Runtime", "DECIMATE")
    mod.ratio = budget / (len(mesh.loops) - 2 * len(mesh.polygons))
    mod.use_collapse_triangulate = True
    bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    if bound:
        bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
        bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    obj.select_set(False)
    if sole is not None:
        for vertex in obj.data.vertices:
            if vertex.co.z < sole:
                vertex.co.z = 0


def check_closed(obj):
    mesh = obj.data
    sides = values(mesh.loops, "edge_index")
    if not len(sides) or not np.all(np.bincount(sides, minlength=len(mesh.edges)) == 2):
        raise ValueError(f"Non-manifold edges on {obj.name}")
