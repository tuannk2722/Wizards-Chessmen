"""Control-space range-of-motion exercises on the approved Queen. Degrees and mm."""
from math import radians

from characters.queen.binding import SIDES

REST = dict(drop=76, elbow=18, roll=10, cuff=-35, wrist=6, grip=.15)
# Each section starts and ends at the same relaxed stance. Frames are local.
SECTIONS = [
    ("Đầu và cổ", [
        (18, dict(look=22)), (48, dict(look=-22)), (66, dict(nod=10)),
        (88, dict(nod=-10)), (106, dict(tilt=-21)), (132, dict(tilt=21)), (150, {})]),
    ("Vai và cánh tay", [
        (15, dict(shrug=8)), (30, dict(shrug=-4, drop=70)),
        (47, dict(swing=15)), (69, dict(swing=-13)),
        (91, dict(drop=39, roll=4, cuff=-10)), (116, dict(drop=-48, roll=0, elbow=9, cuff=0)),
        (139, dict(drop=8, roll=0, cuff=0, elbow=2)), (169, {})]),
    ("Khuỷu, cổ tay và ngón", [
        (24, dict(drop=60, elbow=86, cuff=0)),
        (41, dict(drop=60, elbow=86, cuff=0, wrist=30, grip=0)),
        (65, dict(drop=60, elbow=86, cuff=0, wrist=-26, grip=.3)),
        (84, dict(drop=60, elbow=86, cuff=0, twist=40, grip=1)),
        (112, dict(drop=60, elbow=86, cuff=0, twist=-35, grip=0)), (140, {})]),
    ("Cúi, nghiêng và xoay", [
        (24, dict(bow=20, nod=4)), (46, dict(bow=-6)),
        (65, dict(lean=9, drop=64)), (95, dict(lean=-9, drop=64)),
        (115, dict(turn=12)), (141, dict(turn=-12)), (160, {})]),
    ("Hạ trọng tâm", [(24, dict(sink=4.5, clear=4, bow=7, elbow=28)),
                       (32, dict(sink=4.5, clear=4, bow=7, elbow=28)), (58, {})]),
]
for side, sign in SIDES.items():
    weight = dict(shift=-sign * 4.4, sink=.7, clear=1.6)
    toe = dict(weight, **{"heel" + side: 17})
    step = dict(weight, **{"lift" + side: 6}, drop=71, clear=.5)
    SECTIONS.append(("Chân " + ("trái" if side == "L" else "phải"), [
        (19, weight), (34, toe), (53, step), (61, step), (81, toe), (95, weight), (115, {})]))


def samples():
    start = 0
    for label, keys in SECTIONS:
        prev, left = 0, REST
        for end, target in keys:
            right = REST | target
            for frame in range(prev, end):
                u = (frame - prev) / (end - prev)
                t = u * u * (3 - 2 * u)
                yield start + frame, label, {
                    key: (1 - t) * left.get(key, 0) + t * right.get(key, 0)
                    for key in sorted(left.keys() | right.keys())}
            prev, left = end, right
        start += prev
    yield start, label, REST


def controls(q):
    """Yield controller, channel, value. All channels are reset on every sample."""
    def rotate(name, x=0, y=0, z=0):
        return name, "rotation_euler", tuple(map(radians, (x, y, z)))

    def move(name, x=0, y=0, z=0):
        return name, "location", (x * .001, y * .001, z * .001)

    sink = q.get("sink", 0)
    yield move("Pelvis", q.get("shift", 0), 0, -sink)
    for name, share in (("Spine", .55), ("Chest", .45)):
        yield rotate(name, share * q.get("bow", 0), share * q.get("lean", 0),
                     (1 - share) * q.get("turn", 0))
    yield rotate("Neck", 0, q.get("tilt", 0))
    yield rotate("Head", q.get("nod", 0), 0, q.get("look", 0))
    for side, sign in SIDES.items():
        yield rotate("Shoulder_" + side, 0, -sign * q.get("shrug", 0), -sign * q.get("swing", 0))
        yield rotate("UpperArm_" + side, q["roll"], sign * q["drop"])
        yield rotate("Forearm_" + side, 0, 0, -sign * q["elbow"])
        yield rotate("Cuff_" + side, q["cuff"])
        hand = "Hand_" + side
        yield rotate(hand, sign * q.get("twist", 0), sign * q["wrist"])
        yield hand, '["Grip"]', q["grip"]
        yield hand, '["Oppose"]', q["grip"]
        heel, lift = q.get("heel" + side, 0), q.get("lift" + side, 0)
        yield rotate("Ball_" + side, heel)
        yield rotate("Toe_" + side, -.55 * heel)
        yield move("IK_Foot_" + side, 0, -lift, lift + .0365 * heel)
    for part in ("Upper", "Knee", "Hem", "Back"):
        yield move("Skirt" + part, 0, -q.get("clear", 0) if part != "Back" else 0,
                   sink if part in ("Hem", "Back") else 0)
