"""Carved Queen. Dimensions in mm, front at -Y."""

from itertools import pairwise

import bpy
import numpy as np
from numpy import cos, exp, pi, sin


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


def sculpt_face(body, source):
    # Sample the relief on the actual skull so the jaw, brows and temples
    # stay connected when the veil is hidden.
    import bmesh
    from mathutils.bvhtree import BVHTree

    points, faces = original_part(source)
    relief = BVHTree.FromPolygons(points.tolist(), faces)
    edges = [
        e
        for e in body.edges
        if all(71 <= v.co.z <= 88 and v.co.y < -1 for v in e.verts)
    ]
    bmesh.ops.subdivide_edges(body, edges=edges, cuts=6, use_grid_fill=True)
    region = [v for v in body.verts if v.co.z >= 70.95 and v.co.y < -1]
    xyz = np.array([tuple(v.co) for v in region])
    x, _y, z = xyz.T
    width = np.minimum(5.7, 2.84 + 0.51 * (z - 71.75))
    mix = ease(width - abs(x), 0, 1.26) * ease(z, 72.12, 72.92)
    for v, weight in zip(region, mix):
        if weight > 0:
            hit = relief.ray_cast((v.co.x, -20, v.co.z), (0, 1, 0))[0]
            if hit and hit.y < v.co.y:
                v.co.y += weight * (hit.y - v.co.y)
    for _ in range(3):
        bmesh.ops.smooth_vert(
            body,
            verts=region,
            factor=0.55,
            use_axis_x=False,
            use_axis_y=True,
            use_axis_z=False,
        )
    for _ in range(5):
        bmesh.ops.smooth_vert(
            body,
            verts=[v for v in region if abs(v.co.x) > 4.28 or v.co.z < 74.5],
            factor=0.47,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )


def digit_paths(sign):
    """Metacarpal heads, two knuckles and tips, in the same space as the palm."""
    paths = {
        "Thumb": [
            (19.7, -5.44, 43.63),
            (18.45, -7.26, 42.24),
            (18.09, -7.98, 40.65),
            (18.04, -8.54, 39.18),
        ]
    }
    for name, w, length, bend in [
        ("Index", -1.905, 4.91, 1.33),
        ("Middle", -0.635, 5.38, 1.56),
        ("Ring", 0.635, 5.08, 1.78),
        ("Little", 1.905, 4.06, 1.91),
    ]:
        h = 21.28 + 0.235 * w - 0.072 * w * w
        y = -5.14 + w
        z = 40.84 + 0.095 * w * w
        paths[name] = [
            (h, y, z),
            (h + 0.02, y - 0.41 + 0.04 * w, z - 0.44 * length),
            (h - 0.42 * bend, y - 0.63 + 0.055 * w, z - 0.75 * length),
            (h - bend, y - 0.75 + 0.055 * w, z - 0.94 * length),
        ]
    return {key: np.array(p) * [sign, 1, 1] for key, p in paths.items()}


