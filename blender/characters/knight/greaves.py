"""Sculpt the mounted rider below the knees. Work in local millimetres."""

import bpy
import numpy as np
from characters.knight.armor import CX, ridge, unit
from pipeline.geometry.inspect_mesh import positions, triangle_indices, values

TAU = 2 * np.pi


def smooth(x):
    t = np.clip(x, 0, 1)
    return t * t * (3 - 2 * t)


def curve(x, *rows):
    """Cubic Hermite interpolation of nonuniform profile stations."""
    t, *profiles = np.array(rows).T
    data = np.asarray(profiles)
    tangents = np.gradient(data, t, axis=1)
    i = np.clip(np.searchsorted(t, x) - 1, 0, len(t) - 2)
    h = t[i + 1] - t[i]
    u = np.clip((x - t[i]) / h, 0, 1)
    return (
        data[:, i] * (1 - smooth(u))
        + data[:, i + 1] * smooth(u)
        + h * u * (1 - u) * ((1 - u) * tangents[:, i] - u * tangents[:, i + 1])
    )


def boot(a):
    """Last, welt, low heel, articulated instep and rolled ankle opening."""
    c, s = np.cos(a), np.sin(a)
    u = (1 + c) / 2

    # Narrow waist behind the ball, with a round heel and toe.
    def outline(t):
        front, back, width, shape, lift = curve(
            t,
            (0, 9.42, 1.05, 1.57, 1, 0),
            (0.14, 9.4, 0.98, 1.62, 0.98, 0.42),
            (0.28, 9.15, 0.98, 1.60, 0.94, 0.75),
            (0.4, 8.52, 1.02, 1.55, 0.79, 0.96),
            (0.55, 7.28, 1.12, 1.48, 0.55, 1.26),
            (0.78, 5.96, 1.26, 1.37, 0.25, 1.85),
            (1, 5.04, 1.39, 1.32, 0, 2.65),
        )
        y = -back - (front - back) * u
        # The toe turns slightly outwards in the stirrup.
        x = 14.29 + 0.118 * (-y - 3.15)
        w = 1 + shape * (
            0.6 * c**2
            + 0.18 * c
            + 0.075 * ridge(c - 0.44, 0.43)
            - 0.115 * ridge(c + 0.19, 0.34)
        )
        edge = 26.60 + 0.86 * c * c + 0.24 * c
        z = (
            24.93
            + 0.33 * (1 - smooth((u - 0.18) / 0.38))
            + 0.08 * smooth((u - 0.85) / 0.15)
        )
        z = z + lift * (edge - z) / 2.65
        return np.stack([x + s * width * w, y, z], -1)

    base = outline(np.array([[0.0]]))[0]
    outward = unit(
        np.cross(np.roll(base, -1, axis=0) - np.roll(base, 1, axis=0), [0, 0, 1])
    )

    def sole(inset, dz, top):
        p = base - inset * outward
        k = (p[:, 1] + 1.05) / -8.37
        arch = 0.32 * smooth((k - 0.227) / 0.024) * (1 - smooth((k - 0.28) / 0.245))
        bottom = (
            24.55
            + arch
            + 0.061 * ridge(k - 0.208, 0.010)
            + 0.075 * smooth((k - 0.85) / 0.15)
        )
        p[:, 2] = (base[:, 2] if top else bottom) + dz
        return p

    rows = [
        sole(d, z, top)
        for d, z, top in [
            (0.17, 0.045, False),
            (0.125, 0.04, False),
            (0.095, 0.006, False),
            (0.04, 0, False),
            (-0.026, 0.018, False),
            (-0.057, 0.065, False),
            (-0.063, 0.125, False),
            (-0.063, -0.085, True),
            (-0.045, -0.038, True),
            (0, 0, True),
            (0.029, -0.001, True),
        ]
    ]
    t = np.linspace(0, 1, 97)[:, None]
    shoe = outline(t)
    normal = unit(
        np.cross(
            np.roll(shoe, -1, axis=1) - np.roll(shoe, 1, axis=1),
            np.gradient(shoe, axis=0),
        )
    )
    _x, y, z = shoe.transpose(2, 0, 1)
    # Curved joints between four overlapping lames, running all the way to the welt.
    phase = -y - 0.52 * (z - 25)
    carve = -0.052 * ridge(t, 0.033)
    for mark in (4.15, 5.01, 5.87, 6.73):
        d = phase - mark
        carve = carve + (
            0.061 * ridge(d + 0.158, 0.187) - 0.074 * ridge(d, 0.112)
        ) * smooth((t - 0.008) / 0.065) * smooth((1 - t) / 0.08)
    carve -= (
        0.042 * ridge(y + 2.29 + 0.30 * (z - 25), 0.13) * smooth((t - 0.025) / 0.06)
    )
    carve += 0.045 * ridge(s, 0.065) * (c < 0)
    shoe += normal * carve[..., None]
    return np.concatenate([rows, shoe])


