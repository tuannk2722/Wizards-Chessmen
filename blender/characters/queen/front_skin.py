"""Rig layout and the common weight fields for Front."""

import bpy
import numpy as np
from pipeline.rigging.humanoid import finger_chains, leg_chain
from pipeline.rigging.skin import split_finger

from .front_anatomy import digit_paths
from .front_surface import ease


def arm_weights(name, xyz):
    """Use the same joint fields on the arm, outer folds and lining."""
    from characters.queen.binding import SIDES

    x, y, z = xyz.T
    groups = {}
    for side, sign in SIDES.items():
        suffix = "_" + side
        u = x * sign
        if name == "Veil":
            groups["Veil" + suffix] = ease(u, 7.0, 15.7) * ease(z, 86, 67)
            continue
        cloth = name.startswith("Sleeve_")
        if cloth and not name.endswith(suffix):
            continue
        if cloth:
            arm = np.ones_like(z)
        else:
            arm = ease(u, 6.1, 11.6) * ease(z, 71, 66)
            # Upper inner arm is clear of the trunk below the axilla.
            arm = np.maximum(arm, ease(u, 8.3, 10.1) * ease(z, 65, 61))
            arm *= ease(u, 9.55, 11.0) + (1 - ease(u, 9.55, 11.0)) * ease(z, 55, 63)
            arm *= ease(z, 31, 35)
        # Projection onto the arm axis avoids a horizontal crease on a slanted arm.
        d = 0.36 * (u - 15.1) - 0.13 * (y - 0.14) - 0.92 * (z - 57.0)
        flex = ease(d, -6.4, 6.4)
        end = ease(d, 7, 12) if cloth else ease(d, 9.3, 13.1)
        shoulder_blend = np.ones_like(z) if cloth else ease(z, 67, 60.5)
        groups["Mantle" + suffix] = arm * (1 - flex) ** 2 * (1 - shoulder_blend)
        groups["UpperArm" + suffix] = arm * (1 - flex) ** 2 * shoulder_blend
        groups["Elbow" + suffix] = arm * 2 * flex * (1 - flex)
        groups["Forearm" + suffix] = arm * flex**2 * (1 - end)
        groups[("Cuff" if cloth else "Hand") + suffix] = arm * flex**2 * end
    groups["Chest"] = np.maximum(0, 1 - sum(groups.values()))
    for group in groups.values():
        group[group < 1e-6] = 0
    total = sum(groups.values())
    return {k: v / total for k, v in groups.items()}


def hand_weights(groups, xyz, side, sign):
    attrs = bpy.context.scene.objects["Body"].data.attributes
    digit, arc = np.empty((2, len(xyz)), np.float32)
    for name, data in zip(("Digit", "Arc"), (digit, arc)):
        attrs[name].data.foreach_get("value", data)
    idx = np.flatnonzero((digit > 0) & (xyz[:, 0] * sign > 0))
    for j, label in enumerate(digit_paths(sign)):
        pick = digit[idx] == j + 1
        loc = arc[idx[pick]]
        first = ease(loc, 0.36, 0.66) if not j else ease(loc, 0.17, 0.54)
        middle = ease(loc, 0.51, 0.73) if not j else ease(loc, 0.4, 0.65)
        tip = ease(loc, 0.61, 0.87)
        split_finger(groups, side, label, idx[pick], first, middle, tip)


CLOTH = ("Skirt", "Drape", "Fold")
PARTS = ("Body", "Veil", "Sleeve_L", "Sleeve_R", "Crown", *CLOTH)


