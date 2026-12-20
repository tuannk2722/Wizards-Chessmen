"""Hand studies on Front. Coordinates in mm in the clean standing bind."""

from math import pi, radians, sin

from characters.queen.binding import SIDES
from mathutils import Euler, Quaternion, Vector

# Local XYZ rotations of the three thumb joints. Each joint contributes
# independently, so opposition does not fold the entire web at its root.
POSES = {
    "Relaxed": ((0,) * 9, (0, 0, 0, 0), 0),
    "Open": ((-6, 3, -3, -2, 1, 0, -2, -1, 0), (-0.23, -0.25, -0.28, -0.31), 0.47),
    "Fist": ((7, 10, -12, 4, 4, -4, 2, -4, 0), (0.79, 0.82, 0.83, 0.81), 0.10),
    "Pinch": (
        (6.145, 9.557, 4.579, -2.66, 5.75, -0.699, 2.691, 4.481, -1.195),
        (
            (-7.712, -12.373, 35.188, 38.805),
            (2.0, 22.0, 32.0, 12.0),
            (3.0, 23.0, 32.0, 13.0),
            (4.0, 21.0, 30.0, 12.0),
        ),
        None,
    ),
    "Precision": (
        (2.629, 8.42, 5.846, -2.019, 2.342, -0.486, 0.628, 2.733, -0.782),
        (
            (-9.118, -11.335, 23.419, 33.389),
            (7.528, 21.893, 31.906, 11.983),
            (3.0, 23.0, 32.0, 13.0),
            (4.0, 21.0, 30.0, 12.0),
        ),
        None,
    ),
    "Cylinder": (
        (-5.54, 29.56, 4.47, 4.67, 9.35, 6.09, -1.39, 0.17, -4.48),
        (0.417, 0.525, 0.457, 0.253),
        0,
    ),
    "Power": (
        (13.785, 28.65, 26.604, 20.502, -8.778, -0.898, 17.626, -2.177, 1.336),
        (
            (1.744, 18.544, 37.684, 43.039),
            (0.953, 29.278, 43.397, 25.364),
            (0.309, 35.607, 22.716, 27.021),
            (1.146, 33.435, -10.631, 21.195),
        ),
        None,
    ),
    "Edge": (
        (12.4, 39.29, 14.71, 4.81, 10.13, -3.19, 8.62, 18.61, -7.93),
        (0.544, 0.621, 0.56, 0.357),
        0,
    ),
    "Support": ((-5, 2, 0, -2, 1, 0, -1, -1, 0), (-0.09, -0.12, -0.13, -0.12), 0.13),
    "TwoHand": (
        (-9.77, 1.92, 24.4, 14.24, 4.29, 2.87, -2.48, 0.11, -2.12),
        (0.103, 0.161, 0.191, 0.248),
        0,
    ),
}
# Align each knuckle across the top edge. First value is lateral
# adjustment, remaining values are rotations about the three flexion axes.
OVERHAND = (
    (27.63, 16.92, 29.2, -6.11),
    (21.73, 42.72, 13.89, -13.58),
    (21.13, 48.91, 7.56, -17.64),
    (22.84, 41.37, 7.28, -21.28),
)
OPPOSITION = (-3.29, 15.67, 11.2, -2.29, 12.46, 14.19, -1.63, 7.22, -5.58)
# Local centre relative to left wrist. Mirror in X for right.
PROPS = {
    "Ball": ("Pinch", (1.8, 1.8, 1.8), (-1.317, -4.895, -6.965)),
    "Box": ("Precision", (1.9, 2.6, 1.8), (-0.983, -5.085, -7.039)),
    "Rod": ("Power", (2.1, 10, 2.1), (-0.525, -2.367, -5.661)),
    "Handle": ("Cylinder", (3.25, 11, 3.25), (-1.143, -2.35, -5.432)),
    "Block": ("TwoHand", (22, 9, 8), (-11.919, -2.2, -5.2)),
    "Rim": ("Edge", (4, 13, 2.2), (-1.648, -2.3, -5.362)),
    "Throne": ("Edge", None, None),
}
DIGITS = ("Index", "Middle", "Ring", "Little")
STEP = 24
STUDY = STEP * (len(POSES) + 1)
LENGTH = 120


