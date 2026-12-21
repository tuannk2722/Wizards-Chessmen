"""Probe the same reachable targets on each master."""

import bpy
import numpy as np
from pipeline.rigging.humanoid import DIGITS
from pipeline.rigging.skin import check_binding, check_weights


def check_master(rig, parts):
    animation = rig.animation_data
    if (
        not animation
        or animation.action
        or any(not fc.driver.is_valid for fc in animation.drivers)
    ):
        raise ValueError("Unexpected action or invalid drivers")
    if any(not c.is_valid for b in rig.pose.bones for c in b.constraints):
        raise ValueError("Invalid constraint")
    for obj in parts:
        check_binding(obj, rig)
        if any(not rig.data.bones[g.name].use_deform for g in obj.vertex_groups):
            raise ValueError(f"Non-deforming weight on {obj.name}")
        check_weights(obj)


def check_ik(rig, sides, inspect, *, tolerance):
    pose = rig.pose.bones
    links = [("Forearm_" + s, "Cuff_" + s) for s in sides] + [
        ("Hand_" + s, d + "_01_" + s) for s in sides for d in DIGITS
    ]

    def relative(parent, child):
        return pose[parent].matrix.inverted() @ pose[child].matrix

    reference = {pair: relative(*pair) for pair in links}
    results = {}
    for side, sign in sides.items():
        for limb, joint, delta in [
            ("Hand", "Forearm", (-sign * 0.004, -0.005, 0.001)),
            ("Foot", "Shin", (0, -0.003, 0.004)),
        ]:
            name = limb + "_" + side
            target = pose["CTRL_IK_" + name]
            target["IK"] = 1.0
            for amount in (0.0, 0.3, 0.6, 1.0):
                target.location = tuple(amount * x for x in delta)
                rig.update_tag()
                bpy.context.view_layer.update()
                for pair, expected in reference.items():
                    np.testing.assert_allclose(
                        relative(*pair),
                        expected,
                        rtol=0,
                        atol=tolerance,
                        err_msg=str(pair),
                    )
                inspect("IK_" + name, amount)
            joint_bone = pose[joint + "_" + side]
            distance = (joint_bone.tail - target.head).length * 1000
            if distance > 0.01 or (pose[name].head - joint_bone.tail).length > 0.00001:
                raise ValueError(f"IK missed {name} by {distance} mm")
            results[name] = distance
            target["IK"] = 0.0
            target.location = (0, 0, 0)
            rig.update_tag()
    bpy.context.view_layer.update()
    return results
