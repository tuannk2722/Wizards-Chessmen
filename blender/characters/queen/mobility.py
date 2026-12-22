"""Control-space range-of-motion exercises on the approved Queen. Degrees and mm."""

from math import radians

from characters.queen.binding import SIDES
from pipeline.animation.phases import interpolate

REST = {"drop": 62, "elbow": 8, "roll": 10, "cuff": 39, "wrist": 6, "grip": 0.15}
# Each section starts and ends at the same relaxed stance. Frames are local.
SECTIONS = [
    (
        "Đầu và cổ",
        [
            (18, {"look": 22}),
            (48, {"look": -22}),
            (66, {"nod": 10}),
            (88, {"nod": -10}),
            (106, {"tilt": -21}),
            (132, {"tilt": 21}),
            (150, {}),
        ],
    ),
    (
        "Vai và cánh tay",
        [
            (15, {"shrug": 8}),
            (30, {"shrug": -4, "drop": 56}),
            (47, {"swing": 15}),
            (69, {"swing": -13}),
            (91, {"drop": 39, "roll": 4, "cuff": -10}),
            (116, {"drop": -48, "roll": 0, "elbow": 9, "cuff": 0}),
            (139, {"drop": 8, "roll": 0, "cuff": 0, "elbow": 2}),
            (169, {}),
        ],
    ),
    (
        "Khuỷu, cổ tay và ngón",
        [
            (24, {"drop": 60, "elbow": 86, "cuff": 0}),
            (41, {"drop": 60, "elbow": 86, "cuff": 0, "wrist": 30, "grip": 0}),
            (65, {"drop": 60, "elbow": 86, "cuff": 0, "wrist": -26, "grip": 0.3}),
            (84, {"drop": 60, "elbow": 86, "cuff": 0, "twist": 40, "grip": 1}),
            (112, {"drop": 60, "elbow": 86, "cuff": 0, "twist": -35, "grip": 0}),
            (140, {}),
        ],
    ),
    (
        "Cúi, nghiêng và xoay",
        [
            (24, {"bow": 20, "nod": 4}),
            (46, {"bow": -6}),
            (65, {"lean": 9, "drop": 53}),
            (95, {"lean": -9, "drop": 53}),
            (115, {"turn": 12}),
            (141, {"turn": -12}),
            (160, {}),
        ],
    ),
    (
        "Hạ trọng tâm",
        [
            (24, {"sink": 4.5, "clear": 4, "bow": 7, "elbow": 28}),
            (32, {"sink": 4.5, "clear": 4, "bow": 7, "elbow": 28}),
            (58, {}),
        ],
    ),
]
for side, sign in SIDES.items():
    weight = {"shift": -sign * 4.4, "sink": 0.7, "clear": 1.6}
    toe = dict(weight, **{"heel" + side: 17})
    step = dict(weight, **{"lift" + side: 6}, drop=58, clear=0.5)
    SECTIONS.append(
        (
            "Chân " + ("trái" if side == "L" else "phải"),
            [
                (19, weight),
                (34, toe),
                (53, step),
                (61, step),
                (81, toe),
                (95, weight),
                (115, {}),
            ],
        )
    )


def samples():
    yield from interpolate(SECTIONS, REST)


def arm_exercise(rig, scene):
    """Lift, lower to the reference, bend forward, then release the elbows."""
    scene.render.fps = 30
    scene.frame_start = 0
    scene.frame_end = 150
    # Elevation, forward reach, elbow flexion, relaxed wrist and cuff lag.
    keys = [
        (0, 0, 0, 0, 0, 0),
        (7, 0, 0, 0, 0, 0),
        (21, 23, 4, 3, 3, 2),
        (32, 39, 7, 4, 6, 3),
        (38, 39, 7, 4, 3, 1),
        (56, 12, 3, 9, -3, -2),
        (70, 0, 0, 0, 0, 0),
        (77, 0, 0, 0, 0, 0),
        (88, 2, 4, 20, 3, 2),
        (105, 4, 9, 61, 9, 4),
        (112, 4, 9, 61, 6, 3),
        (130, 2, 4, 21, -2, 1),
        (144, 0, 0, 0, 0, 0),
    ]
    for side, sign in SIDES.items():
        for frame, spread, reach, bend, wrist, cuff in keys:
            delay = 2 if side == "R" and frame else 0
            for part, degrees in [
                ("UpperArm", (-reach, -sign * spread, 0)),
                ("Forearm", (-bend, 0, -sign * bend * 0.21)),
                ("Hand", (wrist, sign * wrist * 0.3, 0)),
                ("Cuff", (cuff, 0, 0)),
            ]:
                control = rig.pose.bones["CTRL_" + part + "_" + side]
                control.rotation_euler = tuple(map(radians, degrees))
                control.keyframe_insert(data_path="rotation_euler", frame=frame + delay)
                if frame == 144:
                    control.keyframe_insert(
                        data_path="rotation_euler", frame=scene.frame_end
                    )
    for frame, name in [
        (0, "Đứng"),
        (32, "Dang tay"),
        (72, "Hạ tay"),
        (107, "Gập khuỷu"),
        (146, "Thả lỏng"),
    ]:
        scene.timeline_markers.new(name, frame=frame)
    rig.animation_data.action.name = "AN_Queen_Arms"
    scene.frame_set(0)


