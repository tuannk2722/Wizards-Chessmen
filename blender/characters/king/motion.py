"""4C motion in controller space, mm and degrees, on the unmodified 4B bind."""

from math import cos, pi, radians, sin

import numpy as np
from mathutils import Euler, Vector
from pipeline.animation.phases import (
    ease,
    envelope,
    finger_angles,
    interpolate,
    mix,
    rise_cycle,
)
from pipeline.animation.stride import foot, leg, phase, yaw
from pipeline.geometry.inspect_mesh import positions
from pipeline.rigging.humanoid import hand_channels
from props.king_throne import BACK, SEAT

from .binding import DIGITS, SIDES

CLIPS = {
    "Idle": (0, 90),
    "Shoulders": (91, 151),
    "Elbows": (152, 224),
    "Wrists": (225, 321),
    "Hands": (322, 436),
    "Posture": (437, 633),
    "Walk": (634, 754),
    "TurnLeft": (755, 844),
    "TurnRight": (845, 934),
    "Handle": (935, 1055),
}
# Subsets of the 3A ranges, adapted for the wider sleeves.
BLOCKS = {
    "Shoulders": [
        (16, {"shrug": 10}),
        (24, {"shrug": 9}),
        (42, {"shrug": -5}),
        (60, {}),
    ],
    "Elbows": [
        (12, {"bend": 13}),
        (31, {"bend": 67}),
        (40, {"bend": 67}),
        (62, {"bend": 6}),
        (72, {}),
    ],
    "Wrists": [
        (19, {"bend": 49}),
        (34, {"bend": 49, "wrist": 23, "roll": 15}),
        (60, {"bend": 49, "wrist": -18, "roll": -19}),
        (76, {"bend": 49}),
        (96, {}),
    ],
    "Hands": [
        (20, {"bend": 37, "spread": 1}),
        (31, {"bend": 37, "spread": 1}),
        (55, {"bend": 37, "fist": 1}),
        (69, {"bend": 37, "fist": 1}),
        (91, {"bend": 37, "spread": 1}),
        (114, {}),
    ],
}
OPEN = finger_angles(
    ((-6, 3, -3, -2, 1, 0, -2, -1, 0), (-0.23, -0.25, -0.28, -0.31), 0.47)
)
FIST = finger_angles(((7, 10, -12, 4, 4, -4, 2, -4, 0), (0.79, 0.82, 0.83, 0.81), 0.10))
ZERO = (0,) * len(FIST)


class Pose:
    def __init__(self):
        self.channels = {}
        self.feet = {}
        self.fold = 0.0
        self.gather = 0.0
        self.flex = 0.0
        self.mantle = {}

    def angle(self, name, x=0, y=0, z=0):
        self.channels[name, "rotation_euler"] = tuple(map(radians, (x, y, z)))

    def move(self, name, xyz):
        self.channels[name, "location"] = tuple(v * 0.001 for v in xyz)

    def arm(self, side, bend=0, swing=0):
        # Flex about a lateral axis after bringing the hanging arm closer to vertical.
        s = SIDES[side]
        q = Euler(
            (radians(swing), radians(s * min(bend * 0.31, 23)), 0)
        ).to_quaternion()
        self.channels["UpperArm_" + side, "rotation_euler"] = q.to_euler()
        self.angle("Forearm_" + side, -bend, s * min(bend * 0.12, 8))
        self.angle("Cuff_" + side, bend * 0.12)

    def hand(self, side, pose):
        s = SIDES[side]
        for name, x, y, z in hand_channels(pose):
            self.angle(name + "_" + side, x, s * y, s * z)

    def lower(self, rig, root, heading, offset, twist, targets):
        self.move("Root", root)
        self.angle("Root", z=heading * 180 / pi)
        self.move("Pelvis", offset)
        self.angle("Pelvis", z=twist * 180 / pi)
        pelvis = yaw(heading + twist)
        center = root + yaw(heading) @ (Vector(offset) + Vector((0, 2, 59)))
        advance = 0
        for side, sign in SIDES.items():
            ankle, shoe, angle, lift = targets[side]
            hip = center + pelvis @ Vector((sign * 4.25, 0, 0))

            def segment(bone, side=side):
                b = rig.data.bones[bone + "_" + side]
                return (b.tail_local - b.head_local) * 1000

            angles, knee = leg(
                segment("Thigh"),
                segment("Shin"),
                hip,
                ankle,
                0.55 * angle + 0.45 * heading,
                pelvis,
                shoe,
            )
            for name, q in zip(("Thigh", "Shin", "Foot"), angles, strict=True):
                self.channels[name + "_" + side, "rotation_euler"] = q.to_euler()
            self.feet[side] = (ankle, shoe, lift)
            advance = max(advance, -(pelvis.inverted() @ (knee - center)).y - 1.41)
        return advance