def greave(a, cuff, seam, normals):
    s, c = np.sin(a), np.cos(a)
    # Upper calf peaks below the knee. Keep the front shin much straighter
    # than the posterior sweep from the hollow to the ankle.
    levels = np.r_[
        np.linspace(0, 1, 32, endpoint=False),
        np.linspace(1, 2, 138, endpoint=False),
        np.linspace(2, 3, 105, endpoint=False),
    ][:, None]
    z = np.where(
        levels < 1,
        cuff[:, 2] + (29 - cuff[:, 2]) * levels,
        np.where(
            levels < 2,
            29 + 9.4 * (levels - 1),
            38.4 + (seam[:, 2] - 38.4) * (levels - 2),
        ),
    )
    cx, cy, rx, ry = curve(
        z,
        (26.4, 14.31, -3.19, 1.29, 1.66),
        (27.6, 14.18, -3.09, 1.18, 1.54),
        (28.9, 14.04, -2.94, 1.10, 1.40),
        (30.4, 13.86, -2.80, 1.21, 1.55),
        (32.2, 13.57, -2.66, 1.54, 1.88),
        (34.00, 13.26, -2.64, 1.84, 2.12),
        (34.95, 13.05, -2.73, 1.86, 2.13),
        (36.4, 12.81, -3.03, 1.72, 2.01),
        (37.7, 12.55, -3.33, 1.65, 1.94),
        (38.65, 12.33, -3.55, 1.79, 2.02),
        (39.5, 12.0, -3.67, 1.91, 2.10),
        (40.55, 11.55, -3.47, 1.89, 2.05),
        (41.8, 11.1, -2.85, 1.72, 1.85),
    )
    calf = ridge(z - 34.34, 2.1)
    x = cx + rx * s + 0.09 * calf * s * s
    y = cy - ry * c
    shin = smooth((38.2 - z) / 1.6)
    y -= 0.073 * ridge(s, 0.22) * c * shin
    y -= 0.023 * ridge(s, 0.060) * c * shin
    body = np.stack([x, y, z], -1)
    # Follow the sloping cut into the thigh, matching the existing surface
    # tangent across the transition at the top and back of the poleyn.
    depth = seam[:, 2] - z
    nx, ny, nz = normals.T
    radial = np.stack([s, -c], -1)
    slope = np.clip(
        (nz - 0.45 * nx + 0.35 * ny) / np.maximum(0.23, nx * s - ny * c), -0.85, 1.13
    )
    target = radial * slope[:, None] + [0.45, -0.35]
    target = sum(np.roll(target, k, axis=0) for k in range(-6, 7)) / 13
    extension = seam[:, :2] + depth[..., None] * target
    body[:, :, :2] += (extension - body[:, :, :2]) * (1 - smooth(depth / 1.72))[
        ..., None
    ]
    delta = z - cuff[:, 2]
    k = smooth(delta / 0.76)
    body[:, :, :2] += (1 - k[..., None]) * (cuff[:, :2] - body[0, :, :2])
    roll = 0.174 * ridge(delta - 0.20, 0.13) - 0.066 * ridge(delta - 0.425, 0.07)
    roll += 0.060 * ridge(delta - 0.66, 0.12) * ridge(c, 0.14)
    # Poleyn curves to a lower point over the shin, with a strap behind the joint.
    theta = np.arctan2(np.sin(a - 0.32), np.cos(a - 0.32))
    width = np.sqrt(theta**2 + 0.002)
    h = z - 39.32 + 0.66 * (1 - np.cos(theta))
    r = np.sqrt((width / 1.40) ** 2 + (h / 1.74) ** 2)
    lower = (width / 1.40) ** 1.23 + np.maximum(-h / 2.69, 0) ** 1.42
    r += (lower**0.67 - r) * smooth((0.26 - h) / 1.03)
    dome = 0.595 * np.maximum(1 - (r / 1.01) ** 2, 0) ** 0.80
    lip = (
        0.153 * ridge(r - 0.97, 0.054)
        - 0.068 * ridge(r - 1.055, 0.041)
        - 0.06 * ridge(r - 0.878, 0.046)
    )
    high = smooth((seam[:, 2] - z) / 0.29)
    guard = (dome + lip + 0.071 * ridge(width, 0.18) * smooth((0.93 - r) / 0.2)) * high
    belt = z - 38.55 - 0.50 * c
    band = 0.099 * smooth((0.415 - abs(belt)) / 0.131) + 0.062 * ridge(
        abs(belt) - 0.324, 0.071
    )
    band += 0.099 * ridge(belt, 0.125) * ridge(np.sin(4 * (a - np.pi)), 0.26)
    # The lip below the knee dips in the rear, exposing the recessed flexure.
    hollow = z - 36.85 - 0.70 * s * s
    band += (
        0.058 * ridge(hollow, 0.11)
        - 0.092 * smooth(hollow / 0.25) * smooth((-belt - 0.23) / 0.18)
    ) * smooth(-c / 0.57)
    pivot = np.hypot((width - 1.36) * 1.85, belt)
    boss = (
        0.199 * smooth((0.38 - pivot) / 0.155)
        + 0.125 * ridge(pivot, 0.168)
        - 0.052 * ridge(pivot - 0.224, 0.066)
    )
    relief = (
        roll
        + guard * smooth((pivot - 0.23) / 0.19)
        + (band * smooth((width - 1.31) / 0.09) + boss) * high
    )
    body[:, :, 0] += s * relief
    body[:, :, 1] -= c * relief
    return body[1:]