def sculpt_hand(body, sign, append, bridge, digits):
    """Continuous palm, webbing, finger pads and carved nails."""
    import bmesh

    paths = digit_paths(1)
    # Rounded wrist opening and a palmar arch with a wider pad below the thumb.
    t = np.linspace(-2.5, 5.48, 33)[:, None]
    a = np.arange(48)[None, :] * pi / 24
    cx, cy, width, thick = profile(
        t,
        [
            (-2.5, 18.72, -2.61, 1.63, 1.41),
            (0, 19.6, -3.45, 1.57, 1.17),
            (1.4, 20.17, -3.96, 1.9, 1.13),
            (3.3, 20.83, -4.66, 2.39, 1.07),
            (4.74, 21.17, -5.03, 2.54, 0.95),
            (5.48, 21.28, -5.19, 2.54, 0.74),
        ],
    )
    # Even spacing across each knuckle, with shared webs on the distal rim.
    arch = ease(t, 2.1, 5.48)
    w = width * ((1 - arch) * (-cos(a)) + arch * (2 * abs(1 - a / pi) * -1 + 1))
    wnorm = w / width
    h = thick * np.sign(sin(a)) * np.maximum(0, 1 - abs(wnorm) ** (2 + arch)) ** 0.45
    back = ease(sin(a), 0, 0.6)
    ridges = cos((w / 0.635 - 1) * pi)
    h += back * (0.08 * bell(t - 4.87, 0.55) + 0.06 * bell(t - 4, 1.52)) * ridges
    h -= (1 - back) * 0.42 * bell(t - 2.7, 1.42) * bell(w + 1, 1.1)
    h -= 0.072 * w * w * ease(t, 1.1, 5.28)
    x = cx + 0.235 * w + h
    y = cy + w - 0.20 * h
    z = 45.9 - t + 0.095 * w * w * arch + 0.14 * h * ease(t, 1, -2)
    pts, faces = rings(sign * x, y, z)
    # Leave the radial side open for the thumb.
    cut = {row * a.size + k % a.size for row in range(16, 25) for k in range(-5, 2)}
    palm = append(pts, [face for i, face in enumerate(faces) if i not in cut])
    base = palm[-a.size :]
    thumb = {v for v in palm[a.size : -a.size] if v.is_boundary}
    # Connect the back of the hand to the palm between adjacent fingers.
    webs = []
    for k in range(0, 25, 6):
        p, q = base[k], base[-k]
        webs.append(
            [p]
            + [body.verts.new(p.co.lerp(q.co, j / 5)) for j in range(1, 5) if p != q]
            + [q]
        )
    transition = set(base)
    for j, (name, path) in enumerate(paths.items()):
        radius = [0.69, 0.604, 0.613, 0.574, 0.506][j]
        # Align sections to the local tangent, tapering the last phalanx
        # into an oval nail bed and rounded pulp instead of a conical tip.
        u = np.linspace(0.54 if j == 0 else 0.165, 1, 37)[:, None]
        nodes = [(r, *v) for r, v in zip((0, 0.435, 0.738, 1), path)]
        center = np.column_stack(list(profile(u, nodes)))
        tangent = np.gradient(center, axis=0)
        if j == 0:
            tangent += ease(u, 0.72, 0.53) * np.array([-0.072, -0.08, 0.01])
        tangent /= np.linalg.norm(tangent, axis=1)[:, None]
        lateral = np.cross(tangent, [0.46, -0.89, 0.05] if not j else [1, -0.20, 0])
        lateral /= np.linalg.norm(lateral, axis=1)[:, None]
        dorsal = np.cross(lateral, tangent)
        if j:
            lateral *= -1
        ang = np.arange(32)[None, :] * pi / 16
        rad = radius * (
            1
            - 0.246 * u
            + 0.069 * bell(u - 0.42, 0.067)
            + 0.054 * bell(u - 0.735, 0.05)
            - 0.038 * bell(u - 0.56, 0.085)
            + 0.034 * bell(u - 0.87, 0.068)
        )
        if not j:
            rad += 0.02 * ease(u, 0.63, 0.45)
        cap = np.sqrt(1 - np.maximum(0, (u - 0.887) / 0.114) ** 2)
        side = sin(ang)
        top = cos(ang)
        nail = ((side / 0.67) ** 4 + ((u - 0.876) / 0.104) ** 4) ** 0.25
        relief = (0.078 * ease(nail, 1, 0.77) - 0.055 * bell(nail - 1, 0.14)) * ease(
            top, 0.3, 0.75
        )
        crease = (0.032 * bell(u - 0.44, 0.021) + 0.027 * bell(u - 0.74, 0.02)) * ease(
            top, 0, -0.6
        )
        coord = (
            center[:, None, :]
            + (rad * side * cap)[:, :, None] * lateral[:, None, :]
            + ((rad * top * 1.065 + relief + crease) * cap)[:, :, None]
            * dorsal[:, None, :]
        )
        coord[:, :, 0] *= sign
        pts, faces = rings(*coord.transpose(2, 0, 1))
        tube = append(pts, faces)
        body.faces.new(tube[-ang.size :])
        for row, value in enumerate(u[:, 0]):
            for vertex in tube[row * ang.size : (row + 1) * ang.size]:
                digits[vertex] = (j + 1, value)
        opening = set(tube[: ang.size])
        if not j:
            # Match radial edge to the thumb base by perimeter, with the
            # thumbnail facing forward and the web on the distal side.
            rim = [(r, 2) for r in range(16, 12, -1)] + [
                (12, k) for k in range(2, -5, -1)
            ]
            rim += [(r, -5) for r in range(12, 21)] + [(21, k) for k in range(-5, 2)]
            rim += [(r, 2) for r in range(21, 16, -1)]
            socket = [palm[(r + 4) * a.size + k % a.size] for r, k in rim]
            for i, v in enumerate(socket):
                body.faces.new([socket[i - 1], v, tube[i], tube[(i - 1) % len(socket)]])
            transition.update(thumb)
            transition.update(
                palm[r * a.size + k % a.size]
                for r in range(10, 29)
                for k in range(-10, 9)
            )
        else:
            # Complete one web at a time, so the next socket stays open.
            k = (j - 1) * 6
            loop = (
                base[k : k + 7]
                + webs[j][1:-1]
                + [base[-i] for i in range(k + 6, k - 1, -1)]
                + webs[j - 1][-2:0:-1]
            )
            loop = list(dict.fromkeys(loop))
            for a0, b0 in zip(loop, loop[1:] + loop[:1]):
                if not body.edges.get((a0, b0)):
                    body.edges.new((a0, b0))
            edges = [
                body.edges.get((a0, b0)) for a0, b0 in zip(loop, loop[1:] + loop[:1])
            ]
            edges.extend(
                e
                for v in opening
                for e in v.link_edges
                if e.verts[0] == v and e.other_vert(v) in opening
            )
            bmesh.ops.bridge_loops(body, edges=edges)
            transition.update(loop)
        transition.update(tube[: 2 * ang.size])
    for _ in range(17):
        bmesh.ops.smooth_vert(
            body,
            verts=list(transition),
            factor=0.48,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )
    return palm[: a.size]


