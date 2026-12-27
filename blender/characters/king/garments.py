"""Rest garments. Sample ribs from M3B, return each edge onto the lining."""

import numpy as np
from numpy import cos, pi, sin
from pipeline.geometry.inspect_mesh import positions, triangle_indices

from .forms import cast, circle, curves, grid, loft, radial, ramp


def shell(outer, inner, omit=None):
    """Join only matching boundary edges. Armholes, hem and cuffs stay open."""
    v, f = loft(outer, omit=omit)
    n = len(v)
    edges = np.stack((f, np.roll(f, -1, axis=1)), axis=-1).reshape(-1, 2)
    _, first, count = np.unique(
        np.sort(edges, axis=1), axis=0, return_index=True, return_counts=True
    )
    b, a = edges[first[count == 1]].T
    rims = np.stack((a, b, b + n, a + n), axis=-1)
    xyz = np.vstack((v, inner.reshape(-1, 3)))
    if omit is not None:
        # Round both sides of each armscye without moving its seam away
        # from the underlying sleeve. Each oriented rim is a closed cycle.
        previous = np.empty(n, dtype=int)
        previous[b] = a
        for offset in (0, n):
            for _ in range(12):
                xyz[a + offset] = 0.55 * xyz[a + offset] + 0.225 * (
                    xyz[b + offset] + xyz[previous[a] + offset]
                )
    faces = np.vstack((f, f[:, ::-1] + n, rims))
    ids, mapping = np.unique(faces.ravel(), return_inverse=True)
    return xyz[ids], mapping.reshape(-1, 4)


def robe(obj):
    a = circle(256)
    z = np.linspace(8.42, 66.81, 99)[:, None]
    cy = 0.19 + 1.86 * ramp(z, 67, 8)
    r = radial(obj, a, z, cy)
    # Keep the waist seated behind the belt and roll in the hem.
    z[0] = 8.4
    z[-1] = 67.16
    r[-1] *= 0.947
    r[0] -= 0.045

    def surface(radius):
        return grid(radius * sin(a), cy - radius * cos(a), z)

    return shell(surface(r), surface(r - 0.19))


def tunic(obj):
    a = circle(184)
    z = np.linspace(68.65, 89.94, 97)[:, None]
    w, d, cy = curves(
        z,
        [
            (68.65, 8.48, 6.87, 0.2),
            (70, 8.54, 6.85, 0.2),
            (71.9, 9.95, 7.94, 0.22),
            (77, 10.35, 8.33, 1),
            (81, 11.64, 8.21, 1.65),
            (85, 12.16, 6.65, 2.91),
            (87.5, 11.89, 5.3, 3.48),
            (88.6, 10.83, 4.29, 3.62),
            (89.7, 5.1, 3.94, 3.28),
            (89.94, 4.44, 3.96, 3.1),
        ],
    )
    # Project the visible pleats but exclude the fused arm and beard relief.
    reference = radial(obj, a, z, cy)
    base = 1 / np.hypot(sin(a) / w, cos(a) / d)
    blend = ramp(z, 69.7, 71) * ramp(z, 85, 82) * ramp(abs(cos(a)), 0.28, 0.54)
    blend *= 1 - ramp(z, 81.9, 83) * ramp(cos(a), 0.7, 0.95)
    r = base + np.clip(reference - base, -0.94, 0.85) * blend
    r += 0.23 * ramp(z, 88.8, 89.2) * ramp(z, 89.94, 89.69)

    def surface(radius):
        return grid(radius * sin(a), cy - radius * cos(a), z)

    holes = ((abs(a + pi / a.size) - pi / 2) / 0.415) ** 2 + (
        ((z[:-1] + z[1:]) / 2 - 83.35) / 3.54
    ) ** 2 < 1
    return shell(surface(r), surface(r - 0.24), holes)


def belt():
    a = circle(184)
    z, w, d = np.array(
        [
            (66.66, 8.75, 7.16),
            (66.71, 8.89, 7.32),
            (66.84, 8.92, 7.39),
            (67.18, 8.86, 7.32),
            (69.68, 8.66, 7.17),
            (70, 8.7, 7.24),
            (70.13, 8.65, 7.21),
            (70.18, 8.54, 7.13),
        ]
    )[:, :, None].transpose(1, 0, 2)
    # Sample more densely around the small raised stud on the front.
    levels = np.linspace(66.66, 70.18, 39)[:, None]
    w, d = [np.interp(levels, z[:, 0], v[:, 0]) for v in (w, d)]
    boss = 0.29 * ramp(np.hypot(a * 8.8, levels - 68.4), 1.33, 0.97)
    return shell(
        grid(w * sin(a), 0.18 - d * cos(a) - boss, levels),
        grid((w - 0.39) * sin(a), 0.18 - (d - 0.39) * cos(a), levels),
    )