def cut(obj):
    """Clip both legs below the bent thigh, interpolating the existing corner UVs."""
    mesh = obj.data
    p = positions(obj).astype(float) * 1000
    f = triangle_indices(mesh)
    uv = (
        values(mesh.uv_layers.active.data, "uv", 2, np.float32).reshape(-1, 3, 2)
        if mesh.uv_layers.active
        else np.zeros((len(f), 3, 2))
    )
    d = p[:, 2] - 40.9 + 0.69 * (p[:, 1] + 3.15) - 0.47 * (abs(p[:, 0] - CX) - 12.2)
    live = d >= 0
    count = live[f].sum(axis=1)
    ids = np.cumsum(live) - 1
    new, faces, maps = [], [], []
    normals = values(mesh.vertices, "normal", 3, np.float32)
    slopes = []
    edge_ids = {}
    for tri, tex in zip(f[(count > 0) & (count < 3)], uv[(count > 0) & (count < 3)]):
        clipped = []
        for i, b in enumerate(tri):
            a = tri[i - 1]
            if live[a] != live[b]:
                key = tuple(sorted((a, b)))
                t = d[a] / (d[a] - d[b])
                if key not in edge_ids:
                    edge_ids[key] = ids[-1] + 1 + len(new)
                    slopes.append(normals[a] + t * (normals[b] - normals[a]))
                    new.append(p[a] + t * (p[b] - p[a]))
                clipped.append((edge_ids[key], tex[i - 1] + t * (tex[i] - tex[i - 1])))
            if live[b]:
                clipped.append((ids[b], tex[i]))
        for j in range(1, len(clipped) - 1):
            idx, coords = zip(clipped[0], clipped[j], clipped[j + 1])
            faces.append(idx)
            maps.append(coords)
    return (
        np.vstack([p[live], new]),
        np.vstack([ids[f[count == 3]], faces]),
        np.concatenate([uv[count == 3], maps]),
        np.arange(live.sum(), live.sum() + len(new)),
        np.asarray(slopes),
    )


# Use the same last for the shoe, stirrup and leather attachment.
TREAD_X = 14.78261
TREAD_Y = -6.36152
HEEL_SHIFT = 0.16


def fit_boot(xyz):
    x, y, z = xyz.T
    return np.column_stack(
        (
            TREAD_X - HEEL_SHIFT + (x - TREAD_X) * 1.15,
            TREAD_Y - 0.23 + (y - TREAD_Y) * 1.095,
            24.55 + (z - 24.55) * 1.12,
        )
    )


