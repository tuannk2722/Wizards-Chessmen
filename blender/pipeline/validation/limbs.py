"""Probe the same reachable targets on each master."""

import bpy


def check_ik(rig, sides, inspect):
    pose = rig.pose.bones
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