def anatomy(source):
    """Join the original legs and sculpted hands to a new torso and relaxed arms."""
    import bmesh

    body = bmesh.new()

    digits = {}

    def append(points, faces):
        vertices = [body.verts.new(co) for co in points]
        for face in faces:
            body.faces.new([vertices[i] for i in face])
        return vertices

    def bridge(a, b):
        edges = [
            e
            for e in body.edges
            if e.is_boundary
            and (all(v in a for v in e.verts) or all(v in b for v in e.verts))
        ]
        bmesh.ops.bridge_loops(body, edges=edges)

    # Preserve the original stance and the soles on the board. The old bodice
    # and shoulder cape were part of the original figure above this plane.
    legs = bmesh.new()
    legs.from_mesh(source)
    bmesh.ops.bisect_plane(
        legs,
        geom=[*legs.verts, *legs.edges, *legs.faces],
        plane_co=(0, 0, 0.049),
        plane_no=(0, 0, -1),
        clear_inner=True,
        dist=1e-8,
    )
    legs.verts.index_update()
    xyz = np.array([tuple(v.co) for v in legs.verts]) * 1000
    blend = ease(xyz[:, 2], 37, 49)
    xyz[:, 0] *= 1 - 0.095 * blend
    xyz[:, 1] = (xyz[:, 1] - 0.98 * blend) * (1 - 0.105 * blend)
    lower = append(xyz, [[v.index for v in f.verts] for f in legs.faces])
    hip = {lower[v.index] for v in legs.verts if v.is_boundary}
    legs.free()
    # Smooth trunk profile from the pelvis through the neck into the skull.
    a = np.linspace(-pi, pi, 64, endpoint=False)[None, :]
    z = np.arange(50, 88.1, 0.5)[:, None]
    w, d, cy = profile(
        z,
        [
            (50, 8.47, 5.91, 0.12),
            (52, 7.65, 5.52, 0.06),
            (55.8, 6.51, 4.72, 0),
            (58.7, 6.88, 5.11, 0),
            (62, 7.65, 5.54, -0.05),
            (65, 8.26, 5.47, -0.08),
            (67.8, 8.48, 4.99, -0.08),
            (69.15, 7.64, 4.66, -0.12),
            (71.5, 3.65, 3.53, -0.21),
            (73.5, 3.34, 3.68, -0.56),
            (75, 4.78, 4.86, -1.05),
            (78, 6.14, 5.94, -1.04),
            (82.5, 6.97, 6.4, -0.59),
            (88, 7.33, 6.81, -0.61),
        ],
    )
    x = w * sin(a)
    y = (
        cy
        - d * cos(a)
        - ease(cos(a), 0, 0.85)
        * (
            2.03 * bell(abs(x) - 3.85, 3.22) * bell(z - 64, 3.32)
            + 0.32 * bell(x, 4) * bell(z - 53, 3)
        )
    )
    points, faces = rings(x, y, z)
    cut = set(armholes(a, z, 65.25, 3.22, 0.56))
    vertices = append(points, [f for i, f in enumerate(faces) if i not in cut])
    n = a.size
    body.faces.new(vertices[-n:])
    bridge(hip, set(vertices[:n]))
    shoulders = {v for v in vertices if v.is_boundary}

    for sign in (-1, 1):
        socket = {v for v in shoulders if v.co.x * sign > 0}
        # Rotate each ring from the lateral shoulder into the hanging upper
        # arm, then bend forward at the elbow to meet the wrist.
        t = np.linspace(0, 1, 39)[:, None]
        cx, cy, cz, r, tilt = profile(
            t,
            [
                (0, 9.14, 0.00, 65.38, 2.92, 0.33),
                (0.11, 10.87, -0.16, 65.04, 2.51, 0.92),
                (0.24, 12.43, 0.06, 63.13, 2.34, 1.10),
                (0.39, 13.88, 0.32, 60.15, 2.23, 1.22),
                (0.54, 15.08, 0.13, 56.98, 1.88, 1.21),
                (0.65, 15.94, -0.48, 54.95, 2.08, 1.20),
                (0.84, 17.35, -1.64, 51.42, 1.81, 1.19),
                (1, 18.24, -2.21, 49.53, 1.62, 1.20),
            ],
        )
        u = np.arange(len(socket))[None, :] * 2 * pi / len(socket)
        ax = cx + sin(tilt) * r * cos(u)
        ay = cy + r * sin(u)
        az = cz + cos(tilt) * r * cos(u) - 0.26 * ease(t, 0.45, 0.86) * r * sin(u)
        points, faces = rings(sign * ax, ay, az)
        arm = append(points, faces)
        bridge(socket, set(arm[: u.size]))
        hand = sculpt_hand(body, sign, append, bridge, digits)
        bridge(set(arm[-u.size :]), set(hand))
        wrist = set(arm[-3 * u.size :]) | set(hand)
        for _ in range(4):
            bmesh.ops.smooth_vert(
                body,
                verts=list(wrist),
                factor=0.42,
                use_axis_x=True,
                use_axis_y=True,
                use_axis_z=True,
            )
        join = socket | set(arm[: u.size * 4])
        for _ in range(5):
            bmesh.ops.smooth_vert(
                body,
                verts=list(join),
                factor=0.48,
                use_axis_x=True,
                use_axis_y=True,
                use_axis_z=True,
            )
    bmesh.ops.delete(
        body, geom=[v for v in body.verts if not v.link_faces], context="VERTS"
    )
    pelvis = [v for v in body.verts if 46.5 < v.co.z < 51.5 and abs(v.co.x) < 11]
    for _ in range(6):
        bmesh.ops.smooth_vert(
            body,
            verts=pelvis,
            factor=0.46,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )
    # Carry the longitudinal skin coordinates through the face subdivision.
    body.verts.index_update()
    lookup = {v.index: pair for v, pair in digits.items()}
    label = body.verts.layers.float.new("Digit")
    param = body.verts.layers.float.new("Arc")
    for v in body.verts:
        if v.index in lookup:
            v[label], v[param] = lookup[v.index]
    sculpt_face(body, source)
    body.verts.index_update()
    points = np.array([tuple(v.co) for v in body.verts])
    faces = [[v.index for v in f.verts] for f in body.faces]
    coords = np.zeros((len(points), 2), dtype=np.float32)
    for v in body.verts:
        coords[v.index] = v[label], v[param]
    body.free()
    return points, faces, coords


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