def leg(points, border, slopes, side, start):
    # Interpolate the actual rim so the new geometry joins both source resolutions.
    mask = (points[border, 0] - CX) * side > 0
    border = border[mask]
    slopes = slopes[mask] * [side, 1, 1]
    rim = points[border].copy()
    rim[:, 0] = (rim[:, 0] - CX) * side
    theta = np.arctan2((rim[:, 0] - 11.05) / 1.96, -(rim[:, 1] + 2.45) / 2.44) % TAU
    order = theta.argsort()
    theta, border = theta[order], border[order]
    n = 320
    a = np.arange(n) * TAU / n
    seam = np.stack(
        [np.interp(a, theta, col, period=TAU) for col in rim[order].T], axis=1
    )
    normals = np.stack(
        [np.interp(a, theta, col, period=TAU) for col in slopes[order].T], axis=1
    )
    shoe = boot(a)
    rows = np.concatenate([shoe, greave(a, shoe[-1], seam, normals)])
    # Carry the wider cuff through the shin, taper into the bent thigh.
    stations = rows.mean(axis=1, keepdims=True)
    z = rows[:, :, 2:3]
    blend = smooth((z - 28.2) / 3.8)
    bulk = smooth((40.6 - z) / 4.6) * smooth((seam[None, :, 2:3] - z) / 1.8)
    foot = fit_boot(rows.reshape(-1, 3)).reshape(rows.shape)
    shaft = rows + bulk * ((rows - stations) * [0.215, 0.14, 0] + [0.24, 0, 0])
    rows = (1 - blend) * foot + blend * shaft
    grid = start + np.arange(rows.shape[0] * n).reshape(-1, n)
    lo, hi = grid[:-1], grid[1:]

    def nxt(x):
        return np.roll(x, -1, axis=1)

    tri = np.stack([lo, nxt(lo), nxt(hi), lo, nxt(hi), hi], -1).reshape(-1, 3)
    # Bridge two closed contours in angular order.
    bridge = []
    i = j = 0
    while i < n or j < len(border):
        b = grid[-1, i % n]
        top = border[j % len(border)]
        if j == len(border) or (
            i < n
            and (i + 1) * TAU / n
            < (theta[j + 1] if j + 1 < len(border) else TAU + theta[0])
        ):
            i += 1
            bridge.append((b, grid[-1, i % n], top))
        else:
            j += 1
            bridge.append((b, border[j % len(border)], top))
    upper = np.vstack([tri, bridge])
    # Lay the shaft out with the seam on the back, separate from the old UV tile.
    v = np.concatenate([np.tile(a, len(rows)), theta])
    ids = upper - start
    for j, b in enumerate(border):
        ids[-len(bridge) :][upper[-len(bridge) :] == b] = rows.shape[0] * n + j
    u = (v[ids] / TAU + 0.5) % 1
    u += (np.ptp(u, axis=1) > 0.5)[:, None] & (u < 0.5)
    uv = np.stack(
        [
            u * 0.44 + (0.02 if side == 1 else 0.52) + 1,
            np.minimum(ids // n, len(rows)) * 0.73 / len(rows) + 0.02,
        ],
        -1,
    )
    # Close the sole across the width. Preserve the arch and the heel break.
    sole = []
    for k in range(n // 2):
        for face in [(-k, -k - 1, k + 1), (-k, k + 1, k)]:
            if len({i % n for i in face}) == 3:
                sole.append(face)
    floor = np.array(sole) % n
    sole_uv = (rows[0, floor, :2] - [12, -10]) * [0.07, 0.02] + [
        1.02 if side == 1 else 1.52,
        0.79,
    ]
    rows[:, :, 0] = CX + side * rows[:, :, 0]
    step = slice(None, None, side)
    return (
        rows.reshape(-1, 3),
        np.vstack([upper, floor + start])[:, step],
        np.concatenate([uv, sole_uv])[:, step],
    )


def sculpt(obj):
    points, tri, uv, border, slopes = cut(obj)
    for side in (1, -1):
        foot, faces, tex = leg(points, border, slopes, side, len(points))
        points = np.vstack([points, foot])
        tri = np.vstack([tri, faces])
        uv = np.concatenate([uv, tex])
    old = obj.data
    mesh = bpy.data.meshes.new("MountedRider")
    mesh.vertices.add(len(points))
    mesh.vertices.foreach_set("co", (points * 0.001).astype(np.float32).ravel())
    mesh.loops.add(tri.size)
    mesh.loops.foreach_set("vertex_index", tri.astype(np.int32).ravel())
    mesh.polygons.add(len(tri))
    mesh.polygons.foreach_set("loop_start", np.arange(0, tri.size, 3, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(tri), dtype=bool))
    mesh.update(calc_edges=True)
    if old.uv_layers.active:
        mesh.uv_layers.new(name="UVMap").data.foreach_set(
            "uv", uv.astype(np.float32).ravel()
        )
    for m in old.materials:
        mesh.materials.append(m)
    obj.data = mesh
    if not old.users:
        bpy.data.meshes.remove(old)
    bpy.context.view_layer.update()
