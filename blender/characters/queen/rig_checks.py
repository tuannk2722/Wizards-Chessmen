"""Check the editable FK/IK controls on an isolated scene before publishing."""

import numpy as np
from characters.queen.binding import SIDES
from characters.queen.standing import PARTS
from characters.queen.support import evaluated, update
from pipeline.validation.limbs import check_ik, check_master


def verify(scene):
    check_bind(scene)
    rig = scene.objects["ARM_Queen"]
    check_master(rig, [scene.objects[n] for n in PARTS])
    body = scene.objects["Body"]
    baseline = evaluated(body)

    def inspect(name, amount):
        if not np.isfinite(evaluated(body)).all():
            raise ValueError((name, amount))

    ik = check_ik(rig, SIDES, inspect, tolerance=1e-6)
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
