"""Crown, veil, gown and sleeves of the Front sculpt."""

import numpy as np
from numpy import cos, pi, sin

from .front_surface import bell, ease, profile, rings


def crown():
    a = np.arange(320)[None, :] * pi / 160
    gap = abs((a + pi / 8) % (pi / 4) - pi / 8)
    (rise,) = profile(
        gap,
        [
            (0, 0),
            (0.06, 0.022),
            (0.12, 0.093),
            (0.169, 0.215),
            (0.194, 0.46),
            (0.211, 0.87),
            (0.237, 0.978),
            (0.30, 1),
            (0.4, 1),
        ],
    )
    crest = 95.52 + 4.48 * rise - 1.35 * sin(a) ** 2 * rise + 0.18 * rise
    # Broader central pair and recessed side teeth in the front elevation.
    a = a + 0.122 * sin(2 * a)
    # Rounded inner and outer rims, twin fillets above the veil.
    rows = [
        (8.55, 87.35),
        (9.03, 87.38),
        (9.22, 87.55),
        (9.33, 87.87),
        (9.34, 88.65),
        (9.26, 88.86),
        (9.04, 88.92),
        (9.33, 89.02),
        (9.44, 89.23),
        (9.45, 89.98),
        (9.4, 90.18),
        (9.21, 90.23),
        (9.43, 90.3),
        (9.47, 90.63),
        (9.82, 93.5),
    ]
    for off, shift in [
        (-0.66, 0),
        (-0.29, -0.035),
        (-0.09, -0.17),
        (0, -0.43),
        (0, -1.13),
        (-0.10, -1.37),
        (-0.29, -1.47),
        (-0.68, -1.49),
    ]:
        rows.append((9.43 + 0.121 * (crest + off - 90.3) + shift, crest + off))
    rows.extend([(7.89, 92.5), (7.77, 92.27), (7.5, 92.12), (6.7, 92.06)])
    r, z = [np.vstack([np.broadcast_to(v, a.shape) for v in col]) for col in zip(*rows)]
    return rings(r * sin(a), -0.65 - r * cos(a) * 0.90, z, caps=True)