def original_part(mesh):
    import bmesh

    bm = bmesh.new()
    bm.from_mesh(mesh)
    planes = [
        ((0, 0, 0.088), (0, 0, -1)),
        ((0, -0.007, 0), (0, -1, 0)),
        ((0, 0, 0.0714), (0, 0, 1)),
    ]
    for side in (-1, 1):
        planes.append(((side * 0.0028, 0, 0.071), (-side, 0, 0.52)))
        planes.append(((side * 0.006, 0, 0), (-side, 0, 0)))
    for origin, normal in planes:
        bmesh.ops.bisect_plane(
            bm,
            geom=[*bm.verts, *bm.edges, *bm.faces],
            plane_co=origin,
            plane_no=normal,
            clear_inner=True,
            dist=1e-8,
        )
        boundary = [e for e in bm.edges if e.is_boundary]
        if boundary:
            bmesh.ops.triangle_fill(bm, edges=boundary, use_beauty=True)
    # Refine the visible mask for the raised lids and inset lip line.
    for _ in range(2):
        bmesh.ops.smooth_vert(
            bm,
            verts=[v for v in bm.verts if v.co.y < -0.0072],
            factor=0.33,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )
    edges = [e for e in bm.edges if all(v.co.y < -0.0072 for v in e.verts)]
    bmesh.ops.subdivide_edges(bm, edges=edges, cuts=3, use_grid_fill=True)
    for _ in range(3):
        bmesh.ops.smooth_vert(
            bm,
            verts=[v for v in bm.verts if v.co.y < -0.0072],
            factor=0.58,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )
    bm.verts.index_update()
    xyz = np.array([tuple(v.co) for v in bm.verts]) * 1000
    faces = [[v.index for v in f.verts] for f in bm.faces]
    bm.free()
    x, y, z = xyz.T
    x = x * 1.035 - np.sign(x) * 0.46 * ease(abs(x), 4.1, 6.1)
    y = (y + 11.1) * 0.77 - 8.28
    y += 1.6 * ease(abs(x), 2.6, 4.9) * ease(z, 78, 72)
    y += 0.98 * ease(abs(x), 4.5, 5.7)
    z = (z - 71.5) * 1.015 + 72.3
    # Bring the eyes down from the old brow and define the carved relief.
    z -= 0.85 * bell(z - 84.9, 2.75)
    front = ease(y, -5.54, -7.2)
    u = abs(x)
    eye = np.hypot((u - 2.76) / 1.54, (z - 84.02 + 0.04 * (u - 2.76)) / 1.08)
    y += front * (
        0.29 * bell(eye - 1, 0.168)
        - 0.10 * bell(eye - 1.20, 0.21)
        - 0.28 * bell(eye, 0.85)
    )
    y -= (
        front
        * 0.22
        * bell(z - 85.73 + 0.12 * (u - 2.8) ** 2, 0.46)
        * bell(u - 2.65, 2.1)
    )
    y += front * 0.25 * bell(z - 77.12 + 0.067 * x * x, 0.165) * ease(u, 2.84, 2.14)
    y -= front * 0.32 * bell(z - 77.45 + 0.08 * x * x, 0.29) * bell(u - 0.65, 1.23)
    x *= (
        1
        - 0.12 * bell(z - 79.9, 2) * bell(x, 2.9)
        + 0.055 * bell(z - 79, 4) * ease(u, 2.6, 5.4)
    )
    y += 0.66 * bell(z - 79.97, 1.55) * bell(x, 1.46)
    y += front * 0.26 * bell(z - 77.56, 0.70) * bell(x, 1.68)
    y -= front * 0.17 * bell(z - 76.76 + 0.04 * x**2, 0.28) * bell(x, 1.85)
    y -= front * 0.15 * bell(z - 77.92, 0.57) * bell(u - 0.42, 0.23)
    return np.stack((x, y, z), axis=1), faces


def make(name, geometry, material, parent, collection):
    import bmesh

    points, faces, *parameters = geometry
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata((points * 0.001).tolist(), [], faces)
    mesh.validate()
    if parameters:
        for label, data in zip(("Digit", "Arc"), parameters[0].T):
            mesh.attributes.new(label, "FLOAT", "POINT").data.foreach_set(
                "value", data.copy()
            )
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(
        bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"
    )
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-8)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if not all(e.is_manifold for e in bm.edges):
        raise ValueError(f"Open surface on {name}")
    if name == "Body":
        # Bridges must attach both hands and the two legs to the same trunk.
        pending = [next(iter(bm.verts))]
        seen = set(pending)
        while pending:
            v = pending.pop()
            for edge in v.link_edges:
                neighbor = edge.other_vert(v)
                if neighbor not in seen:
                    seen.add(neighbor)
                    pending.append(neighbor)
        if len(seen) != len(bm.verts):
            raise ValueError("Detached body geometry")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = parent
    mesh.materials.append(material)
    return obj


