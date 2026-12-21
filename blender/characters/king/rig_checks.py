"""Static, reversible probes on a reopened King rig. No animation action."""

from math import radians

import bpy
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.validation.limbs import check_ik, check_master

from .binding import DIGITS, SIDES


def update(rig):
    rig.update_tag()
    bpy.context.view_layer.update()


def snapshot(rig, parts):
    update(rig)
    graph = bpy.context.evaluated_depsgraph_get()
    limits = {}
    for obj in parts:
        pts = positions(obj.evaluated_get(graph)) * 1000
        limits[obj.name] = [pts.min(0).tolist(), pts.max(0).tolist()]
    # The hanging robe must clear both knees and both shoes in every probe.
    trees = []
    for name in ("Body", "Robe"):
        obj = rig.users_scene[0].objects[name].evaluated_get(graph)
        xyz = positions(obj) * 1000
        trees.append(
            BVHTree.FromPolygons(
                xyz.tolist(), triangle_indices(obj.data).tolist(), all_triangles=True
            )
        )
    if trees[0].overlap(trees[1]):
        raise ValueError("Body breaches robe")
    # World-space skin deltas, conjugated into glTF coordinates by the viewer.
    matrices = {
        b.name: [list(row) for row in b.matrix @ b.bone.matrix_local.inverted()]
        for b in rig.pose.bones
        if b.bone.use_deform
    }
    return {"bounds": limits, "deltas": matrices}


def verify(scene, parts):
    rig = scene.objects["ARM_King"]
    pose = rig.pose.bones
    update(rig)
    check_master(rig, parts)
    if any(len(obj.modifiers) != 1 for obj in parts):
        raise ValueError("Unexpected King modifier stack")

    def neutral():
        update(rig)
        graph = bpy.context.evaluated_depsgraph_get()
        return max(
            float(abs(positions(o.evaluated_get(graph)) - positions(o)).max()) * 1000
            for o in parts
        )

    rest = neutral()
    probes = {"rest": snapshot(rig, parts)}

    def inspect(name, amount):
        if amount == 1 and name in ("IK_Hand_L", "IK_Foot_R"):
            probes[name] = snapshot(rig, parts)

    ik = check_ik(rig, SIDES, inspect, tolerance=2e-6)
    for s, sign in SIDES.items():
        hand = pose["CTRL_Hand_" + s]
        hand["Grip"] = 0.32
        hand["Oppose"] = 0.25
        hand["Spread"] = 0.12
        pose["CTRL_Forearm_" + s].rotation_euler.x = radians(-24)
        pose["CTRL_Hand_" + s].rotation_euler.z = radians(6 * sign)
    probes["arms"] = snapshot(rig, parts)
    for s in SIDES:
        hand = pose["CTRL_Hand_" + s]
        hand["Grip"] = hand["Oppose"] = hand["Spread"] = 0.0
        pose["CTRL_Forearm_" + s].matrix_basis = Matrix.Identity(4)
        hand.matrix_basis = Matrix.Identity(4)
        for d in DIGITS:
            for i in range(1, 4):
                name = f"{d}_{i:02d}_{s}"
                ctrl = pose["CTRL_" + name]
                update(rig)
                start = pose[name].tail.copy()
                ctrl.rotation_euler.y = 0.1
                update(rig)
                if (pose[name].tail - start).length < 0.00001:
                    raise ValueError("Inactive " + name)
                ctrl.rotation_euler.y = 0
    for s in SIDES:
        pose["CTRL_IK_Foot_" + s]["IK"] = 1.0
    pose["CTRL_Pelvis"].location.z = -0.0006
    probes["support"] = snapshot(rig, parts)
    feet = {
        s: (pose["Foot_" + s].head - pose["CTRL_IK_Foot_" + s].head).length * 1000
        for s in SIDES
    }
    pose["CTRL_Pelvis"].location.z = 0
    for s in SIDES:
        pose["CTRL_IK_Foot_" + s]["IK"] = 0.0
    error = max(rest, neutral())
    if error > 0.001 or max(feet.values()) > 0.01:
        raise ValueError((error, feet))
    return {
        "ikMm": ik,
        "supportMm": feet,
        "neutralMm": error,
        "poses": probes,
        "controls": sum(b.name.startswith("CTRL_") for b in pose),
        "parents": {
            b.name: b.parent.name if b.parent else None
            for b in rig.data.bones
            if b.use_deform
        },
    }