def veil():
    # Front hems follow the temples, then turn out over the shoulders.
    t = np.linspace(0, 1, 55)[:, None]
    u = np.linspace(-1, 1, 101)[None, :]
    q = abs(u)
    # Paths around the back, shoulder and cheek at the two ends.
    x0, y0 = profile(
        q,
        [
            (0, 0, 7.2),
            (0.25, 4.4, 6),
            (0.48, 7.2, 3.5),
            (0.64, 8.1, 0.4),
            (0.8, 7.8, -2.38),
            (0.91, 6.62, -3.84),
            (1, 5.23, -5.41),
        ],
    )
    x1, y1, bottom = profile(
        q,
        [
            (0, 0, 10.8, 61.35),
            (0.24, 8.6, 9.18, 62.77),
            (0.46, 14.1, 5.48, 65.14),
            (0.61, 15.17, 1.27, 64.84),
            (0.73, 14.83, -2.64, 66.11),
            (0.84, 11.4, -4.06, 68.57),
            (0.92, 7.45, -5.29, 69.72),
            (1, 4.38, -5.87, 74.85),
        ],
    )
    bottom -= 0.42 * bell(q - 0.773, 0.085)
    w = t**3.14
    z = 88.55 + (bottom - 88.55) * t
    waves = (0.34 + 0.22 * t) * cos(10 * pi * u) + 0.1 * cos(
        18 * pi * u + 0.46 * sin(4 * u)
    )
    waves += 0.48 * bell(q - 0.935, 0.046)
    dx, dy = sin(u * 2.48), cos(u * 2.48)
    x = (
        np.sign(u) * (x0 + (x1 - x0) * w)
        + waves * dx
        + 0.80 * t**2.4 * dx
        - 0.99 * t**17 * dx
    )
    x += 0.99 * dx * t**3 * bell(q - 0.67, 0.12)
    y = (
        y0
        + (y1 - y0) * w
        + waves * dy
        - 0.48 * t * ease(q, 0.72, 0.97)
        - 0.64 * bell(q - 0.828, 0.051) * ease(t, 0.25, 1)
    )
    x += 0.48 * dx * bell(q - 0.69, 0.104) * ease(t, 0.7, 0.96)
    y -= 0.23 * bell(q - 0.78, 0.07) * ease(t, 0.72, 0.98)
    y -= 1.5 * bell(t - 0.893, 0.066) * bell(q - 0.83, 0.1)
    y += 0.87 * bell(q - 0.88, 0.029) * ease(t, 0.06, 0.6)
    # Round the turned edge and line the inside.

    line = []
    for v, d in [
        (0, 0),
        (0.21, -0.06),
        (0.38, -0.28),
        (0.42, -0.62),
        (0.31, -0.94),
        (0.10, -1.12),
    ]:
        line.append(
            np.stack([x[-1] + d * dx[-1], y[-1] + d * dy[-1], z[-1] - v], axis=1)
        )
    outer = np.stack([x, y, z], axis=2)
    inner = np.stack([x - 1.16 * dx, y - 1.16 * dy, z + 0.24], axis=2)
    shell = np.concatenate([outer[:-1], line, inner[::-1]])
    # Pair inside and outside at the temples so the side stays local
    # when the head turns relative to the shoulders.
    points, faces = rings(*shell.transpose(2, 1, 0))
    grid = np.arange(len(points)).reshape(u.size, -1)
    for side in (grid[0], grid[-1]):
        for i in range(len(outer) - 1):
            faces.append([side[i], side[i + 1], side[-2 - i], side[-1 - i]])
        faces.append(list(side[len(outer) - 1 : 1 - len(outer)]))
    return points, faces