def build():
    from pipeline.sources import master

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.length_unit = "MILLIMETERS"
    with bpy.data.libraries.load(str(master("retopo04/rest.blend"))) as (_, data):
        data.objects = ["figure"]
    (base,) = data.objects
    parent = bpy.data.objects.new("QueenRoot", None)
    scene.collection.objects.link(parent)
    parent.empty_display_size = 0.002
    mat = bpy.data.materials.new("Ivory")
    mat.use_nodes = True
    mat.diffuse_color = (0.91, 0.68, 0.35, 1.0)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.59
    for layer, parts in [
        (
            "Body",
            {
                "Body": anatomy(base.data),
                "Crown": crown(),
            },
        ),
        (
            "Clothing",
            {
                "Skirt": gown(),
                "Drape": drape(False),
                "Fold": drape(True),
                "Veil": veil(),
                "Sleeve_L": sleeve(1),
                "Sleeve_R": sleeve(-1),
            },
        ),
    ]:
        col = bpy.data.collections.new("COL_" + layer)
        scene.collection.children.link(col)
        for name, geo in parts.items():
            make(name, geo, mat, parent, col)
    bpy.data.objects.remove(base)
    bpy.data.orphans_purge(do_recursive=True)
    parent.name = "QueenRoot"
    bpy.context.view_layer.update()
    return scene


def arm_weights(name, xyz):
    """Use the same joint fields on the arm, outer folds and lining."""
    from characters.queen.binding import SIDES

    x, y, z = xyz.T
    groups = {}
    for side, sign in SIDES.items():
        suffix = "_" + side
        u = x * sign
        if name == "Veil":
            groups["Veil" + suffix] = ease(u, 7.0, 15.7) * ease(z, 86, 67)
            continue
        cloth = name.startswith("Sleeve_")
        if cloth and not name.endswith(suffix):
            continue
        if cloth:
            arm = np.ones_like(z)
        else:
            arm = ease(u, 6.1, 11.6) * ease(z, 71, 66)
            # Upper inner arm is clear of the trunk below the axilla.
            arm = np.maximum(arm, ease(u, 8.3, 10.1) * ease(z, 65, 61))
            arm *= ease(u, 9.55, 11.0) + (1 - ease(u, 9.55, 11.0)) * ease(z, 55, 63)
            arm *= ease(z, 31, 35)
        # Projection onto the arm axis avoids a horizontal crease on a slanted arm.
        d = 0.36 * (u - 15.1) - 0.13 * (y - 0.14) - 0.92 * (z - 57.0)
        flex = ease(d, -6.4, 6.4)
        end = ease(d, 7, 12) if cloth else ease(d, 9.3, 13.1)
        shoulder_blend = np.ones_like(z) if cloth else ease(z, 67, 60.5)
        groups["Mantle" + suffix] = arm * (1 - flex) ** 2 * (1 - shoulder_blend)
        groups["UpperArm" + suffix] = arm * (1 - flex) ** 2 * shoulder_blend
        groups["Elbow" + suffix] = arm * 2 * flex * (1 - flex)
        groups["Forearm" + suffix] = arm * flex**2 * (1 - end)
        groups[("Cuff" if cloth else "Hand") + suffix] = arm * flex**2 * end
    groups["Chest"] = np.maximum(0, 1 - sum(groups.values()))
    for group in groups.values():
        group[group < 1e-6] = 0
    total = sum(groups.values())
    return {k: v / total for k, v in groups.items()}


def hand_weights(groups, xyz, side, sign):
    hand = groups["Hand_" + side]
    attrs = bpy.context.scene.objects["Body"].data.attributes
    digit, arc = np.empty((2, len(xyz)), np.float32)
    for name, data in zip(("Digit", "Arc"), (digit, arc)):
        attrs[name].data.foreach_get("value", data)
    idx = np.flatnonzero((digit > 0) & (xyz[:, 0] * sign > 0))
    for j, label in enumerate(digit_paths(sign)):
        pick = digit[idx] == j + 1
        loc = arc[idx[pick]]
        first = ease(loc, 0.36, 0.66) if not j else ease(loc, 0.17, 0.54)
        middle = ease(loc, 0.51, 0.73) if not j else ease(loc, 0.4, 0.65)
        tip = ease(loc, 0.61, 0.87)
        subset = idx[pick]
        for k, w in enumerate((first - middle, middle - tip, tip), 1):
            g = np.zeros_like(hand)
            g[subset] = hand[subset] * w
            groups[f"{label}_{k:02d}_{side}"] = g
        hand[subset] *= 1 - first


CLOTH = ("Skirt", "Drape", "Fold")
PARTS = ("Body", "Veil", "Sleeve_L", "Sleeve_R", "Crown", *CLOTH)