def sleeve(obj, s, *, m2=False):
    a = circle(112)
    # Work in a local plane normal to the forearm. Fade the fitted surface
    # into a rounded shoulder cap inside the cloak.
    t = np.linspace(0, 1, 101)[:, None]
    x, y, z, r, tilt = curves(
        t,
        [
            (0, 25.3, 0.65, 57.85, 4.61, 0.99),
            (0.09, 24.1, 1.2, 60, 4.64, 1.02),
            (0.4, 19.03, 3.01, 69.5, 4.84, 1.09),
            (0.65, 14.03, 3.33, 79, 4.96, 1.14),
            (0.76, 12.48, 3.47, 81.69, 4.46, 0.95),
            (0.86, 11.34, 3.56, 83.33, 4.24, 0.61),
            (1, 9.13, 3.28, 83.89, 4.38, 0.16),
        ],
    )
    axis = grid(s * x, y, z)
    spoke = grid(s * sin(tilt) * cos(a), sin(a), cos(tilt) * cos(a))
    measured = cast(obj, axis, spoke)
    if m2:
        # Separate the relief from the scan's broad cylindrical envelope.
        residual = np.where(np.isfinite(measured), measured - r, 0)
        relief = np.clip(
            residual - np.median(residual, axis=1, keepdims=True), -1.24, 1.24
        )
        relief[1:-1] = (relief[2:] + relief[:-2] + 4 * relief[1:-1]) / 6
        (profile,) = curves(
            t,
            [
                (0, 4.29),
                (0.06, 4.21),
                (0.16, 3.94),
                (0.28, 4.16),
                (0.37, 4.08),
                (0.43, 3.94),
                (0.49, 4.23),
                (0.61, 4.68),
                (0.74, 4.54),
            ],
        )
        blend = ramp(t, 0.59, 0.76)
        radius = profile * (1 - blend) + r * blend
        elbow = np.exp(-(((t - 0.43) / 0.19) ** 2))
        axis = grid(s * x, y + 0.48 * elbow - 0.19 * ramp(t, 0.25, 0.04), z)
        fabric = ramp(t, 0.11, 0.18) * ramp(t, 0.68, 0.55)
        radius = radius + fabric * (
            0.42 * relief + 0.15 * cos(6 * a + 3 * t) + 0.085 * sin(9 * a - 5 * t)
        )
        # Anterior compression fans out towards the sides of the elbow.
        crease = t - 0.43 + 0.045 * cos(a)
        radius += (0.5 - 0.5 * sin(a)) ** 2 * (
            0.29 * np.exp(-(((crease + 0.045) / 0.028) ** 2))
            - 0.31 * np.exp(-((crease / 0.023) ** 2))
            + 0.24 * np.exp(-(((crease - 0.048) / 0.026) ** 2))
        )
        radius += 0.38 * np.exp(-(((t - 0.03) / 0.017) ** 2)) + 0.31 * np.exp(
            -(((t - 0.10) / 0.015) ** 2)
        )
    else:
        fitted = np.clip(
            np.where(np.isfinite(measured), measured, r), r - 0.87, r + 0.88
        )
        for _ in range(3):
            fitted[1:-1] = (fitted[2:] + fitted[:-2] + 2 * fitted[1:-1]) / 4
        radius = r + (fitted - r) * ramp(t, 0.67, 0.55) * ramp(t, 0.025, 0.18)
        radius += 0.11 * np.exp(-(((t - 0.035) / 0.013) ** 2)) + 0.12 * np.exp(
            -(((t - 0.102) / 0.009) ** 2)
        )
    radius[0] -= 0.08
    outer = axis + spoke * radius[..., None]
    inner = axis + spoke * (radius - 0.24)[..., None]
    verts, faces = shell(outer, inner)
    return verts, faces if s == 1 else faces[:, ::-1]


def cloak(obj):
    # The sculpt was split at UV seams. Re-index exact coincident positions
    # before any deformation. UVs stay in the archival source.
    p = positions(obj) * 1000
    points, ids = np.unique(p, axis=0, return_inverse=True)
    return points, ids.ravel()[triangle_indices(obj.data)]


def drape(points):
    """Settle the mantle over each upper arm before it hangs free at the back."""
    x, y, z = points.T
    side = abs(x)
    spread = ramp(side, 6, 31)
    front = ramp(y, 18, 3)
    fall = spread * ramp(z, 40, 70) * ramp(z, 86, 74)
    result = points.copy()
    result[:, 2] -= fall * (3.8 + 1.05 * front + 0.065 * sin(y * 0.59))
    gather = np.logaddexp(0, (side - 23) * 0.8) * 0.42
    gather *= ramp(z, 37, 67) * ramp(z, 88, 77) * ramp(y, 20, 7)
    # Ease the lining over the rounded sleeve head.
    gather -= (
        0.75
        * ramp(side, 9, 20)
        * ramp(side, 30, 21)
        * ramp(z, 63, 77)
        * ramp(z, 85, 77)
    )
    result[:, 0] -= np.sign(x) * gather
    return result
