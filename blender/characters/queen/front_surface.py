"""Profile interpolation and parametric rings in mm."""

import numpy as np
from numpy import exp


def ease(t, a, b):
    u = np.clip((t - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def bell(x, width):
    return exp(-((x / width) ** 2))


def profile(x, keys):
    # Cubic Hermite interpolation with zero tangent at extrema.
    s, *curves = np.asarray(keys, float).T
    i = np.clip(np.searchsorted(s, x) - 1, 0, len(s) - 2)
    h = s[i + 1] - s[i]
    u = np.clip((x - s[i]) / h, 0, 1)
    for y in curves:
        d = np.diff(y) / np.diff(s)
        slope = np.r_[
            d[0], np.where(d[:-1] * d[1:] > 0, (d[1:] + d[:-1]) * 0.5, 0.0), d[-1]
        ]
        yield (
            y[i]
            + (y[i + 1] - y[i]) * u * u * (3 - 2 * u)
            + h * u * (1 - u) * ((1 - u) * slope[i] - u * slope[i + 1])
        )


def rings(x, y, z, close=False, caps=False):
    xyz = np.stack(np.broadcast_arrays(x, y, z), axis=-1)
    m, n, _ = xyz.shape
    indices = np.arange(m * n).reshape(m, n)
    a = indices if close else indices[:-1]
    b = (a + n) % (m * n)
    quads = np.stack([a, np.roll(a, -1, 1), np.roll(b, -1, 1), b], axis=-1)
    faces = quads.reshape(-1, 4).tolist()
    if caps:
        faces.extend([list(range(n))[::-1], list(range((m - 1) * n, m * n))])
    return xyz.reshape(-1, 3), faces