def full_weights(name, xyz):
    from characters.queen.binding import SIDES

    x, y, z = xyz.T
    if name == "Crown":
        return {"Head": np.ones_like(z)}
    if name.startswith("Sleeve"):
        return arm_weights(name, xyz)
    if name in CLOTH:
        groups = {}
        core = np.ones_like(z)
        hem = ease(z, 25, 4)
        front = ease(-y, -6, 3)
        knee = ease(z, 54, 34) * (1 - hem) * front
        groups["SkirtKnee"] = knee
        groups["SkirtHem"] = hem
        core -= knee + hem
        if name == "Skirt":
            for side, sign in SIDES.items():
                join = ease(sign * x, 5.8, 9.4) * ease(z, 55, 62) * ease(z, 62.8, 72)
                groups["Axilla_" + side] = join
                core -= join
    else:
        groups = arm_weights(name, xyz)
        core = groups.pop("Chest")
        if name == "Body":
            for side, sign in SIDES.items():
                hand_weights(groups, xyz, side, sign)
                suffix = "_" + side
                leg = ease(z, 50, 39) * (sign * x > 0) * core
                shin = ease(z, 32, 21)
                foot = ease(z, 10, 5)
                groups["Thigh" + suffix] = leg * (1 - shin)
                groups["Shin" + suffix] = leg * (shin - foot)
                groups["Foot" + suffix] = leg * foot
                core -= leg
    spine = ease(z, 49, 56)
    chest = ease(z, 54, 61)
    neck = ease(z, 66, 78) if name == "Veil" else ease(z, 68, 73)
    head = ease(z, 70, 83) if name == "Veil" else ease(z, 71, 76)
    groups.update(
        Pelvis=core * (1 - spine),
        Spine=core * (spine - chest),
        Chest=core * (chest - neck),
        Neck=core * (neck - head),
        Head=core * head,
    )
    # Restrict the overlap of joint falloffs to four glTF influences.
    stack = np.stack(list(groups.values()))
    dense = np.flatnonzero((stack > 1e-6).sum(axis=0) > 4)
    if len(dense):
        order = np.argsort(stack[:, dense], axis=0)
        for j, g in enumerate(groups.values()):
            g[dense[(order[:-4] == j).any(axis=0)]] = 0
    for values in groups.values():
        values[values < 1e-6] = 0
    total = sum(groups.values())
    return {key: values / total for key, values in groups.items() if values.any()}


