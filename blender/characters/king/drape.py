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
            (8, -35, 11, -17.9, 10, 0.90),
            (19, -35.8, 22, -17.9, 21, 0.89),
            (26, -36, 30, -17.6, 27, 0.88),
            (30, -35.4, 34, -15, 28.4, 0.87),
            (33, -33.4, 36.3, -12, 28.6, 0.86),
            (38, -28, 37.4, -7, 28.5, 0.86),
            (47, -20, 38.2, -1.6, 28.4, 0.88),
            (54, -14, 39.1, 1.6, 29.3, 0.94),
            (59, -12, 39.7, 3.1, 34.4, 1),
            (65, -11, 41.5, 3.4, 40.4, 1),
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
            (8, -16.8, 13),
            (22, -16.9, 26),
            (29, -14, 28.3),
            (43, -2.3, 28.3),
            (51, 2, 30),
            (60, 3.6, 36),
            (66, 4.6, 42),
            (76, 5, 51),
        ],
    )
    edge = ramp(abs(x), 13, 28)
    weight = weights("Cloak", xyz, None)["CloakBack"]
    return np.column_stack(
        (
            0 * x,
            (y0 + 29.45 + (y - 18) * 0.45 - y - (1 - weight) * REACH) * ramp(z, 81, 64),
            (z0 - z + (1 - weight) * DROP) * ramp(z, 74, 60) + 1.1 * edge * back,
        )
    )


def gather(xyz):
    x, y, z = xyz.T
    return np.column_stack(
        (-x * 0.55 * ramp(z, 77, 59), -ramp(z, 78, 55) * ramp(y, 2, 16) * 5.5, z * 0)
    )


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
