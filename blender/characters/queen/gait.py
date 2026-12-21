"""Queen step and turn study. Targets in world millimetres, forward along -Y."""

from math import cos, pi, radians, sin, sqrt

from characters.queen.binding import SIDES
from mathutils import Euler, Quaternion, Vector

CLIPS = {"Walk": (0, 120), "TurnLeft": (121, 210), "TurnRight": (211, 300)}


def ease(u):
    t = max(0, min(1, u))
    return t * t * (3 - 2 * t)


def yaw(angle):
    return Quaternion((0, 0, 1), angle)


def travel(u):
    """Half a stride to accelerate and brake, full speed through the middle."""
    t = min(7, max(0, u))
    return 5 * (t * t - max(0, t - 1) ** 2 - max(0, t - 6) ** 2)


def foot(u, sign, turn):
    """Swing only the unloaded foot. Roll around the toe, then land on the heel."""
    first = 0 if sign == (turn or 1) else 1
    distance = angle = pitch = lift = 0
    width = 6
    for i in range(first, 4 if turn else 7, 2):
        t = u - i
        s = ease((t - 0.08) / 0.84)
        arc = sin(pi * s)
        if turn:
            angle += turn * pi / 4 * s
            width += 0.85 * arc
            lift += 2.55 * arc
            pitch += 6 * arc * cos(pi * s)
        else:
            distance += (min(60, (i + 1) * 10) - max(0, (i - 1) * 10)) * s
            width += ((6 if i >= 5 else 4.65) - (6 if i < 2 else 4.65)) * s
            lift += (1.55 if i in (0, 6) else 2.15) * arc
            toe = ease((t + 0.24) / 0.48) - ease((t - 0.24) / 0.42)
            heel = ease((t - 0.56) / 0.30) - ease((t - 0.86) / 0.30)
            pitch += (9 if i == 0 else 14) * toe - (4 if i == 6 else 8) * heel
    roll = Quaternion((1, 0, 0), radians(pitch))
    pivot = Vector((0, -9.09 if pitch > 0 else 3.65, -5))
    origin = Vector((sign * width, -distance, 5 + lift))
    return yaw(angle) @ (origin + pivot - roll @ pivot), yaw(angle) @ roll, angle, lift


def leg(sign, hip, ankle, facing, pelvis, shoe):
    """Solve the knee in the plane of progression without stretching either link."""
    thigh = Vector((0.4 * sign, -1, -20))
    shin = Vector((0.25 * sign, 1, -21))
    ray = ankle - hip
    axis = ray.normalized()
    along = (ray.length_squared + thigh.length_squared - shin.length_squared) / (
        2 * ray.length
    )
    rest_axis = (thigh + shin).normalized()
    rest_pole = (thigh - rest_axis * thigh.dot(rest_axis)).normalized()
    pole = yaw(facing) @ rest_pole.lerp(
        Vector((0, -1, 0)), ease(((thigh + shin).length - ray.length) / 0.32)
    )
    bend = (pole - axis * pole.dot(axis)).normalized()
    knee = axis * along + bend * sqrt(thigh.length_squared - along**2)

    def align(src, dest):
        base = yaw(facing)
        return (base @ src).rotation_difference(dest) @ base

    a, b = align(thigh, knee), align(shin, ray - knee)
    return (pelvis.inverted() @ a, a.inverted() @ b, b.inverted() @ shoe), hip + knee


def pose(rig, clip, t, frame, *, swing_arms=True, crouch=0):
    turn = {"Walk": 0, "TurnLeft": 1, "TurnRight": -1}[clip]
    u = (t - 13) / 16 if turn else (t - 11) / 14
    count = 4 if turn else 7
    active = ease((u + 0.65) / 1.1) * ease((count + 0.65 - u) / 1.1)
    shift = -(turn or 1) * sin(pi * u) * active
    stride = cos(pi * u) * ease(u) * ease(count - u) if not turn else 0
    root = Vector((0, 0 if turn else -travel(u), 0))

    def facing(v):
        return turn * pi / 4 * (ease((v + 0.15) / 2.15) + ease((v - 1.85) / 2.15))

    heading = facing(u)
    lead = facing(u + 0.42) - heading
    # Share the early look with the shoulders. Concentrating the whole
    # turn above the neck folds the thin veil back through the cheek seam.
    look = facing(u + 0.99 * ease(u + 0.8)) - heading - 1.35 * lead
    lag = facing(u - 0.23) - heading
    twist = radians(4.2 * stride)
    sway = (2.95 if turn else 2.4) * shift
    drop = active * ((0.74 if turn else 0.95) + 0.35 * cos(2 * pi * (u - 0.1)))
    offset = Vector((sway, 0.55 * crouch, -drop - 1.15 * crouch))
    pelvis = yaw(heading + twist)
    center = root + yaw(heading) @ offset + Vector((0, 0, 46))

    def key(name, value, path="rotation_euler"):
        ctrl = rig.pose.bones["CTRL_" + name]
        setattr(ctrl, path, value)
        ctrl.keyframe_insert(data_path=path, frame=frame)

    def move(name, mm):
        key(name, Vector(mm) * 0.001, "location")

    def rotate(name, x=0, y=0, z=0):
        key(name, Euler((radians(x), radians(y), z)))

    move("Root", root)
    rotate("Root", z=heading)
    move("Pelvis", offset)
    rotate("Pelvis", z=twist)
    rotate("Spine", 1.15 * active, 1.7 * shift, 0.35 * lead - twist)
    rotate("Chest", 0.65 * active, 0.7 * shift, 0.65 * lead + 0.25 * look - 0.9 * twist)
    rotate("Neck", -0.5 * active, -0.8 * shift, 0.35 * lead + 0.4 * twist)
    rotate(
        "Head",
        -1.15 * active,
        -1.15 * shift,
        0.12 * look + 0.5 * twist,
    )

    # The knee layer advances with flexion, the heavy hem follows the turn later.
    move("SkirtHem", (sway * 0.32, -1.45 * active, 0.65 * active + 0.25 * shift**2))
    rotate("SkirtHem", -1.15 * active, 0.6 * shift, lag - 0.3 * twist)
    advance = 0
    rotate("SkirtKnee", z=-0.5 * twist + 0.35 * lag)
    targets = {}
    for side, sign in SIDES.items():
        suffix = "_" + side
        ankle, shoe, angle, lift = foot(u, sign, turn)
        hip = center + pelvis @ Vector((sign * 5.35, 0, 0))
        angles, knee = leg(
            sign, hip, ankle, 0.55 * angle + 0.45 * heading, pelvis, shoe
        )
        forward = -(pelvis.inverted() @ (knee - center)).y
        advance = max(advance, forward - 5.1)
        for name, q in zip(("Thigh", "Shin", "Foot"), angles):
            key(name + suffix, q.to_euler())
        targets[side] = (ankle, shoe, lift)
        if not swing_arms:
            continue
        swing = sign * (-8.8 * stride - 18 * lead)
        rotate("UpperArm" + suffix, swing, -sign * 1.6 * active)
        rotate("Forearm" + suffix, -3.8 * active + 0.22 * swing)
        rotate("Hand" + suffix, 1.7 * active + sign * 1.8 * shift)
        rotate("Cuff" + suffix, -0.2 * swing)
        hand = rig.pose.bones["CTRL_Hand" + suffix]
        hand["Grip"] = 0.085 * active
        hand.keyframe_insert(data_path='["Grip"]', frame=frame)
    move("SkirtKnee", (-0.36 * sway, -1.65 * active - advance * 0.88, 0))
    return targets
