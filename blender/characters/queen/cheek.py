"""5C. Two cheek supports, led by either arm from the asymmetric 3B seat."""

from math import radians, sqrt

from characters.queen import posture
from mathutils import Euler, Matrix, Quaternion, Vector
from pipeline.animation.phases import envelope

LAST = 180
HOLD = (82, 105)
CLIPS = {
    name: (i * (LAST + 1), i * (LAST + 1) + LAST)
    for i, name in enumerate(("Palm_L", "Palm_R", "Lewis_L", "Lewis_R"))
}
BEATS = {
    0: "Ngồi",
    12: "Nghiêng",
    23: "Nhấc tay",
    65: "Đặt khuỷu",
    82: "Đỡ má",
    105: "Nhả",
    170: "Trở về",
}

# Front in mm. Solve in a left-handed pose, then reflect the rotations.
UPPER = Vector((4.85, 0.14, -8.8))
LOWER = Vector((4.4, -3.49, -11.1))
BASE = Vector((0, 6, 37.6))
LAP = Vector((11.3, -5.6, 34.84))
RAIL = Vector((17.1, -3.35, 32.48))
# Joint rotations in degrees, measured from the Front hand. The base of
# each finger fans around the cheek. Flex the thumb at all three joints.
PALM_DIGITS = {
    "Thumb": ((-2, -43, 11), (6, 17, 0), (8, 20, 0)),
    "Index": ((-3, -22, 4), (0, -18, 0), (0, -12, 0)),
    "Middle": ((-9, -28, 4), (0, -10, 0), (0, -2, 0)),
    "Ring": ((-12, -21, 4), (0, -15, 0), (0, -10, 0)),
    "Little": ((-15, -20, 4), (0, -17, 0), (0, -15, 0)),
}
LEWIS_DIGITS = {
    "Thumb": ((0, -39, 8), (7, 20, 1), (6, 17, 0)),
    "Index": ((2, -16, 1), (0, -19, 0), (0, -13, 0)),
    "Middle": ((-5, -20, 1), (0, -16, 0), (0, -8, 0)),
    "Ring": ((-8, -17, 1), (0, -15, 0), (0, -10, 0)),
    "Little": ((-12, -17, 1), (0, -17, 0), (0, -15, 0)),
}


def rotation(x=0, y=0, z=0):
    return Euler(tuple(map(radians, (x, y, z)))).to_quaternion()


def mirror(q):
    return Quaternion((q.w, q.x, -q.y, -q.z))


def basis(direction, across):
    direction = Vector(direction).normalized()
    normal = Vector(across).cross(direction).normalized()
    return Matrix([direction.cross(normal), direction, normal]).transposed()


def palm(direction, across):
    # Across runs from index to little finger. Its cross product with the
    # finger direction points out of the palm, towards the flexed fingertips.
    return (
        basis(direction, across) @ basis((1.7, -1.79, -5), (0.235, 1, 0)).inverted()
    ).to_quaternion()


def solve(chest, shoulder, wrist, pole):
    origin = BASE + chest @ (Vector((5.4, 0, 10)) + shoulder @ Vector((4.85, 0, -0.2)))
    target = wrist - origin
    axis = target.normalized()
    along = (target.length_squared + UPPER.length_squared - LOWER.length_squared) / (
        2 * target.length
    )
    bend = axis * along + (pole - axis * pole.dot(axis)).normalized() * sqrt(
        UPPER.length_squared - along**2
    )
    return UPPER.rotation_difference(bend), target - bend