def mobility(clip, t, q):
    p = Pose()
    breath = sin(pi * t / 90) ** 2 if clip == "Idle" else 0
    p.angle("Chest", -0.85 * breath)
    p.angle("Head", 0.48 * breath)
    for side, s in SIDES.items():
        p.angle("Shoulder_" + side, 0, -s * (q.get("shrug", 0) + 1.3 * breath))
        bend = q.get("bend", 0)
        p.arm(side, bend, -bend * 0.1)
        p.angle("Hand_" + side, q.get("wrist", 0), 0, s * q.get("roll", 0))
        p.hand(side, mix(mix(ZERO, OPEN, q.get("spread", 0)), FIST, q.get("fist", 0)))
    return p


def relaxed_arm(p, side, swing=0, elbow=0, wrist=0, weight=1):
    """M2 neutral is mid-stride without swing. Yield to armrest contact."""
    sign = SIDES[side]
    arm = Pose()
    arm.angle("UpperArm_" + side, swing, sign * 9.5)
    arm.angle("Forearm_" + side, -19 + 0.49 * elbow, sign * 2)
    arm.angle("Cuff_" + side, 2.2 - 0.1 * wrist)
    arm.angle("Hand_" + side, 3.2 - 0.37 * wrist, 0, sign * 2)
    arm.hand(side, tuple(v * (0.29 - 0.004 * wrist) for v in FIST))
    for key, angles in arm.channels.items():
        p.channels[key] = mix(p.channels.get(key, (0, 0, 0)), angles, weight)
    p.mantle["Fall_" + side] = weight * 0.36 * ease(9.5, 1, 11)
    forward = p.channels["UpperArm_" + side, "rotation_euler"][0]
    p.mantle["Cap_" + side] = (1 - weight) * ease(
        -forward, radians(7), radians(24)
    ) + weight * 0.29 * ease(-swing, 0, 10)


def locomotion(rig, clip, t, soles, *, m2=False):
    p = Pose()
    turn, u, active, shift, stride, root, heading, lead, look, lag = phase(clip, t)
    sway = (2.7 if turn else 2.4) * shift
    drop = active * ((0.76 if turn else 1.05) + 0.34 * cos(2 * pi * (u - 0.1)))
    twist = 3.5 * stride
    targets = {
        s: foot(
            u,
            i,
            turn,
            stance=5.22,
            narrow=4.65,
            ankle_y=3.45,
            height=6.38,
            toe_y=-10.65,
            heel_y=4.36,
        )
        for s, i in SIDES.items()
    }
    # Keep the 3D roll arc in plan. Use the actual support point on each
    # rounded sole for height, including the heel-to-toe transition.
    for side, (ankle, shoe, _, lift) in targets.items():
        vertical = np.array(shoe.to_matrix()[2])
        ankle.z = lift - float((soles[side] @ vertical).min())
    advance = p.lower(rig, root, heading, (sway, 0, -drop), radians(twist), targets)
    # The 4B knee followers only contribute along world Y. Restore the
    # missing forward drape in the local plane when turning across that axis.
    p.flex = min(0.42, 0.043 * advance * sin(heading) ** 2)
    p.angle("Spine", 1.15 * active, 1.6 * shift, 20 * lead - twist)
    p.angle("Chest", 0.65 * active, 0.7 * shift, 37 * lead + 14 * look - 0.88 * twist)
    p.angle("Neck", -0.5 * active, -0.8 * shift, 20 * lead + 0.4 * twist)
    p.angle("Head", -1.15 * active, -1.1 * shift, 8 * look + 0.48 * twist)
    for side, s in SIDES.items():
        swing = s * (-8.8 * stride - 18 * lead)
        if not m2:
            p.angle("UpperArm_" + side, swing, -s * 1.6 * active)
            p.angle("Forearm_" + side, -4 * active + 0.22 * swing)
            p.angle("Hand_" + side, 1.7 * active + s * 1.8 * shift)
            continue

        # Keep the shared planted steps. Delay the arm chain, tapering
        # the follow-through at both stationary clip boundaries.
        def trailing(delay, sign=s):
            _, _, _, _, step, _, _, anticipation, _, _ = phase(clip, t - delay)
            return sign * (-8.8 * step - 18 * anticipation)

        relaxed_arm(p, side, swing, trailing(3) * active, trailing(5) * active)
    p.move("SkirtKnee", (-0.45 * sway, -0.95 * max(0, advance - 5), drop))
    p.move("SkirtHem", (0.3 * sway, -0.96 * active, 0.55 * active + 0.26 * shift**2))
    p.angle("SkirtHem", -0.95 * active, 0.6 * shift, lag * 45 - 0.3 * twist)
    p.angle("CloakBack", -1.1 * active, -1.85 * shift, lag * 27 + 0.35 * twist)
    return p


