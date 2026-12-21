"""Continuous weight fields on the approved King, in Blender millimetres."""

import numpy as np

from .forms import ramp

SIDES = {"L": 1, "R": -1}
DIGITS = ("Thumb", "Index", "Middle", "Ring", "Little")


def digit_paths(guides, side):
    return {
        digit: np.array([guides[f"R4.{side}.{digit}.{i}"] for i in range(4)])
        for digit in DIGITS
    }


def fingers(groups, xyz, side, paths):
    """Partition by nearest phalanx centreline, fading into the common palm."""
    hand = groups["Hand_" + side]
    idx = np.flatnonzero((hand > 0) & (xyz[:, 2] < 57))
    points = xyz[idx]
    distance = []
    for path in paths.values():
        delta = np.diff(path, axis=0)
        offset = points[:, None, :] - path[:-1]
        t = np.clip((offset * delta).sum(2) / (delta**2).sum(1), 0, 1)
        d = np.linalg.norm(offset - t[:, :, None] * delta, axis=2)
        distance.append(d.min(1))
    owner = np.argmin(distance, axis=0)
    second = np.partition(distance, 1, axis=0)[1]
    for j, (digit, path) in enumerate(paths.items()):
        pick = owner == j
        ids = idx[pick]
        # Each joint blends across a plane bisecting adjacent phalanges.
        # Fade back into the palm at the boundary between rays of the hand.
        unit = np.diff(path, axis=0)
        unit /= np.linalg.norm(unit, axis=1)[:, None]
        local = points[pick]
        a = ramp((local - path[0]) @ unit[0], 0, 1.4)
        gap = second[pick] - distance[j][pick]
        a *= ramp(gap, 0, 0.68)
        b = ramp((local - path[1]) @ (unit[0] + unit[1]) * 0.5, -0.75, 0.75)
        c = ramp((local - path[2]) @ (unit[1] + unit[2]) * 0.5, -0.58, 0.58)
        b *= a
        c *= b
        for k, amount in enumerate((a - b, b - c, c), 1):
            w = np.zeros_like(hand)
            w[ids] = amount * hand[ids]
            groups[f"{digit}_{k:02d}_{side}"] = w
        hand[ids] *= 1 - a


def weights(name, xyz, guides):
    x, y, z = xyz.T
    one = np.ones_like(z)
    if name in ("HairBeard", "Crown"):
        return {"Head": one}
    if name == "Belt":
        return {"Pelvis": one}
    if name == "Robe":
        hem = ramp(z, 35, 11)
        knee = ramp(z, 60, 38) * (1 - hem)
        front = ramp(y, 6, -6)
        left = ramp(x, -8, 8)
        return {
            "SkirtHem": hem,
            "SkirtKnee": knee * (1 - front),
            "RobeKnee_L": knee * front * left,
            "RobeKnee_R": knee * front * (1 - left),
            "Pelvis": (1 - hem) * (1 - ramp(z, 60, 38)),
        }
    if name == "Cloak":
        # The two shoulder panels ride on the solved arms. The train remains
        # independent of the arm below the elbows.
        support = ramp(abs(x), 6, 19) * ramp(z, 54, 69) * ramp(y, 17, 6)
        tail = ramp(z, 66, 25)
        w = {"CloakBack": tail * (1 - support), "Chest": (1 - tail) * (1 - support)}
        for side, sign in SIDES.items():
            part = support * (sign * x > 0)
            cap = ramp(z, 76, 87)
            w["Mantle_" + side] = part * cap
            w["Cloak_" + side] = part * (1 - cap)
        return w
    sleeve = name.startswith("Sleeve_")
    w = {}
    core = one.copy()
    for side, sign in SIDES.items():
        u = x * sign
        suffix = "_" + side
        if sleeve and not name.endswith(suffix):
            continue
        if name == "Body":
            leg = ramp(z, 62, 53) * (u > 0) * ramp(u, 15, 10)
            knee = ramp(z, 36, 27)
            foot = ramp(z, 9, 4.5)
            w["Thigh" + suffix] = leg * (1 - knee)
            w["Shin" + suffix] = leg * (knee - foot)
            w["Foot" + suffix] = leg * foot
            core -= leg
        if name == "Tunic":
            shoulder = ramp(u, 6, 11.5) * ramp(z, 74, 83)
            w["Shoulder" + suffix] = shoulder
            core -= shoulder
            continue
        arm = one
        if not sleeve:
            # Separate the hanging arm from the hip and ribs below the armpit.
            arm = ramp(u, 7.4, 12.4) * ramp(z, 75, 82) + ramp(u, 10, 12) * (
                1 - ramp(z, 75, 82)
            )
            core -= arm
        shoulder = ramp(z, 78, 85) * ramp(u, 15, 9)
        along = (u - 18.45) * 0.52 + (70.25 - z) * 0.85
        lower = ramp(along, -4, 4) * (1 - shoulder)
        elbow = 2 * lower * (1 - lower)
        end = ramp(along, 8, 14) if sleeve else ramp(z, 60, 56)
        w["Shoulder" + suffix] = arm * shoulder
        w["UpperArm" + suffix] = arm * ((1 - lower) ** 2 - shoulder)
        w["Elbow" + suffix] = arm * elbow
        w["Forearm" + suffix] = arm * (lower**2 - end)
        if sleeve:
            w["Cuff" + suffix] = end
        else:
            w["Hand" + suffix] = arm * end
            fingers(w, xyz, side, digit_paths(guides, side))
    if not sleeve:
        spine = ramp(z, 69, 74)
        chest = ramp(z, 74, 80)
        neck = ramp(z, 86, 90) if name == "Body" else np.zeros_like(z)
        head = ramp(z, 90, 93) if name == "Body" else np.zeros_like(z)
        w.update(
            Pelvis=core * (1 - spine),
            Spine=core * (spine - chest),
            Chest=core * (chest - neck),
            Neck=core * (neck - head),
            Head=core * head,
        )
    return w
