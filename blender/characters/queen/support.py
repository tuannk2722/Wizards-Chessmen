"""Reusable seated hip fold and independent cuff compression for Queen."""

import bpy
import numpy as np
from pipeline.geometry.inspect_mesh import positions


def update(rig):
    rig.update_tag()
    bpy.context.view_layer.update()


def evaluated(obj):
    return positions(obj.evaluated_get(bpy.context.evaluated_depsgraph_get())) * 1000


def corrective(obj, rig, name, target, control):
    # Invert the blended skin matrix per point to express pressure in bind space.
    rest = positions(obj) * 1000
    matrices = np.array(
        [
            (
                rig.pose.bones[g.name].matrix
                @ rig.data.bones[g.name].matrix_local.inverted()
            ).to_3x3()
            for g in obj.vertex_groups
        ]
    )
    blend = np.zeros((len(rest), 3, 3))
    for v in obj.data.vertices:
        for g in v.groups:
            blend[v.index] += g.weight * matrices[g.group]
    delta = np.linalg.solve(blend, (target - evaluated(obj))[..., None]).squeeze(-1)
    if obj.data.shape_keys:
        raise ValueError(f"Unexpected existing corrective on {obj.name}")
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name=name, from_mix=False)
    key.data.foreach_set("co", ((rest + delta) * 0.001).ravel())
    control[name] = 0.0
    control.id_properties_ui(name).update(min=0.0, max=1.0, default=0.0)
    curve = key.driver_add("value")
    curve.keyframe_points.clear()
    var = curve.driver.variables.new()
    var.name = "pressure"
    var.targets[0].id = rig
    var.targets[0].data_path = control.path_from_id() + f'["{name}"]'
    curve.driver.expression = "pressure"
    control[name] = 1.0
    update(rig)
