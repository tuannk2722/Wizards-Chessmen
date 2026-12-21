"""Shared 60 mm advance, planted turns and two-link FK solve."""

from math import cos, pi, radians, sin, sqrt

from mathutils import Quaternion, Vector


def ease(u):
    t = max(0, min(1, u))
    return t * t * (3 - 2 * t)


def yaw(angle):
    return Quaternion((0, 0, 1), angle)


def travel(u):
    """Half a stride to accelerate and brake, full speed through the middle."""
    t = min(7, max(0, u))
    return 5 * (t * t - max(0, t - 1) ** 2 - max(0, t - 6) ** 2)


def foot(u, sign, turn, *, stance, narrow, ankle_y, height, toe_y, heel_y):
    """Swing only the unloaded foot. Roll around the toe, then land on the heel."""
    first = 0 if sign == (turn or 1) else 1
    distance = angle = pitch = lift = 0
    width = stance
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
            width += (
                (stance if i >= 5 else narrow) - (stance if i < 2 else narrow)
            ) * s
            lift += (1.55 if i in (0, 6) else 2.15) * arc
            toe = ease((t + 0.24) / 0.48) - ease((t - 0.24) / 0.42)
            heel = ease((t - 0.56) / 0.30) - ease((t - 0.86) / 0.30)
            pitch += (9 if i == 0 else 14) * toe - (4 if i == 6 else 8) * heel
    roll = Quaternion((1, 0, 0), radians(pitch))
    pivot = Vector((0, toe_y if pitch > 0 else heel_y, -height))
    origin = Vector((sign * width, ankle_y - distance, height + lift))
    return yaw(angle) @ (origin + pivot - roll @ pivot), yaw(angle) @ roll, angle, lift


def leg(thigh, shin, hip, ankle, facing, pelvis, shoe):
    """Solve the knee in the plane of progression without stretching either link."""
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


def phase(clip, t):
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
    return turn, u, active, shift, stride, root, heading, lead, look, lag