def bind_arms(scene, full=False):
    """FK study on the standing sculpt. The relaxed pose is the zero of every control."""
    from characters.queen.binding import SIDES
    from characters.queen.mobility import arm_exercise
    from pipeline.geometry.inspect_mesh import positions
    from pipeline.rigging.controls import Layout, drive
    from pipeline.rigging.skin import skin

    layout = Layout()

    def chain(label, parent, control, start, end, group="FK"):
        head, tail = np.asarray(start) * 0.001, np.asarray(end) * 0.001
        child = layout.control(
            label, control, head, 0.48 if group == "Fingers" else 3, group
        )
        layout.attach(label, parent, (head, tail), child)
        return child

    root = chain("Root", None, None, (0, 0, 0), (0, 0, 4))
    pelvis = chain("Pelvis", "Root", root, (0, 0, 46), (0, 0, 51))
    spine = chain("Spine", "Pelvis", pelvis, (0, 0, 51), (0, 0, 56))
    chest = chain("Chest", "Spine", spine, (0, 0, 56), (0, 0, 68))
    neck = chain("Neck", "Chest", chest, (0, 0, 68), (0, 0, 72))
    chain("Head", "Neck", neck, (0, 0, 72), (0, 0, 89))
    chain("SkirtKnee", "Pelvis", pelvis, (0, -9, 34), (0, -11, 24), "Cloth")
    chain("SkirtHem", "Root", root, (0, 0, 9), (0, 0, 1), "Cloth")
    for side, sign in SIDES.items():
        suffix = "_" + side
        hip, knee, ankle = (sign * 5.35, 0, 46), (sign * 5.75, -1, 26), (sign * 6, 0, 5)
        thigh = chain("Thigh" + suffix, "Pelvis", pelvis, hip, knee)
        shin = chain("Shin" + suffix, "Thigh" + suffix, thigh, knee, ankle)
        chain("Foot" + suffix, "Shin" + suffix, shin, ankle, (sign * 6, -5, 1))
        shoulder = (sign * 0.01025, 0, 0.0658)
        elbow = (sign * 0.0151, 0.00014, 0.057)
        wrist = (sign * 0.0195, -0.00335, 0.0459)
        palm = (sign * 0.021, -0.005, 0.040)
        clavicle = chain(
            "Shoulder" + suffix,
            "Chest",
            chest,
            (sign * 5.4, 0, 66),
            np.asarray(shoulder) * 1000,
        )
        chain(
            "Axilla" + suffix,
            "Chest",
            chest,
            (sign * 9, 0, 62),
            (sign * 9, 0, 65),
            "Cloth",
        )
        chain(
            "Mantle" + suffix,
            "Shoulder" + suffix,
            clavicle,
            (sign * 7.7, 0, 66),
            np.asarray(shoulder) * 1000,
            "Cloth",
        )
        chain(
            "Veil" + suffix,
            "Mantle" + suffix,
            "CTRL_Mantle" + suffix,
            (sign * 10.1, 0, 67),
            (sign * 14, 0, 65),
            "Cloth",
        )
        upper = layout.control("UpperArm" + suffix, clavicle, shoulder, 3.4)
        fore = layout.control("Forearm" + suffix, upper, elbow, 2.9)
        hand = layout.control("Hand" + suffix, fore, wrist, 2.4)
        cuff = layout.control(
            "Cuff" + suffix, fore, (sign * 0.0178, -0.002, 0.049), 4.3, "Cloth"
        )
        half = layout.add(
            "MCH_Elbow" + suffix, upper, (elbow, (elbow[0], 0.00314, 0.057))
        )
        layout.attach(
            "UpperArm" + suffix, "Shoulder" + suffix, (shoulder, elbow), upper
        )
        layout.attach("Elbow" + suffix, "UpperArm" + suffix, (elbow, wrist), half)
        layout.attach("Forearm" + suffix, "UpperArm" + suffix, (elbow, wrist), fore)
        layout.attach("Hand" + suffix, "Forearm" + suffix, (wrist, palm), hand)
        layout.attach("Cuff" + suffix, "Forearm" + suffix, (wrist, palm), cuff)
        for digit, path in digit_paths(sign).items():
            parent = "Hand" + suffix
            control = hand
            for k, (start, end) in enumerate(pairwise(path), 1):
                label = f"{digit}_{k:02d}{suffix}"
                control = chain(label, parent, control, start, end, "Fingers")
                parent = label
    rig = layout.create(scene, "ARM_Queen", scene.objects["Body"].parent)
    for side in SIDES:
        sign = SIDES[side]
        axilla = rig.pose.bones["CTRL_Axilla_" + side]
        drive(
            axilla,
            "location",
            f".00365*max(0,{-sign}*a-.4)",
            {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
            2,
        )
        mantle = rig.pose.bones["CTRL_Mantle_" + side]
        drive(
            mantle,
            "rotation_euler",
            "a*.23",
            {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
            1,
        )
        veil = rig.pose.bones["CTRL_Veil_" + side]
        # Lift the overlying fold as the upper arm passes shoulder level.
        for axis, amount in ((0, sign * 0.00442), (2, 0.00518)):
            drive(
                veil,
                "location",
                f"{amount}*max(0,{-sign}*a-.64)**1.45",
                {"a": ("CTRL_UpperArm_" + side, ".rotation_euler[1]")},
                axis,
            )
        helper = rig.pose.bones["MCH_Elbow_" + side]
        helper.rotation_mode = "XYZ"
        for i in range(3):
            drive(
                helper,
                "rotation_euler",
                "bend*.5",
                {"bend": ("CTRL_Forearm_" + side, f".rotation_euler[{i}]")},
                i,
            )
    for name in PARTS:
        obj = scene.objects[name]
        xyz = positions(obj).astype(float) * 1000
        weights = full_weights(name, xyz)
        skin(obj, rig, xyz, weights, dict.fromkeys(weights, np.eye(4)))
    if full:
        from characters.queen.mobility import full_exercise

        return full_exercise(rig, scene)
    arm_exercise(rig, scene)


def verify_body(points, faces):
    """Reject disconnected anatomy, closed hems and blind cuffs before export."""
    from mathutils.bvhtree import BVHTree

    def surface(name):
        return BVHTree.FromPolygons(
            points[name].tolist(), faces[name].tolist(), all_triangles=True
        )

    body = surface("Body")
    skirt = surface("Skirt")
    for side, sign in [("L", 1), ("R", -1)]:
        start = (sign * 6, 0, -1)
        sole = body.ray_cast(start, (0, 0, 1))[0]
        if sole is None or abs(sole.z) > 0.03:
            raise ValueError(f"Missing grounded sole {side}")
        if skirt.ray_cast(start, (0, 0, 1), 50)[0] is not None:
            raise ValueError(f"Blocked hem {side}")
        sleeve = surface("Sleeve_" + side)
        origin = (sign * 20.6, -4.1, 43.6)
        direction = (-sign * 0.44, 0.35, 1)
        if sleeve.ray_cast(origin, direction, 13)[0] is not None:
            raise ValueError(f"Blocked cuff {side}")
        if body.ray_cast((sign * 16, -12, 55), (0, 1, 0), 18)[0] is None:
            raise ValueError(f"Missing forearm {side}")


ARM_PARTS = ("Body", "Veil", "Sleeve_L", "Sleeve_R")


def posed(frame):
    from pipeline.geometry.inspect_mesh import positions

    scene = bpy.context.scene
    scene.frame_set(frame)
    graph = bpy.context.evaluated_depsgraph_get()
    return {
        n: positions(scene.objects[n].evaluated_get(graph)) * 1000 for n in ARM_PARTS
    }


def check_motion(pts, faces, zones):
    from pipeline.validation.bind import contacts

    region = {}
    for name in (*ARM_PARTS, "Skirt", "Fold", "Drape"):
        t = faces[name]
        x, _, z = pts[name][t].mean(axis=1).T
        region[name] = t[(z < 76) & (z > 31) & (abs(x) > 5)]
    samples = {}
    for frame in (
        0,
        10,
        21,
        32,
        34,
        48,
        56,
        70,
        72,
        87,
        94,
        99,
        107,
        116,
        125,
        135,
        146,
        150,
    ):
        moving = posed(frame)
        if frame in (0, 72, 150):
            for name, xyz in moving.items():
                np.testing.assert_allclose(xyz, pts[name], rtol=0, atol=0.0001)
        if frame in (34, 107):
            for name in ("Sleeve_L", "Sleeve_R"):
                if np.linalg.norm(moving[name] - pts[name], axis=1).max() < 6:
                    raise ValueError(f"Static {name} at {frame}")
        coords = {n: moving.get(n, pts[n]) for n in region}
        for key, hits in contacts(coords, region).items():
            parts = key.split("/")
            if not moving.keys() & set(parts):
                continue
            a = parts[0]
            centers = coords[a][region[a][np.array(hits)[:, 0]]].mean(axis=1)
            if tuple(sorted(parts)) not in zones or centers[:, 2].min() < 60:
                raise ValueError(f"Exposed contact {key} at {frame}")
        samples[frame] = {n: xyz[faces[n][::83]] for n, xyz in moving.items()}
    bpy.context.scene.frame_set(0)
    return samples


def preview_settings():
    from mathutils import Vector

    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = 0.0001
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
                view = space.region_3d
                view.view_perspective = "ORTHO"
                view.view_location = (0, 0, 0.05)
                view.view_distance = 0.16
                view.view_rotation = Vector((0, 1, 0)).to_track_quat("-Z", "Y")


def join_limits():
    # Limits in mm for buried joins, excluding exposed surfaces and free edges.
    zones = {
        ("Body", "Crown"): (84, 90),
        ("Body", "Skirt"): (62, 74),
        ("Body", "Veil"): (74, 90),
        ("Crown", "Veil"): (86, 90),
        ("Skirt", "Veil"): (65, 90),
        ("Drape", "Skirt"): (7, 63),
        ("Fold", "Skirt"): (19, 62),
    }
    for side in ("L", "R"):
        sleeve = "Sleeve_" + side
        zones["Body", sleeve] = (62, 69)
        zones["Skirt", sleeve] = (61, 70)
        zones[sleeve, "Veil"] = (64, 71)
    return zones


def review(out):
    """Rebuild the standing pose and arm exercise, independently of the 3A rig."""
    from pipeline.geometry.inspect_mesh import positions, values
    from pipeline.sources import digest
    from pipeline.validation.bind import contacts

    bind_arms(build())
    preview_settings()
    bpy.context.preferences.filepaths.save_version = 0
    blend = out / "standing.pending.blend"
    glb = out / "standing.pending.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    pts, faces = {}, {}
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            pts[obj.name] = positions(obj) * 1000
            faces[obj.name] = values(obj.data.loop_triangles, "vertices", 3)
    verify_body(pts, faces)
    zones = join_limits()
    pairs = contacts(pts, faces)
    for key, hits in pairs.items():
        parts = key.split("/")
        zone = zones.get(tuple(sorted(parts)))
        if not zone:
            raise ValueError(f"Unexpected intersection {key}")
        name = parts[0]
        centers = pts[name][faces[name][np.array(hits)[:, 0]]].mean(axis=1)
        if parts[0] == "Body" and parts[1] == "Skirt":
            at_shoulder = (abs(centers[:, 0]) > 7.5) & (centers[:, 2] < 69)
            at_collar = (abs(centers[:, 0]) < 5.5) & (centers[:, 2] > 71)
            if not np.all(at_shoulder | at_collar):
                raise ValueError("Body outside the armholes or collar")
        if centers[:, 2].min() < zone[0] or centers[:, 2].max() > zone[1]:
            raise ValueError(f"Contact outside join {key}")
    if {tuple(sorted(k.split("/"))) for k in pairs} != zones.keys():
        raise ValueError("Detached part")
    samples = check_motion(pts, faces, zones)
    scene = bpy.context.scene
    frames, fps = scene.frame_end + 1, scene.render.fps
    for name in PARTS:
        scene.objects[name].parent = None
    bpy.ops.export_scene.gltf(
        filepath=str(glb),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="SCENE",
        export_force_sampling=True,
        export_anim_scene_split_object=False,
        export_frame_range=True,
        export_armature_object_remove=True,
        export_def_bones=True,
        export_optimize_animation_size=False,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = fps
    bpy.ops.import_scene.gltf(filepath=str(glb), disable_bone_shape=True)
    imported = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    if imported.keys() != pts.keys():
        raise ValueError("Standing GLB lost parts")
    corners = {}
    for name, obj in imported.items():
        obj.data.calc_loop_triangles()
        triangles = values(obj.data.loop_triangles, "vertices", 3)
        np.testing.assert_allclose(
            positions(obj)[triangles] * 1000,
            pts[name][faces[name]],
            atol=0.0001,
            rtol=0,
        )
        corners[name] = triangles[::83]
    for frame, expected in samples.items():
        for name, xyz in posed(frame).items():
            np.testing.assert_allclose(
                xyz[corners[name]],
                expected[name],
                atol=0.005,
                rtol=0,
                err_msg=f"{name} {frame}",
            )
    result = {
        "armFrames": frames,
        "armFps": fps,
        "armSamples": list(samples),
        "standing": digest(blend),
        "standingGlb": digest(glb),
        "standingTriangles": sum(len(f) for f in faces.values()),
        "standingContacts": {k: len(v) for k, v in pairs.items()},
    }
    blend.replace(out / "standing.blend")
    glb.replace(out / "standing.glb")
    return result