# Thigh and shin lengths come from 4B. Positions here are constraints in
# the space of the stationary throne, not offsets to individual vertices.
ANKLE = -26.0
STRIDE = 13.0
DROP = 59 - (SEAT + 6.1)
REACH = 23.15
THRONE_Y = 6.1 - BACK


def posture(rig, t, *, m2=False):
    p = Pose()
    clock, rise, advance, bow, lean, steps, heights = rise_cycle(t, 196, STRIDE)
    spread = abs(steps[0] - steps[1]) / STRIDE
    root = Vector((0, ANKLE - 3.45 - sum(steps) * 0.5, 0))
    dy = REACH * (1 - advance)
    drop = DROP * (1 - rise) + 1.35 * spread
    targets = {}
    for (side, s), step, h in zip(SIDES.items(), steps, heights, strict=True):
        targets[side] = (Vector((5.22 * s, ANKLE - step, 6.38 + h)), yaw(0), 0, h)
    bend = p.lower(rig, root, 0, (lean, dy, -drop), 0, targets)
    p.fold = 1 - rise
    p.flex = min(1.0, max(0.0, (bend - dy - 3) / 13))
    p.gather = 1 - ease(clock, 45, 77)
    p.move("SkirtKnee", (-lean, -dy - 0.32 * max(0, bend - 25 * p.fold - 5), drop))
    p.move("SkirtHem", (0, 1.1 * spread, 0.3 * spread))
    bow *= 0.83
    p.angle("Spine", bow * 0.54, lean * 0.6)
    p.angle("Chest", bow * 0.46, lean * 0.4)
    p.angle("Head", -bow * 0.45, -lean)
    # Resist the rotation of the chest at the weighted end of the mantle.
    p.angle("CloakBack", -bow, -lean)
    p.move("CloakBack", (0, -dy + 3 * sin(radians(bow)), drop + 5 * sin(radians(bow))))
    release = envelope(clock, 10, 25, 36, 50)
    for side, s in SIDES.items():
        rest = 1 - ease(clock, 31, 62)
        reach = 1 - ease(clock, 33, 75)
        # Support the forearms on the rails. Leave the wrists free to
        # drape over the leading edge before lifting clear of the posts.
        p.angle(
            "UpperArm_" + side,
            10 * rest - bow * 0.8 - 26 * release,
            8.36 * s * reach,
            -10.78 * s * rest,
        )
        p.angle(
            "Forearm_" + side,
            -(73.3 if side == "R" else 66.8) * reach,
            -16.08 * s * rest,
            -19.1 * s * rest,
        )
        p.angle("Hand_" + side, 42 * reach, 13 * s * rest, -38.5 * s * rest)
        if m2:
            relaxed_arm(p, side, weight=1 - reach)
    return p


