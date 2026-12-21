"""Queen step and turn study. Targets in world millimetres, forward along -Y."""

from math import cos, pi, radians

from characters.queen.binding import SIDES
from mathutils import Euler, Vector
from pipeline.animation.stride import foot, leg, phase, yaw

CLIPS = {"Walk": (0, 120), "TurnLeft": (121, 210), "TurnRight": (211, 300)}


def pose(rig, clip, t, frame, *, swing_arms=True, crouch=0):
    turn, u, active, shift, stride, root, heading, lead, look, lag = phase(clip, t)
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
        ankle, shoe, angle, lift = foot(
            u,
            sign,
            turn,
            stance=6,
            narrow=4.65,
            ankle_y=0,
            height=5,
            toe_y=-9.09,
            heel_y=3.65,
        )
        hip = center + pelvis @ Vector((sign * 5.35, 0, 0))
        angles, knee = leg(
            Vector((0.4 * sign, -1, -20)),
            Vector((0.25 * sign, 1, -21)),
            hip,
            ankle,
            0.55 * angle + 0.45 * heading,
            pelvis,
            shoe,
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