def support(lewis):
    # The statue carries the elbow in the opposite hand. For the photographic
    # pose lower the shoulder until the elbow rests on the rail through cloth.
    # Reduce head flexion relative to the neck to keep the chin above the
    # neckline. Lower each wrist in face space and re-seat the elbow.
    if lewis:
        chest, neck, head = rotation(6, 2), rotation(-10, 2, 19), rotation(5, 1, -24)
        shoulder = rotation(0, 15, -46)
        pole = Vector((-4.4, -8.1, -4.2))
        offset = Vector((4.03, -7.35, -0.28))
        hand = palm((0.063, -0.053, 1), (-0.73, -0.69, 0))
        settle = Vector()
    else:
        chest = rotation(14, 20, 15.7)
        neck, head = rotation(-9, 0, 19), rotation(7, 2, -24)
        shoulder = rotation(0, 39.8)
        pole = Vector((1.88, -9.22, -3.86))
        offset = Vector((4.45, -7.45, -0.65))
        hand = palm((-0.025, -0.026, 1), (-0.693, -0.72, 0))
        settle = Vector((3.35, 0.22, -3.72))
    face = chest @ neck @ head
    pivot = (
        BASE + settle + chest @ Vector((0, 0, 12)) + chest @ neck @ Vector((0, 0, 4))
    )
    return chest, neck, head, shoulder, pivot + face @ offset, pole, face @ hand, settle


def lift_hand(rest, goal, amount):
    # Both starts pass through the same inward-facing palm. A direct slerp
    # from the rail would take the thumb around the outside of the wrist.
    mid = palm((0, -0.85, 0.6), (0, -0.6, -0.85))
    return rest.slerp(mid, amount).slerp(mid.slerp(goal, amount), amount)


def gesture(frame, arms, clip):
    lewis = clip.startswith("Lewis")
    side = clip[-1]
    other = "L" if side == "R" else "R"
    sign = posture.SIDES[side]
    shift = envelope(frame, 12, 69, 113, 168)
    lift = envelope(frame, 18, 72, 110, 166)
    turn = envelope(frame, 19, 69, 112, 163)
    weight = envelope(frame, 56, HOLD[0], HOLD[1], 126)
    brace = envelope(frame, 16, 71, 111, 166)
    chest, neck, head, shoulder, wrist, pole, hand, settle = support(lewis)
    chest = Quaternion().slerp(chest, shift)
    spine = Quaternion() if lewis else Quaternion().slerp(rotation(7, 32), shift)
    settle *= shift
    # Let the waist settle over the loaded hip using the existing FK controls.
    # Keep the pelvis, seat, legs and arm lengths fixed.
    waist = Vector((0, 0, 5))
    offset = settle + waist - spine @ waist
    locations = {"Spine": offset * 0.52, "Chest": spine.inverted() @ offset * 0.48}
    controls = {
        "Spine": spine,
        "Chest": spine.inverted() @ chest,
        "Neck": Quaternion().slerp(neck, shift),
        "Head": Quaternion().slerp(head, shift) @ rotation(0, -4 * (shift - weight)),
    }
    if side == "R":
        controls = {n: mirror(q) for n, q in controls.items()}
        for v in locations.values():
            v.x *= -1

    def arm(key, shrug, end, bend, goal, amount, rotation_amount, arc, roll):
        # Each arm starts at its own seat anchor. Do not mirror the start pose.
        a, b, h = arms[key]
        rest = a @ b @ h
        start = RAIL if key == "L" else LAP
        if key == "R":
            rest = mirror(rest)
        torso = chest if key == side else mirror(chest)
        base = settle.copy()
        if key != side:
            base.x *= -1
        shrug = Quaternion().slerp(shrug, amount)
        curve = 4 * amount * (1 - amount)
        target = start.lerp(end, amount) + Vector(arc) * curve
        if key == side:
            target += Vector((1.5, -3.1, 0.4)) * (lift - weight)
        elbow = Vector((0.75, 0.4, -1)).lerp(bend.normalized(), amount)
        elbow.x += 0.5 * curve
        upper, lower = solve(torso, shrug, target - base, elbow)
        orientation = (
            lift_hand(rest, goal, rotation_amount)
            if key == side
            else rest.slerp(goal, rotation_amount)
        )
        # Lead with the forearm while lifting. Unwind into the raised hand
        # as the elbow settles, keeping the wrist soft through the arc.
        guide = (orientation @ LOWER).rotation_difference(lower)
        if key == side or lewis:
            orientation = Quaternion().slerp(guide, 0.58 * curve) @ orientation
        fore = LOWER.rotation_difference(lower)
        # Share the wrist roll along the forearm without moving its endpoints.
        aligned = (orientation @ LOWER).rotation_difference(lower) @ orientation
        aligned = Quaternion(lower.normalized(), radians(roll)) @ aligned
        if key == side or lewis:
            fore = fore.slerp(aligned, amount)
        if key == side:
            locations["Mantle_" + key] = (torso @ shrug).inverted() @ Vector(
                (0.85 * lift, 0, 0)
            )
            locations["Mantle_" + key].x *= sign
        parts = {
            "Shoulder": shrug,
            "UpperArm": (torso @ shrug).inverted() @ upper,
            "Forearm": upper.inverted() @ fore,
            "Hand": fore.inverted() @ orientation,
        }
        for part, q in parts.items():
            controls[part + "_" + key] = mirror(q) if key == "R" else q

    arm(side, shoulder, wrist, pole, hand, lift, turn, (2.5, -7.5, 1), 0)
    if lewis:
        arm(
            other,
            rotation(0, 0, -18),
            Vector((1.78, -10.61, 36.52)),
            Vector((1, 0, -1)),
            palm((-1, 0.03, 0.24), (0, 0.15, -1)),
            brace,
            brace**1.4,
            (1, -3.3, 6) if other == "L" else (1, -2, 2.5),
            -15,
        )
    else:
        a, b, h = arms["R"]
        amount = brace if other == "L" else shift
        arc = (0, -1, 3.5) if other == "L" else (0, 0, 0)
        arm(
            other,
            Quaternion(),
            LAP - Vector((0, 0, 0.14)),
            Vector((0.75, 0.4, -1)),
            mirror(a @ b @ h),
            amount,
            amount,
            arc,
            0,
        )
    fingers = LEWIS_DIGITS if lewis else PALM_DIGITS
    for name, angles in fingers.items():
        for i, angle in enumerate(angles, 1):
            start = rotation(y=13 if side == "R" and name == "Thumb" and i == 1 else 0)
            q = rotation(*angle)
            controls[f"{name}_0{i}_{side}"] = start.slerp(
                mirror(q) if side == "R" else q, turn
            )
    initial = rotation(y=13 if other == "R" else 0)
    controls["Thumb_01_" + other] = initial.slerp(
        rotation(y=sign * (15 if lewis else 13)), brace
    )
    pressure = 1 - envelope(frame, 16, 32, 150, 166)
    return (
        controls,
        locations,
        {"L": pressure, "R": pressure if lewis or side == "R" else 1.0},
    )