def gown_surface(z, a, folds=True):
    width, depth, center = profile(
        z,
        [
            (0, 19.66, 16.05, 0.25),
            (8, 19, 15.55, 0.2),
            (20, 17.35, 13.95, 0.2),
            (32, 15.05, 11.92, 0.15),
            (43, 12.77, 9.62, 0.1),
            (49, 10.94, 8.08, 0),
            (54, 8.6, 6.85, 0),
            (56.4, 8.05, 6.48, 0),
            (59, 8.48, 6.7, 0),
            (63.3, 9.9, 7.35, -0.25),
            (66.5, 11.25, 6.96, -0.15),
            (68.4, 12, 6.31, -0.1),
            (69.4, 10.9, 5.9, -0.2),
            (71.7, 6.53, 5.25, -0.65),
            (74, 4.63, 4.48, -1.04),
            (77, 5.95, 5.64, -1.15),
            (82, 6.91, 6.4, -0.59),
            (88, 7.33, 6.81, -0.61),
        ],
    )
    x = width * sin(a)
    front = ease(cos(a), 0, 0.7)
    flutes = (
        0.42 * cos(13 * a + 1.18 * sin(z * 0.10 + sin(3 * a)))
        + 0.18 * cos(20 * a + 0.047 * z)
        + 0.17 * sin(9 * a)
    )
    r = (
        flutes
        * (1 - ease(cos(a), 0.17, 0.78))
        * (1 - 0.13 * bell(z - 56, 9) - 0.72 * ease(z, 20, 0))
        * ease(z, 73, 67)
    )
    # Long folds fanning out from the sternum.
    fan = x / (1 + 0.078 * np.maximum(0, 62 - z))
    gathers = 0.42 * cos(2.19 * fan + 0.045 * z) + 0.16 * cos(4.38 * fan + 0.09 * z)
    gathers *= ease(z, 36, 52) * ease(z, 64, 56) * ease(abs(a), 1.24, 0.42)
    r = (
        r
        + gathers * ease(z, 36, 51)
        + 0.65 * bell(abs(a) - 0.83, 0.1) * ease(z, 60, 45)
    )
    y = center - (depth + r) * cos(a)
    x = x + r * sin(a)
    y -= (
        front
        * (2.84 * bell(abs(x) - 4.91, 3.06) + 0.13 * bell(x, 6.7))
        * bell(z - 64.65, 4.06)
    )
    y += front * 0.75 * bell(z - 68.32 - 1.51 * abs(x), 0.49) * ease(z, 76, 71)
    if not folds:
        return x, y, z + 0 * a
    # Scribed diagonal panels on the front of the skirt.
    cuts = np.zeros_like(y)
    for line, lo, hi in [
        (35.0 - 1.16 * x, -10, 2.4),
        (14.8 - 2.18 * x - 0.005 * x * x, -11.5, -2.85),
        (-7.8 - 2.65 * x - 0.012 * x * x, -13, -7),
        (27.1 + 2.16 * x, -3, 2.4),
    ]:
        cuts += bell(z - line, 0.5) * ease(x, lo - 0.4, lo) * ease(x, hi + 0.35, hi)
    for seam, top in [
        (-3 - 0.0004 * (z - 13) ** 2, 21),
        (-7.1 - 0.005 * (z - 10) ** 2, 13),
        (-16.72 + 0.165 * z, 47),
        (1.7 + 0.021 * z, 34),
        (9.1 - 0.044 * z, 37),
    ]:
        cuts += bell(x - seam, 0.34) * ease(z, top + 1, top - 1)
    # Return folds below the two turned hems. Their exposed edges curl
    # inward and disappear into the pleat down to the bottom of the gown.
    for left, right, base, drop in [
        (3.55, 8.12, 7.7, 0.82),
        (10.2, 13.78, 18.85, 2.55),
    ]:
        u = (x - left) / (right - left)
        lip = z - base - drop * ease(u, 0, 1)
        mask = ease(u, -0.14, 0.06) * ease(u, 1.06, 0.92) * ease(lip, 5.4, 1.7)
        y -= (
            front
            * mask
            * (0.94 * ease(lip, -0.2, 0.51) + 0.27 * bell(lip - 0.62, 0.54))
        )
        y += front * mask * 0.23 * bell(lip + 0.063, 0.28)
        y -= (
            front
            * 0.43
            * bell(x - left + 0.07 * lip, 0.62)
            * ease(lip, 3.5, 0)
            * ease(z, 0, 3)
        )
    y += front * 0.45 * cuts
    return x, y, z + 0 * a


def armholes(angles, levels, center, height, spread):
    # Faces inside each armscye, sampled at quad centres on the torso grid.
    a = (angles[0, :-1] + angles[0, 1:]) / 2
    z = (levels[:-1, 0] + levels[1:, 0]) / 2
    mask = ((abs(a) - pi / 2) / spread) ** 2 + ((z[:, None] - center) / height) ** 2 < 1
    return np.flatnonzero(np.pad(mask, ((0, 0), (0, 1))))