# The guard is above the index finger in the seated M3B reference. A loose
# supporting grasp tightens around the 2.4 mm handle, then relaxes again.
GRASP = (
    (12.5, -19.72, 13.93, 2.61, -12.41, 1.96, -2.56, 1.05, 4.04),
    (3.32, -14.16, 0.06, 0.75, -20.24, -1.47, -0.26, -14.1, -0.48),
    (-0.11, -24.04, 1.09, 0, -25.96, 0.43, -0.03, -11.82, -0.04),
    (-3.35, -20.25, 3.53, -1.94, -16.76, 4.71, -0.02, -7.93, 2.54),
    (-3, -13, 0, 0, -14, 0, 0, -9, 0),
)
HANDLE_CENTER = (-27.16, -0.89, 52.27)


def handle(t):
    p = Pose()
    hold = envelope(t, 6, 35, 88, 116)
    lift = envelope(t, 31, 57, 68, 94)
    p.angle("Head", 5 * hold, 0, 8 * hold)
    p.angle("UpperArm_R", -22 - 7 * lift, -25, 0)
    p.angle("Forearm_R", -53 - 3 * lift, -8, 0)
    a, b = (
        Euler(p.channels[n + "_R", "rotation_euler"]).to_quaternion()
        for n in ("UpperArm", "Forearm")
    )
    palm = Euler((radians(-91 - 6 * lift), 0, radians(-5))).to_quaternion()
    p.channels["Hand_R", "rotation_euler"] = ((a @ b).inverted() @ palm).to_euler()
    for digit, values in zip(DIGITS, GRASP, strict=True):
        for j in range(3):
            strength = (
                0.76 + 0.24 * hold
                if digit in ("Middle", "Thumb")
                else 0.42 + 0.58 * hold
            )
            p.angle(
                f"{digit}_{j + 1:02d}_R",
                *(v * strength for v in values[j * 3 : j * 3 + 3]),
            )
    return p


def samples(rig, *, m2=False):
    rest = positions(rig.users_scene[0].objects["Body"]) * 1000
    soles = {}
    for side, sign in SIDES.items():
        footpoints = rest[(rest[:, 0] * sign > 0) & (rest[:, 2] < 3.5)]
        soles[side] = (
            footpoints - np.array(rig.data.bones["Foot_" + side].head_local) * 1000
        )
    for name, (start, end) in CLIPS.items():
        blocks = (
            list(interpolate([(name, BLOCKS[name])], {})) if name in BLOCKS else None
        )
        for f in range(start, end + 1):
            t = f - start
            if name == "Posture":
                p = posture(rig, t, m2=m2)
            elif name in ("Walk", "TurnLeft", "TurnRight"):
                p = locomotion(rig, name, t, soles, m2=m2)
            elif name == "Handle":
                p = handle(t)
            else:
                p = mobility(name, t, blocks[t][2] if blocks else {})
            if m2 and name in ("Idle", "Handle"):
                relaxed_arm(p, "L")
                if name == "Idle":
                    relaxed_arm(p, "R")
            yield f, name, p


def apply(rig, p, keys, frame=None):
    for name, path in keys:
        ctrl = rig.pose.bones["CTRL_" + name]
        setattr(ctrl, path, p.channels.get((name, path), (0, 0, 0)))
        if frame is not None:
            ctrl.keyframe_insert(data_path=path, frame=frame)
    for part in ("Robe", "Cloak"):
        blocks = rig.users_scene[0].objects[part].data.shape_keys.key_blocks
        channels = {"Fold": p.fold, "Gather": p.gather, "Flex": p.flex}
        for side, sign in SIDES.items():
            forward, inward, _ = p.channels.get(
                ("UpperArm_" + side, "rotation_euler"), (0, 0, 0)
            )
            channels["Fall_" + side] = ease(sign * inward, radians(9), radians(25))
            channels["Cap_" + side] = ease(-forward, radians(7), radians(24))
        channels.update(p.mantle)
        for key in list(blocks)[1:]:
            key.value = channels[key.name]
            if frame is not None:
                key.keyframe_insert(data_path="value", frame=frame)
    rig.update_tag()
