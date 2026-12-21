"""Check the editable FK/IK controls on an isolated scene before publishing."""

import bpy
import numpy as np
from characters.queen.binding import SIDES
from characters.queen.standing import PARTS
from characters.queen.support import evaluated, update


def check_ik(rig, inspect):
    pose = rig.pose.bones
    results = {}
    for side, sign in SIDES.items():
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


def verify(scene):
    check_bind(scene)
    rig = scene.objects["ARM_Queen"]
    if rig.animation_data.action or any(
        not d.driver.is_valid for d in rig.animation_data.drivers
    ):
        raise ValueError("Unexpected action or invalid driver")
    if any(not c.is_valid for b in rig.pose.bones for c in b.constraints):
        raise ValueError("Invalid constraint")
    for n in PARTS:
        for v in scene.objects[n].data.vertices:
            if (
                not 1 <= len(v.groups) <= 4
                or abs(sum(g.weight for g in v.groups) - 1) > 1e-5
            ):
                raise ValueError(f"Invalid weights in {n}")
    body = scene.objects["Body"]
    baseline = evaluated(body)

    pose = rig.pose.bones
    links = [
        (prefix + side, child + side)
        for side in SIDES
        for prefix, child in [
            ("Hand_", f"{digit}_01_")
            for digit in ("Index", "Thumb", "Ring", "Middle", "Little")
        ]
        + [("Forearm_", "Cuff_")]
    ]

    def relative(parent, child):
        return pose[parent].matrix.inverted() @ pose[child].matrix

    expected = [relative(*pair) for pair in links]

    def inspect(name, amount):
        update(rig)
        for pair, ref in zip(links, expected, strict=True):
            np.testing.assert_allclose(
                np.asarray(relative(*pair)),
                np.asarray(ref),
                rtol=0,
                atol=1e-6,
                err_msg=str(pair),
            )
        if not np.isfinite(evaluated(body)).all():
            raise ValueError((name, amount))

    ik = check_ik(rig, inspect)
    for side in SIDES:
        hand = rig.pose.bones["CTRL_Hand_" + side]
        hand["Grip"] = hand["Oppose"] = 0.8
        update(rig)
        if np.abs(evaluated(body) - baseline).max() < 0.5:
            raise ValueError("Inactive hand " + side)
        hand["Grip"] = hand["Oppose"] = 0.0
        update(rig)
    np.testing.assert_allclose(evaluated(body), baseline, atol=0.001, rtol=0)
    return ik


def skin_digest(scene):
    import hashlib

    rig = scene.objects["ARM_Queen"]
    bones = hashlib.sha256()
    for b in sorted((b for b in rig.data.bones if b.use_deform), key=lambda b: b.name):
        bones.update((b.name + (b.parent.name if b.parent else "")).encode())
        bones.update(
            np.round(np.asarray(b.matrix_local) * 1e6).astype(np.int32).tobytes()
        )
    if (
        bones.hexdigest()
        != "142e9000e9f82a5da17ceb93bcdbdfb109f3c5353e870e5c291e12e5941b6708"
    ):
        raise ValueError("Changed deform hierarchy or bind")
    skin = hashlib.sha256()
    for name in PARTS:
        obj = scene.objects[name]
        skin.update(str(obj.vertex_groups.keys()).encode())
        skin.update(
            np.array(
                [(g.group, g.weight) for v in obj.data.vertices for g in v.groups],
                dtype=np.float32,
            ).tobytes()
        )
    return skin.hexdigest()


def check_bind(scene):
    if (
        skin_digest(scene)
        != "07039a23b80b1a6283038d536d33142d63588e281187c24c70a237140b6910e2"
    ):
        raise ValueError("Changed skin weights")