def animate(scene):
    rig = scene.objects["ARM_Queen"]
    posture.setup(scene)
    arms = {s: posture.arm(sign) for s, sign in posture.SIDES.items()}
    posture.pose(scene, 0, arms)
    scene.frame_start, scene.frame_end = 0, max(end for _, end in CLIPS.values())
    scene.render.fps = 30
    scene.timeline_markers.clear()
    pelvis = rig.pose.bones["CTRL_Pelvis"]
    for clip, (start, end) in CLIPS.items():
        for frame, label in BEATS.items():
            scene.timeline_markers.new(f"{clip} · {label}", frame=start + frame)
        for frame in range(start, end + 1):
            controls, locations, pressure = gesture(frame - start, arms, clip)
            for name, q in controls.items():
                ctrl = rig.pose.bones["CTRL_" + name]
                ctrl.rotation_euler = q.to_euler("XYZ", ctrl.rotation_euler)
                ctrl.keyframe_insert(data_path="rotation_euler", frame=frame)
            for name, pos in locations.items():
                ctrl = rig.pose.bones["CTRL_" + name]
                ctrl.location = pos * 0.001
                ctrl.keyframe_insert(data_path="location", frame=frame)
            for key, value in pressure.items():
                pelvis["Pressure" + key] = value
                pelvis.keyframe_insert(data_path=f'["Pressure{key}"]', frame=frame)
    rig.animation_data.action.name = "AN_Queen_SeatedCheek"
    scene.frame_set(0)