def leg_pose(rig, side, offset, heel, lift, sole):
    """Solve a two-link leg to the foot target with the toe as heel-roll pivot."""
    from math import sqrt

    from mathutils import Matrix, Vector

    thigh, shin, foot = [
        rig.data.bones[k + "_" + side] for k in ("Thigh", "Shin", "Foot")
    ]
    hip, knee, ankle = [b.head_local * 1000 for b in (thigh, shin, foot)]
    upper, lower = knee - hip, ankle - knee
    rotation = Matrix.Rotation(radians(heel), 3, "X")
    delta = Vector((0, -lift * 0.32, lift))
    if heel:
        pivot = Vector((ankle.x, min(p.y for p in sole), 0))
        delta += pivot + rotation @ (ankle - pivot) - ankle
        delta.z += lift - min((rotation @ (p - ankle) + ankle + delta).z for p in sole)
    target = ankle + delta - hip - Vector(offset)
    length = target.length
    along = (length**2 + upper.length_squared - lower.length_squared) / (2 * length)
    axis = target.normalized()
    reference = (ankle - hip).normalized()
    pole = upper - reference * upper.dot(reference)
    pole = (pole - axis * pole.dot(axis)).normalized()
    bend = axis * along + pole * sqrt(max(0, upper.length_squared - along**2))
    a = upper.rotation_difference(bend)
    b = lower.rotation_difference(target - bend)
    return (
        a.to_euler(),
        (a.inverted() @ b).to_euler(),
        (b.inverted() @ rotation.to_quaternion()).to_euler(),
    )


def full_exercise(rig, scene):
    """Transfer the seven 3A sections from the common motion parameters."""
    from characters.queen.standing import digit_paths

    scene.render.fps = 30
    scene.frame_start = 0
    sections = []
    sole = {
        s: [
            v.co * 1000
            for v in scene.objects["Body"].data.vertices
            if v.co.x * sign > 0 and v.co.z < 0.004
        ]
        for s, sign in SIDES.items()
    }

    def key(name, xyz, location=False):
        bone = rig.pose.bones["CTRL_" + name]
        path = "location" if location else "rotation_euler"
        setattr(bone, path, xyz)
        bone.keyframe_insert(data_path=path, frame=frame)

    def rotate(name, x=0, y=0, z=0):
        key(name, tuple(map(radians, (x, y, z))))

    for frame, label, q in samples():
        if not sections or sections[-1]["name"] != label:
            scene.timeline_markers.new(label, frame=frame)
            sections.append({"name": label, "start": frame})
        sink = q.get("sink", 0)
        shift = q.get("shift", 0)
        offset = (shift, 0, -sink)
        key("Pelvis", (shift * 0.001, 0, -sink * 0.001), True)
        for name, share in (("Spine", 0.55), ("Chest", 0.45)):
            rotate(
                name,
                q.get("bow", 0) * share,
                q.get("lean", 0) * share,
                q.get("turn", 0) * (1 - share),
            )
        rotate("Neck", 0, q.get("tilt", 0))
        rotate("Head", q.get("nod", 0), 0, q.get("look", 0))
        step = max(q.get("liftL", 0), q.get("liftR", 0))
        rock = max(q.get("heelL", 0), q.get("heelR", 0))
        room = q.get("clear", 0) + 0.135 * rock + 1.22 * step
        key("SkirtKnee", (-shift * 0.00034, -0.001 * room, 0.00042 * sink), True)
        key("SkirtHem", (0, -0.00032 * room, 0), True)
        for side, sign in SIDES.items():
            suffix = "_" + side
            spread = REST["drop"] - q["drop"]
            bend = q["elbow"] - REST["elbow"]
            wrist = q["wrist"] - REST["wrist"]
            grip = q["grip"] - REST["grip"]
            assist = max(0, spread - 38) * 0.21
            rotate(
                "Shoulder" + suffix,
                0,
                -sign * (q.get("shrug", 0) + assist),
                -sign * q.get("swing", 0),
            )
            rotate(
                "UpperArm" + suffix,
                -0.11 * bend,
                -sign * (spread - assist),
                sign * (q["roll"] - REST["roll"]),
            )
            rotate("Forearm" + suffix, -0.82 * bend, 0, -0.17 * sign * bend)
            rotate(
                "Hand" + suffix,
                0.71 * wrist,
                sign * 0.42 * wrist,
                sign * q.get("twist", 0),
            )
            rotate(
                "Cuff" + suffix, 0.13 * (REST["cuff"] - q["cuff"]) + 0.09 * wrist, 0, 0
            )
            for j, digit in enumerate(digit_paths(sign)):
                for k, angle in enumerate((38, 58, 42), 1):
                    if not j:
                        rotate(
                            f"Thumb_{k:02d}" + suffix,
                            grip * (0, 13, 13)[k - 1],
                            sign * grip * (33, 9, -8)[k - 1],
                        )
                    else:
                        rotate(
                            f"{digit}_{k:02d}" + suffix,
                            (2.5 - j) * min(0, grip) * 36
                            if k == 1
                            else -0.16 * grip * angle,
                            sign * grip * angle,
                            0,
                        )
            angles = leg_pose(
                rig,
                side,
                offset,
                q.get("heel" + side, 0),
                q.get("lift" + side, 0),
                sole[side],
            )
            for name, rotation in zip(("Thigh", "Shin", "Foot"), angles):
                key(name + suffix, rotation)
    scene.frame_end = frame
    rig.animation_data.action.name = "AN_Queen_Mobility_QA"
    scene.frame_set(0)
    return sections