def full_weights(name, xyz):
    from characters.queen.binding import SIDES

    x, y, z = xyz.T
    if name == "Crown":
        return {"Head": np.ones_like(z)}
    if name.startswith("Sleeve"):
        return arm_weights(name, xyz)
    if name in CLOTH:
        groups = {}
        core = np.ones_like(z)
        hem = ease(z, 25, 4)
        front = ease(-y, -6, 3)
        knee = ease(z, 54, 34) * (1 - hem) * front
        groups["SkirtKnee"] = knee
        groups["SkirtHem"] = hem
        core -= knee + hem
        if name == "Skirt":
            for side, sign in SIDES.items():
                join = ease(sign * x, 5.8, 9.4) * ease(z, 55, 62) * ease(z, 62.8, 72)
                groups["Axilla_" + side] = join
                core -= join
    else:
        groups = arm_weights(name, xyz)
        core = groups.pop("Chest")
        if name == "Body":
            for side, sign in SIDES.items():
                hand_weights(groups, xyz, side, sign)
                suffix = "_" + side
                leg = ease(z, 50, 39) * (sign * x > 0) * core
                shin = ease(z, 32, 21)
                foot = ease(z, 10, 5)
                groups["Thigh" + suffix] = leg * (1 - shin)
                groups["Shin" + suffix] = leg * (shin - foot)
                groups["Foot" + suffix] = leg * foot
                core -= leg
    spine = ease(z, 49, 56)
    chest = ease(z, 54, 61)
    neck = ease(z, 66, 78) if name == "Veil" else ease(z, 68, 73)
    head = ease(z, 70, 83) if name == "Veil" else ease(z, 71, 76)
    groups.update(
        Pelvis=core * (1 - spine),
        Spine=core * (spine - chest),
        Chest=core * (chest - neck),
        Neck=core * (neck - head),
        Head=core * head,
    )
    # Restrict the overlap of joint falloffs to four glTF influences.
    stack = np.stack(list(groups.values()))
    dense = np.flatnonzero((stack > 1e-6).sum(axis=0) > 4)
    if len(dense):
        order = np.argsort(stack[:, dense], axis=0)
        for j, g in enumerate(groups.values()):
            g[dense[(order[:-4] == j).any(axis=0)]] = 0
    for values in groups.values():
        values[values < 1e-6] = 0
    total = sum(groups.values())
    return {key: values / total for key, values in groups.items() if values.any()}


