"""Optional animator controls on the same FK bind used for 3A and 3B."""

from math import radians

import bpy
from mathutils import Vector
from pipeline.rigging.controls import Layout, axis, drive, knob, switch_limb


def add_limb(layout, dims, chain, is_leg, heel_y, knee_pole, elbow_pole):
    upper, lower, end = chain
    suffix = end[-2:]
    attach = dims[upper][0]
    start = dims[end][1]
    target = layout.control("IK_" + end, "CTRL_Root", start, 4, "IK")
    tip = target
    if is_leg:
        heel = (start[0], heel_y, 0)
        tip = layout.control("Heel" + suffix, tip, heel, 2.8, "IK")
        tip = layout.control("Ball" + suffix, tip, dims[end][2], 1.8, "IK")
    origin = Vector(dims[upper][1])
    joint = Vector(dims[lower][1])
    direction = (Vector(start) - origin).normalized()
    offset = joint - origin
    bend = (offset - direction * offset.dot(direction)).normalized()
    pole = joint + (Vector((0, -knee_pole, 0)) if is_leg else bend * elbow_pole)
    pole = layout.control("Pole_" + lower, "CTRL_Root", pole, 2, "IK")
    layout.add("MCH_IK_" + upper, attach, dims[upper][1:])
    layout.add("MCH_IK_" + lower, "MCH_IK_" + upper, dims[lower][1:])
    layout.add("MCH_IK_" + end, tip, dims[end][1:])
    if is_leg:
        for part in (upper, lower):
            layout.add("MCH_Aim_" + part, attach, dims[part][1:])
    return target, pole


def extend(rig, sides, digits, *, heel_y, knee_pole, elbow_pole):
    """Add IK and additive finger controls, preserving the original FK channels."""
    dims = {
        b.name: (
            b.parent.name if b.parent else None,
            b.head_local.copy(),
            b.tail_local.copy(),
        )
        for b in rig.data.bones
    }
    layout = Layout()
    limbs = []
    curls = {}
    for side, sign in sides.items():
        for leg, names in [
            (False, ("UpperArm", "Forearm", "Hand")),
            (True, ("Thigh", "Shin", "Foot")),
        ]:
            chain = [n + "_" + side for n in names]
            limbs.append(
                (
                    chain,
                    *add_limb(layout, dims, chain, leg, heel_y, knee_pole, elbow_pole),
                )
            )
        for digit in digits:
            for i in range(1, 4):
                ctrl = f"CTRL_{digit}_{i:02d}_{side}"
                parent, head, _ = dims[ctrl]
                if i == 1:
                    parent = "Hand_" + side
                curls[ctrl] = layout.add("MCH_Curl_" + ctrl[5:], parent, axis(head))
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    for name, (parent, start, end) in layout.bones.items():
        b = bones.new(name)
        b.head, b.tail = start, end
        b.use_deform = False
        b.parent = bones[parent]
    # Follow the solved joints, including when the FK controls are idle.
    for side in sides:
        bones["CTRL_Cuff_" + side].parent = bones["Forearm_" + side]
        bones["MCH_Elbow_" + side].parent = bones["UpperArm_" + side]
    for ctrl, name in curls.items():
        bones[ctrl].parent = bones[name]
    bpy.ops.object.mode_set(mode="OBJECT")
    pose = rig.pose.bones
    for name in layout.bones:
        bone = pose[name]
        bone.rotation_mode = "XYZ"
        group = "IK" if name in layout.controls else "Mechanism"
        for col in list(bone.bone.collections):
            col.unassign(bone.bone)
        rig.data.collections[group].assign(bone.bone)
        if group == "IK":
            radius = layout.controls[name][0] / 1000
            bone.custom_shape = pose["CTRL_Root"].custom_shape
            bone.use_custom_shape_bone_size = False
            bone.custom_shape_scale_xyz = (radius,) * 3
            bone.lock_scale = (True,) * 3
    for chain, target, pole in limbs:
        switch_limb(rig, chain, target, pole)
        joint = pose[chain[-1]].constraints[-1]
        drive(joint, "influence", "blend", {"blend": (target, '["IK"]')})
    for side, sign in sides.items():
        hand = pose["CTRL_Hand_" + side]
        grip = knob(hand, "Grip")
        spread = knob(hand, "Spread", -1, 1)
        oppose = knob(hand, "Oppose")
        for j, digit in enumerate(digits):
            curl = knob(hand, digit, -1, 1)
            for i, angle in enumerate((38, 58, 42)):
                bone = pose[f"MCH_Curl_{digit}_{i + 1:02d}_{side}"]
                if not j:
                    drive(
                        bone,
                        "rotation_euler",
                        f"{radians([0, 13, 13][i])}*min(1,g+c)",
                        {"g": grip, "c": curl},
                        0,
                    )
                    drive(
                        bone,
                        "rotation_euler",
                        f"{sign * radians([33, 9, -8][i])}*min(1,o+c)",
                        {"o": oppose, "c": curl},
                        1,
                    )
                else:
                    drive(
                        bone,
                        "rotation_euler",
                        f"{sign * radians(angle)}*min(1,g+c)",
                        {"g": grip, "c": curl},
                        1,
                    )
                    if i == 0:
                        drive(
                            bone,
                            "rotation_euler",
                            f"{radians((j - 2.5) * 15)}*s",
                            {"s": spread},
                            0,
                        )
                    else:
                        drive(
                            bone,
                            "rotation_euler",
                            f"{radians(-0.16 * angle)}*min(1,g+c)",
                            {"g": grip, "c": curl},
                            0,
                        )
    bpy.context.view_layer.update()
