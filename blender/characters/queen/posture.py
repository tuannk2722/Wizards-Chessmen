"""Queen 3B. Planar leg solve in the rig's YZ plane, distances in mm."""
from cmath import rect
from math import pi, radians, sin

import numpy as np

from characters.queen.mobility import REST, SIDES, controls
from pipeline.animation.planar import planted_leg

SECTIONS = [(0, "Tựa tay"), (10, "Chuyển trọng tâm"), (29, "Rời ngai"),
            (48, "Bước ra"), (82, "Đứng thẳng"), (102, "Lùi về"),
            (142, "Hạ người"), (165, "Tựa tay trở lại")]
LAST = 196
STRIDE = 9.6


def ease(x, start, end):
    u = min(1, max(0, (x - start) / (end - start)))
    return u * u * (3 - 2 * u)


def timing(frame):
    # The descent is slower and the hand settles after the hips.
    time = frame if frame <= 92 else (LAST - frame) * 92 / (LAST - 92)
    t = ease(time, 25, 82)
    left, right = ease(time, 48, 61), ease(time, 65, 78)
    lift = (2.5 * sin(pi * left), 2.5 * sin(pi * right))
    bow = 28 * ease(time, 15, 34) * (1 - ease(time, 38, 74))
    if frame > 92:
        bow *= .89
    reach = .19 * ease(time, 9, 27) + .81 * t ** 1.5
    lean = -5 * (ease(time, 41, 49) - 2 * ease(time, 56, 66) + ease(time, 72, 81))
    return t, reach, bow, lean, (STRIDE * left, STRIDE * right), lift


def seated_controls(pose):
    channels = {}
    for bone in pose:
        if not bone.name.startswith("CTRL_"):
            continue
        name = bone.name[5:]
        for key in ("location", "rotation_euler"):
            value = tuple(getattr(bone, key))
            if any(value):
                channels[name, key] = np.array(value)
        for key, value in bone.items():
            if value:
                channels[name, f'["{key}"]'] = value
    return channels


def stance(pose, seat, travel, frame):
    t, reach, bow, lean, steps, heights = timing(frame)
    standing = {(n, k): np.array(v) for n, k, v in controls(REST)}
    q = {}
    for key in sorted(seat.keys() | standing.keys()):
        u = t if key[0] in ("Pelvis", "Thigh_L", "Thigh_R", "Shin_L", "Shin_R") else reach
        # The left arm remains near the rail while the right leaves the thigh.
        if key[0].endswith("_L") and not key[0].startswith(("Thigh", "Shin")):
            u *= 1 - .28 * (1 - ease(reach, .18, .5))
        q[key] = (1 - u) * seat.get(key, 0) + u * standing.get(key, 0)

    def rotate(name, x=0, y=0):
        q[name, "rotation_euler"] = (radians(x), radians(y), 0.)

    def move(name, y=0, z=0):
        q[name, "location"] = (0., y * .001, z * .001)

    rotate("Spine", .55 * bow, .55 * lean)
    rotate("Chest", .45 * bow, .45 * lean)
    rotate("Head", -.30 * bow + 3 * sin(pi * t), -.6 * lean)
    arc = 4 * reach * (1 - reach)
    for side in SIDES:
        rotate("Shoulder_" + side, -.83 * bow - 14 * arc)
        move("Shoulder_" + side, z=2 * arc)
    move("Mantle_L", z=2.25 * arc)
    q["Flare_R", "location"][0] -= .001 * arc

    def joint(name, side):
        return complex(*pose["CTRL_" + name + "_" + side].bone.head_local[1:]) * 1000

    # Interpolate ankle targets, including the change of shoe shape in the
    # approved seated sculpt. The toe stays planted while the knee travels.
    start = complex(*seat["Pelvis", "location"][1:]) * 1000
    advance = 7.5 * ease(t, 0, .225) * (1 - ease(t, .44, .91))
    sink = advance**2 / 33 + 1.1 * sin(pi * t)
    origin = None
    for side, step, height in zip(SIDES, steps, heights):
        u = joint("Shin", side) - joint("Thigh", side)
        v = joint("Foot", side) - joint("Shin", side)
        angle = seat["Thigh_" + side, "rotation_euler"][0]
        ankle = (start + u * rect(1, angle)) * (1 - t) + (travel + u) * t + v
        if origin is None:
            origin = ankle - u * rect(1, angle * (1 - t)) - v - sum(steps) / 2 - complex(advance, sink)
            move("Pelvis", origin.real, origin.imag)
        target = ankle - origin + complex(-step, height)
        solution = planted_leg(u, v, target)
        for name, pitch in zip(("Thigh", "Shin", "Foot"), solution):
            q[name + "_" + side, "rotation_euler"] = (pitch, 0., 0.)
    spread = abs(steps[0] - steps[1]) * .5
    move("SkirtHem", advance - spread, sink + .25 * sin(pi * t))
    gather = (3.2 * sin(pi * t)**2 + .18 * spread) * ease(t, .56, .74)
    heel_room = .35 * sin(pi * t) * (1 - ease(t, .22, .45))
    move("SkirtBack", advance + .65 * spread + heel_room - gather, sink + .25 * sin(pi * t))
    room = 3 * sin(pi * t)**2 + .85 * ease(t, 0, .2) * (1 - ease(t, .25, .46))
    move("SkirtKnee", -room, -room * (1 - t))
    return q
