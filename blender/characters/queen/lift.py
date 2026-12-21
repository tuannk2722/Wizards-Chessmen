"""Two-handed carry. The throne is rigid and owns both hand targets."""

from characters.queen import gait, grip
from mathutils import Vector

CLIPS = {"LiftLeft": (0, 240), "LiftRight": (241, 481)}
LOCK = (58, 182)
PHASES = {
    39: "Touch",
    58: "Hold",
    62: "Lift",
    86: "Carry",
    158: "Lower",
    178: "Land",
    200: "Release",
}


def pose(rig, throne, sockets, clip, t, frame):
    side = clip.removeprefix("Lift")
    # Shift down into the load, extend to lift it, absorb the landing.
    crouch = grip.envelope(t, 44, 61, 61, 80) + grip.envelope(t, 159, 178, 178, 196)
    turn = max(0, min(t - 76, 89))
    feet = gait.pose(rig, "Turn" + side, turn, frame, swing_arms=False, crouch=crouch)
    bones = rig.pose.bones
    heading = gait.yaw(bones["CTRL_Root"].rotation_euler.z)
    pelvis = bones["CTRL_Pelvis"].location * 1000
    weight = grip.envelope(t, 62, 86, 158, 178)
    # Follow some of the shoulder lead and soften the lateral weight transfer.
    # Pivot about the top rail so tilting does not pull the wrists out of reach.
    lead = bones["CTRL_Chest"].rotation_euler.z + bones["CTRL_Spine"].rotation_euler.z
    tilt = grip.turn((1, 0, 0), -2.5 * weight)
    rotation = gait.yaw(0.46 * lead) @ tilt
    pivot = Vector((0, 19.5, 51))
    travel = Vector((0.62 * pelvis.x, -2.6, 9.5 + 0.60 * pelvis.z)) * weight
    origin = Vector((0, -40, 0)) + travel + pivot - rotation @ pivot
    grip.key(throne, "location", (heading @ origin) * 0.001, frame)
    grip.key(throne, "rotation_quaternion", heading @ rotation, frame)

    # Extend only the closed phase of the approved contact, not the reach.
    clock = min(t, 60) + max(0, t - 180)
    lean = 3.5 * grip.envelope(clock, 5, 39, 92, 119) + 3.2 * crouch - 5.2 * weight
    look = 12 * grip.envelope(clock, 0, 26, 93, 120) - 9 * grip.envelope(
        t, 72, 96, 142, 166
    )
    grip.animate(
        rig,
        "Throne",
        clock,
        frame,
        sockets,
        placement_in_root=(origin, rotation),
        # Share the downward glance with the neck so the cheek seam
        # follows the head instead of folding back through the veil.
        torso=(lean, 0.75 * look, 0.25 * look),
    )
    return feet
