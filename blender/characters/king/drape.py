"""Posture correctives in the bind space. No time or clip dependency."""

import numpy as np
from pipeline.geometry.inspect_mesh import positions

from .binding import weights
from .forms import ramp
from .motion import DROP, REACH


def profile(z, rows):
    levels, *fields = np.array(rows).T
    return (np.interp(z, levels, field) for field in fields)


def lap(xyz):
    # Follow the two surfaces from the shins, around the bent knees, along
    # the thigh to the waist. Preserve folds by retaining radial relief.
    x, y, z = xyz.T
    front = ramp(y, 9, -5)
    fy, fz, by, bz, width = profile(
        z,
        [
            (8, -35, 11, -20.8, 10, 0.90),
            (19, -35.8, 22, -20.8, 20, 0.89),
            (26, -36, 30, -20.6, 25.5, 0.88),
            (30, -35.4, 34, -18.8, 27, 0.87),
            (33, -33.4, 36.3, -14, 27, 0.86),
            (38, -28, 37.2, -7, 26.8, 0.86),
            (47, -20, 37.5, -1.6, 26.6, 0.88),
            (54, -14, 37.8, 1.6, 27.5, 0.94),
            (59, -12, 38.3, 3.1, 32.5, 1),
            (65, -11, 40, 3.4, 38.5, 1),
        ],
    )
    relief = y - (2 + (1 - 2 * front) * (13 - 0.092 * (z - 8)))
    yf = front * fy + (1 - front) * by + relief * 0.58
    zf = front * fz + (1 - front) * bz - relief * 0.36 * ramp(z, 27, 37)
    w = weights("Robe", xyz, None)
    # Remove translation already supplied by the pelvis and knee followers.
    knee = w["RobeKnee_L"] + w["RobeKnee_R"]
    shift = REACH * w["Pelvis"] - 0.54 * 2.65 * knee
    mix = ramp(z, 66, 58)
    return np.column_stack(
        (
            x * (width - 1),
            mix * (yf + 29.45 - y - shift),
            mix * (zf - z + DROP * w["Pelvis"]),
        )
    )


def train(xyz):
    # Gather the broad tail between armrests before taking weight on the seat.
    x, y, z = xyz.T
    back = ramp(z, 66, 25) * ramp(y, 1, 12)
    y0, z0 = profile(
        z,
        [
            (8, -19.6, 13),
            (22, -19.6, 25),
            (29, -18, 26.6),
            (43, -2.3, 26.4),
            (51, 2, 28),
            (60, 4.6, 34),
            (66, 5, 40),
            (76, 4, 49),
        ],
    )
    edge = ramp(abs(x), 13, 28)
    weight = weights("Cloak", xyz, None)["CloakBack"]
    return np.column_stack(
        (
            0 * x,
            (
                y0
                + 29.45
                + (y - 18) * (0.12 + 0.33 * ramp(z, 25, 47))
                - y
                - (1 - weight) * REACH
            )
            * ramp(z, 81, 64),
            (z0 - z + (1 - weight) * DROP) * ramp(z, 74, 60) + 1.1 * edge * back,
        )
    )


def gather(xyz):
    x, y, z = xyz.T
    return np.column_stack(
        (-x * 0.55 * ramp(z, 77, 59), -ramp(z, 78, 55) * ramp(y, 2, 16) * 5.5, z * 0)
    )


def fall(xyz, sign):
    # When the upper arm comes in, carry its displacement down the
    # free edge of the mantle instead of ending abruptly at the elbow.
    x, y, z = xyz.T
    panel = ramp(sign * x, 12, 26)
    tuck = panel * ramp(z, 68, 54) * ramp(z, -16, 57)
    pull = ramp(sign * x, 5, 15) * ramp(z, 12, 49) * ramp(z, 72, 58)
    # Turn the carved return down along the pleat as the elbow rises.
    edge = (
        ramp(sign * x, 6, 12)
        * ramp(sign * x, 21, 15)
        * ramp(y, 9, 14)
        * ramp(z, 15, 47)
        * ramp(z, 55.5, 47.5)
    )
    return np.column_stack(
        (
            -sign * (5.75 * tuck + 0.42 * edge),
            -4.5 * pull - 1.4 * tuck + 3 * edge,
            -1.4 * tuck - 3 * edge,
        )
    )


def cap(xyz, sign):
    # Ease the upper fold over the sleeve head as the humerus swings forward.
    x, y, z = xyz.T
    outer = (
        ramp(sign * x, 7, 14)
        * ramp(sign * x, 23, 16)
        * ramp(y, 6, 0)
        * ramp(z, 75, 81)
        * ramp(z, 89, 84)
    )
    return np.column_stack((sign * 0.76 * outer, -1.3 * outer, 0.18 * outer))


def flex(xyz):
    x, y, z = xyz.T
    project = ramp(y, 7, -5) * ramp(z, 53, 30) * ramp(z, 5, 22)
    return np.column_stack((0 * x, -8.6 * project, 0 * z))


def setup(scene):
    for part, name, field in [
        ("Robe", "Fold", lap),
        ("Robe", "Flex", flex),
        ("Cloak", "Fold", train),
        ("Cloak", "Gather", gather),
        ("Cloak", "Fall_L", lambda xyz: fall(xyz, 1)),
        ("Cloak", "Fall_R", lambda xyz: fall(xyz, -1)),
        ("Cloak", "Cap_L", lambda xyz: cap(xyz, 1)),
        ("Cloak", "Cap_R", lambda xyz: cap(xyz, -1)),
    ]:
        obj = scene.objects[part]
        xyz = positions(obj) * 1000.0
        if not obj.data.shape_keys:
            obj.shape_key_add(name="Basis")
        key = obj.shape_key_add(name=name, from_mix=False)
        delta = field(xyz)
        if field is train:
            delta[:, 1] -= gather(xyz)[:, 1]
        key.data.foreach_set(
            "co", np.ascontiguousarray((xyz + delta) * 0.001, dtype=np.float32).ravel()
        )