def gown():
    a = np.r_[
        np.linspace(-pi, -1.16, 66, endpoint=False),
        np.linspace(-1.16, 1.16, 225, endpoint=False),
        np.linspace(1.16, pi, 66, endpoint=False),
    ][None, :]
    z = np.r_[
        np.linspace(0, 67, 202, endpoint=False),
        np.linspace(67, 73.75, 56),
    ][:, None]
    x, y, h = gown_surface(z, a)
    outer = np.stack([x, y, h], axis=-1)
    # The lining follows the flare. Keep it behind the deepest scribed seams.
    ix, iy, _ = gown_surface(z, a, False)
    wall = 0.45 + 0.92 * ease(z, 56, 44) * ease(z, 0, 16)
    inner = np.stack(
        [
            ix - wall * sin(a),
            iy + wall * cos(a) + 0.37 * ease(z, 51, 42) * ease(cos(a), 0.1, 0.7),
            h,
        ],
        axis=-1,
    )
    # Round the lower edge back onto the lining. No polygon spans the hem.
    outer[0, :, 2] = inner[0, :, 2] = 0.18
    lip = []
    for t in (0.16, 0.38, 0.62, 0.84):
        pts = (1 - t) * inner[0] + t * outer[0]
        pts[:, 2] = 0.18 * (1 - sin(pi * t))
        lip.append(pts)
    shell = np.concatenate((outer, inner[::-1], lip))
    points, faces = rings(*shell.transpose(2, 0, 1), close=True)
    n = outer.shape[1]
    count = outer.shape[0] * 2 * n
    openings = set(armholes(a, z, 65.85, 1.62, 0.208))
    cut = set()

    def lining(k):
        return count - (k // n + 1) * n + k % n

    for f in openings:
        row, col = divmod(f, n)
        cut.update((f, (2 * len(z) - 2 - row) * n + col))
        for shift, i, j in [(-n, 0, 1), (1, 1, 2), (n, 2, 3), (-1, 3, 0)]:
            if f + shift in openings:
                continue
            v, w = faces[f][i], faces[f][j]
            faces.append([v, w, lining(w), lining(v)])
    return points, [f for i, f in enumerate(faces) if i not in cut]


def drape(second):
    # The cloth turns under along the free edge. Continue the return
    # into the main skirt through a recessed tongue below the corner.
    v = np.linspace(0, 1, 128)[:, None]
    u = np.linspace(0, 1, 48)[None, :]
    tip = (
        (27.1 - 1.84 * u - 1.95 * u**4) if second else (12.52 - 1.88 * u - 1.85 * u**5)
    )
    start = 61.2 if second else 62
    z = start + (tip - start) * v
    if second:
        a = 0.20 + 0.27 * v + (0.11 + 0.315 * v) * u
    else:
        a = 0.115 + 0.066 * sin(v * pi) - 0.047 * v + (0.323 * v + 0.035) * u
    lift = ease(v, 0, 0.19)
    edge = (0.48 + 0.77 * u + 0.23 * sin(pi * u)) * lift - 0.25 * (1 - lift)
    edge += 1.10 * bell(z - tip, 5) * u**1.5
    edge += 0.34 * bell(z - tip, 1.55)
    border = 3.6 + 0.37 * sin(pi * u) + 0.7 * u**4
    edge += 0.15 * ease(z - tip, border + 0.18, border - 0.32) - 0.37 * bell(
        z - tip - border, 0.36
    )
    edge -= 0.29 * ease(u, 0.92, 1) * lift
    # Turn the leading face down and back into a rounded hem with an undercut.
    lining = -0.39 + 0.12 * lift

    def layer(depth, level):
        x, y, _ = gown_surface(level, a, False)
        return np.stack([x + depth * sin(a), y - depth * cos(a), level], axis=2)

    front = layer(edge, z)
    back = layer(lining, z + 0.13)
    rows = [front]
    for angle in np.linspace(0, pi, 16)[1:-1]:
        p = 0.5 - 0.5 * cos(angle)
        d = (1 - p) * edge + p * lining
        h = z + 0.13 * p - (0.26 + 0.24 * u) * sin(angle)
        rows.append(layer(d, h)[-1:])
    rows.append(back[::-1])
    surface = np.concatenate(rows)
    pts, faces = rings(*surface.transpose(2, 1, 0))
    grid = (
        np.arange(surface.shape[0] * u.size)
        .reshape(surface.shape[1], surface.shape[0])
        .T
    )
    for side in (grid[:, 0], grid[:, -1]):
        for i in range(v.size - 1):
            faces.append([side[i], side[i + 1], side[-2 - i], side[-1 - i]])
        arc = side[v.size - 1 : 1 - v.size]
        center = len(pts)
        pts = np.vstack([pts, pts[arc].mean(axis=0)])
        faces.extend([center, a, b] for a, b in zip(arc, np.roll(arc, -1)))
    return pts, faces


def sleeve(sign):
    # Centreline from the shoulder through the crook to the wrist.
    a = np.arange(88)[None, :] * 2 * pi / 88
    # Distance down the arm and radial offset for the cuff roll and lining.
    rim, offsets = np.array(
        [
            (0.862, 0),
            (0.87, 0.01),
            (0.875, 0.23),
            (0.883, 0.40),
            (0.895, 0.46),
            (0.978, 0.46),
            (0.989, 0.42),
            (0.997, 0.31),
            (1, 0.07),
            (1.002, -0.24),
            (1, -0.5),
            (0.994, -0.67),
            (0.975, -0.72),
            (0.935, -0.55),
            (0.89, -0.47),
            (0.863, -0.43),
        ]
    ).T
    outer = np.linspace(0, 0.86, 113)
    t = np.r_[outer, rim, outer[-2::-1]][:, None]
    x, y, z, r = profile(
        t,
        [
            (0, 10.25, 0.39, 68.42, 1.22),
            (0.14, 10.94, -0.36, 65.78, 3.21),
            (0.35, 13.36, 0.22, 61.42, 3.34),
            (0.53, 15.15, 0.17, 56.76, 3.12),
            (0.66, 16.21, -0.64, 53.84, 3.13),
            (0.88, 18.1, -2.11, 48.65, 3.82),
            (1.01, 19.60, -3.59, 45.74, 4.17),
        ],
    )
    r[len(outer) :, 0] += np.r_[offsets, np.full(len(outer) - 1, -0.40)]
    # Tuck the sleeve cap under the shoulder mantle.
    z += 0.34 * bell(t - 0.12, 0.105)
    y -= 0.28 * bell(t - 0.14, 0.095)
    # Gather the outside of the elbow into two tapered, converging folds.
    along = cos(a)
    # Tension lines fan down from the shoulder into a compressed fold.
    front = ease(-sin(a), -0.36, 0.62)
    phase = 6 * a + 4.5 * t + 0.28 * sign
    r = r + (0.29 * cos(phase) + 0.095 * sin(2 * phase - 0.5)) * ease(
        t, 0.52, 0.36
    ) * ease(t, 0.08, 0.24)
    fold = t - 0.526 + 0.014 * sign * sin(a) + 0.046 * along - 0.040 * along**2 * front
    pinch = (0.26 + 0.74 * sin(a) ** 2) * (0.84 + 0.23 * along)
    r += pinch * (
        0.80 * bell(fold + 0.044 - 0.012 * sin(3 * a), 0.054)
        - 0.78 * bell(fold - 0.011, 0.021)
        + 0.68 * bell(fold - 0.056 - 0.021 * along, 0.038)
    )
    # Return crease trails into the cloth and disappears before the band.
    trail = t - 0.656 - 0.121 * along - 0.008 * sign
    r += (
        front
        * (0.35 * bell(trail, 0.055) - 0.14 * bell(trail + 0.062, 0.034))
        * ease(t, 0.82, 0.68)
    )
    r += 0.16 * cos(4 * a - 7 * t) * bell(t - 0.49, 0.26)
    b = 0.34 + 0.14 * ease(t, 0.55, 1)
    p = -0.38 * ease(t, 0.38, 0.92)
    r -= 0.22 * ease(cos(a), 0.23, 0.88) * bell(t - 0.165, 0.068)
    radial = r * cos(a)
    vertical = sin(b) * radial
    return rings(
        sign * (x + cos(b) * radial),
        y + cos(p) * r * sin(a) - sin(p) * vertical,
        z + cos(p) * vertical + sin(p) * r * sin(a),
        close=True,
    )