def smooth(t, a, b):
    x = min(1, max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)


def envelope(t, a, b, c, d):
    return smooth(t, a, b) - smooth(t, c, d)


def mix(first, second, t):
    return tuple(a + (b - a) * t for a, b in zip(first, second, strict=True))


def fingers(name):
    thumb, curls, fan = POSES[name]
    rotations = []
    # Precision and power grips set each joint instead of coupling all
    # three to a single curl. The four values follow the OVERHAND layout.
    if fan is None:
        for lateral, base, mid, tip in curls:
            rotations.extend((lateral, base, 0, mid, 0, tip))
        return (*thumb, *rotations)
    for j, curl in enumerate(curls):
        for k, angle in enumerate((38, 58, 42)):
            lateral = (j - 1.5) * 15 * fan if not k else -0.16 * angle * curl
            rotations.extend((lateral, angle * curl))
    return (*thumb, *rotations)


def pose_at(t, prop, strength=1.0):
    if prop is None:
        keys = ["Relaxed", *POSES, "Relaxed"]
        j = min(len(keys) - 2, t // STEP)
        return mix(fingers(keys[j]), fingers(keys[j + 1]), smooth(t - j * STEP, 2, 20))
    opened = mix(fingers("Relaxed"), fingers("Open"), envelope(t, 10, 32, 90, 112))
    closed = fingers(PROPS[prop][0])
    thumb = OPPOSITION if prop == "Throne" else closed[:9]
    result = list(mix(opened[:9], thumb, envelope(t, 10, 24, 104, 115) * strength))
    for j, delay in enumerate((0, 2, 4, 5)):
        phase = envelope(t, 39 + delay, 52 + delay, 85 - delay, 93 - delay) * strength
        start = 9 + j * 6
        initial = opened[start : start + 6]
        goal = closed[start : start + 6]
        if prop == "Throne":
            lateral, base, mid, tip = OVERHAND[j]
            goal = (lateral, base, 0, mid, 0, tip)
            initial = mix(
                initial, (lateral, 0, 0, -18, 0, -18), envelope(t, 10, 30, 98, 115)
            )
        angles = list(mix(initial, goal, phase))
        result.extend(angles)
    return result


def turn(axis, degrees):
    return Quaternion(axis, radians(degrees))


def orientation(prop):
    q = turn((1, 0, 0), -73)
    # Present opposite flat faces to the pads, clear of the middle finger.
    return q @ turn((0, 1, 0), 53) if prop == "Box" else q


def placement(prop, t):
    # Objects move only after closing and settle before the release.
    lift = envelope(t, 58, 67, 70, 79)
    return Vector((0 if prop == "Block" else 13, -20 - lift, 53 + 3 * lift))


def target(prop, t, sign, socket):
    q = turn((1, 0, 0), -73)
    if prop is None:
        return Vector((sign * 14, -15, 54)), q
    if prop == "Throne":
        q = Euler(
            tuple(map(radians, (-72.86, -77.61 * sign, -32.53 * sign)))
        ).to_quaternion()
        return socket + Vector((sign * 3.15, 5.98, 5.09 if sign > 0 else 4.77)), q
    x, y, z = PROPS[prop][2]
    return placement(prop, t) - q @ Vector((x * sign, y, z)), q


def key(bone, attr, value, f):
    setattr(bone, attr, value)
    bone.keyframe_insert(data_path=attr, frame=f)


def share_twist(rig):
    # Post-IK pronation about the solved forearm's long axis leaves its tip fixed.
    for side in SIDES:
        fore = rig.pose.bones["Forearm_" + side]
        roll = fore.constraints.new("COPY_ROTATION")
        roll.name = "Pronation"
        roll.target, roll.subtarget = rig, "CTRL_Hand_" + side
        roll.target_space = roll.owner_space = "LOCAL"
        roll.use_x = roll.use_z = False
        roll.mix_mode = "AFTER"


def animate(rig, prop, t, f, sockets, *, placement_in_root=None, torso=None):
    bones = rig.pose.bones
    reach = (
        envelope(t, 5, 39, 92, 119) if prop else envelope(t, 0, 24, STUDY - 24, STUDY)
    )
    look = envelope(t, 0, 26, 93, 120) if prop else reach
    lean = (
        reach * (3.5 + 2.2 * envelope(t, 54, 65, 70, 79))
        if prop == "Throne"
        else reach * 1.6
    )
    if torso is None:
        key(bones["CTRL_Chest"], "rotation_euler", (radians(lean), 0, 0), f)
        key(bones["CTRL_Head"], "rotation_euler", (radians(12 * look), 0, 0), f)
    else:
        for part, pitch in zip(("Chest", "Neck", "Head"), torso, strict=True):
            ctrl = bones["CTRL_" + part]
            angles = ctrl.rotation_euler.copy()
            angles.x += radians(pitch)
            key(ctrl, "rotation_euler", angles, f)
    angles = pose_at(t, prop)
    for side, sign in SIDES.items():
        suffix = "_" + side

        def ctrl(name, suffix=suffix):
            return bones["CTRL_" + name + suffix]

        def rotate(name, x, y, z, sign=sign, ctrl=ctrl):
            key(
                ctrl(name),
                "rotation_euler",
                tuple(map(radians, (x, y * sign, z * sign))),
                f,
            )

        active = prop in (None, "Throne", "Block") or sign == 1
        amount = reach if active else 0
        rotate("Shoulder", 0, -4 * amount, -10 * amount)
        goal = ctrl("IK_Hand")
        rest = goal.bone.head_local * 1000
        pos, q = target(prop, t, sign, sockets[side])
        if placement_in_root is not None:
            # Both IK controls inherit CTRL_Root. Rotate the offset from the
            # socket and the palm axes together, without applying root yaw twice.
            origin, rotation = placement_in_root
            pos, q = origin + rotation @ pos, rotation @ q
        mid = sin(pi * amount)
        approach = Vector((sign * 2.5, -2, 6 if prop == "Throne" else 2)) * mid
        align = amount
        if prop in ("Ball", "Box", "Rod", "Handle", "Rim", "Throne"):
            # Align the thumb and fingers on opposite sides while still clear.
            align = smooth(amount, 0, 0.64)
            clearance = Vector((0, 0, 8)) if prop == "Throne" else Vector((0, 6, 0))
            if prop in ("Ball", "Box"):
                clearance = q @ Vector((-1.5 * sign, 0, 6))
            approach = approach.lerp(
                (rest - pos) * (1 - amount) + clearance * mid, align
            )
        key(goal, "location", ((pos - rest) * amount + approach) * 0.001, f)
        goal.rotation_mode = "QUATERNION"
        key(goal, "rotation_quaternion", Quaternion().slerp(q, align), f)
        goal["IK"] = smooth(amount, 0, 0.55)
        goal.keyframe_insert(data_path='["IK"]', frame=f)
        pole = ctrl("Pole_Forearm")
        direction = Vector((sign * 31, 6, 34))
        key(pole, "location", (direction * 0.001 - pole.bone.head_local) * amount, f)
        rotate("Forearm", -54 * amount, 0, -9 * amount)
        # Share palm roll once IK owns the wrist. Keep the cloth from winding
        # around the forearm as tightly as the hand turns.
        twist = -q.to_swing_twist("Y")[1] * smooth(amount, 0.55, 1) * 0.54
        key(ctrl("Hand"), "rotation_euler", (0, twist, 0), f)
        fore = bones["Forearm" + suffix].bone
        axis = (fore.tail_local - fore.head_local).normalized()
        cuff = Quaternion(axis, -twist * 0.65) @ turn((1, 0, 0), 3 * amount)
        key(ctrl("Cuff"), "rotation_euler", cuff.to_euler(), f)
        pose = angles if active else fingers("Relaxed")
        for k in range(3):
            rotate(f"Thumb_{k + 1:02d}", *pose[k * 3 : k * 3 + 3])
        for j, digit in enumerate(DIGITS):
            for k in range(3):
                i = 9 + 6 * j + 2 * k
                rotate(f"{digit}_{k + 1:02d}", pose[i], pose[i + 1], 0)