def bind_arms(scene, full=False):
    """FK study on the standing sculpt. The relaxed pose is the zero of every control."""
    from characters.queen.binding import SIDES
    from characters.queen.mobility import arm_exercise
    from pipeline.geometry.inspect_mesh import positions
    from pipeline.rigging.controls import Layout, drive
    from pipeline.rigging.skin import skin

    layout = Layout()

    def chain(label, parent, control, start, end, group="FK"):
        head, tail = np.asarray(start) * 0.001, np.asarray(end) * 0.001
        child = layout.control(
            label, control, head, 0.48 if group == "Fingers" else 3, group
        )
        layout.attach(label, parent, (head, tail), child)
        return child

    root = chain("Root", None, None, (0, 0, 0), (0, 0, 4))
    pelvis = chain("Pelvis", "Root", root, (0, 0, 46), (0, 0, 51))
    spine = chain("Spine", "Pelvis", pelvis, (0, 0, 51), (0, 0, 56))
    chest = chain("Chest", "Spine", spine, (0, 0, 56), (0, 0, 68))
    neck = chain("Neck", "Chest", chest, (0, 0, 68), (0, 0, 72))
    chain("Head", "Neck", neck, (0, 0, 72), (0, 0, 89))
    chain("SkirtKnee", "Pelvis", pelvis, (0, -9, 34), (0, -11, 24), "Cloth")
    chain("SkirtHem", "Root", root, (0, 0, 9), (0, 0, 1), "Cloth")
    for side, sign in SIDES.items():
        suffix = "_" + side
        hip, knee, ankle = (sign * 5.35, 0, 46), (sign * 5.75, -1, 26), (sign * 6, 0, 5)
        for name, parent, head, tail in leg_chain(
            side, hip, knee, ankle, (sign * 6, -5, 1)
        ):
            chain(name, parent, "CTRL_" + parent, head, tail)
        shoulder = (sign * 0.01025, 0, 0.0658)
        elbow = (sign * 0.0151, 0.00014, 0.057)
        wrist = (sign * 0.0195, -0.00335, 0.0459)
        palm = (sign * 0.021, -0.005, 0.040)
        clavicle = chain(
            "Shoulder" + suffix,
            "Chest",
            chest,
            (sign * 5.4, 0, 66),
            np.asarray(shoulder) * 1000,
        )
        chain(
            "Axilla" + suffix,
            "Chest",
            chest,
            (sign * 9, 0, 62),
            (sign * 9, 0, 65),
            "Cloth",
        )
        chain(
            "Mantle" + suffix,
            "Shoulder" + suffix,
            clavicle,
            (sign * 7.7, 0, 66),
            np.asarray(shoulder) * 1000,
            "Cloth",
        )
        chain(
            "Veil" + suffix,
            "Mantle" + suffix,
            "CTRL_Mantle" + suffix,
            (sign * 10.1, 0, 67),
            (sign * 14, 0, 65),
            "Cloth",
        )
        upper = layout.control("UpperArm" + suffix, clavicle, shoulder, 3.4)
        fore = layout.control("Forearm" + suffix, upper, elbow, 2.9)
        hand = layout.control("Hand" + suffix, fore, wrist, 2.4)
        cuff = layout.control(
            "Cuff" + suffix, fore, (sign * 0.0178, -0.002, 0.049), 4.3, "Cloth"
        )
        half = layout.add(
            "MCH_Elbow" + suffix, upper, (elbow, (elbow[0], 0.00314, 0.057))
        )
        layout.attach(
            "UpperArm" + suffix, "Shoulder" + suffix, (shoulder, elbow), upper
        )
        layout.attach("Elbow" + suffix, "UpperArm" + suffix, (elbow, wrist), half)
        layout.attach("Forearm" + suffix, "UpperArm" + suffix, (elbow, wrist), fore)
        layout.attach("Hand" + suffix, "Forearm" + suffix, (wrist, palm), hand)
        layout.attach("Cuff" + suffix, "Forearm" + suffix, (wrist, palm), cuff)
        for name, parent, head, tail in finger_chains(side, digit_paths(sign)):
            chain(name, parent, "CTRL_" + parent, head, tail, "Fingers")
    rig = layout.create(scene, "ARM_Queen", scene.objects["Body"].parent)
    for side in SIDES:
        sign = SIDES[side]
        axilla = rig.pose.bones["CTRL_Axilla_" + side]
        drive(
            axilla,
            "location",
            f".00365*max(0,{-sign}*a-.4)",
            {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
            2,
        )
        mantle = rig.pose.bones["CTRL_Mantle_" + side]
        drive(
            mantle,
            "rotation_euler",
            "a*.23",
            {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
            1,
        )
        veil = rig.pose.bones["CTRL_Veil_" + side]
        # Lift the overlying fold as the upper arm passes shoulder level.
        for axis, amount in ((0, sign * 0.00442), (2, 0.00518)):
            drive(
                veil,
                "location",
                f"{amount}*max(0,{-sign}*a-.64)**1.45",
                {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
                axis,
            )
        helper = rig.pose.bones["MCH_Elbow_" + side]
        helper.rotation_mode = "XYZ"
        for i in range(3):
            drive(
                helper,
                "rotation_euler",
                "bend*.5",
                {"bend": ("CTRL_Forearm_" + side, f".rotation_euler[{i}]")},
                i,
            )
    for name in PARTS:
        obj = scene.objects[name]
        xyz = positions(obj).astype(float) * 1000
        weights = full_weights(name, xyz)
        skin(obj, rig, xyz, weights, dict.fromkeys(weights, np.eye(4)))
    if full:
        from characters.queen.mobility import full_exercise

        return full_exercise(rig, scene)
    arm_exercise(rig, scene)
