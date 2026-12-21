"""Carved King chair. Closed shell in floor-centred local millimetres."""

from itertools import pairwise

import bpy
import numpy as np
from characters.king.forms import ramp
from pipeline.geometry.inspect_mesh import values

BACK = 9.8
HALF_DEPTH = 15
HALF_WIDTH = 21
CLEAR = 15
SEAT = 26.4
RAIL = 37.8
TOP = 68


def shell():
    # Split the stepped solid at rail, seat and back. Sample neighbouring
    # patches on the same lattice so even the inside corners share edges.
    breaks = [
        [-HALF_WIDTH, -CLEAR, CLEAR, HALF_WIDTH],
        [-HALF_DEPTH, BACK, HALF_DEPTH],
        [0, SEAT, RAIL, TOP],
    ]
    spans = [
        [np.linspace(a, b, round((b - a) / 0.2) + 1) for a, b in pairwise(axis)]
        for axis in breaks
    ]
    cells = {
        (i, j, k)
        for i, j, k in np.ndindex(3, 2, 3)
        if j or k == 0 or (i != 1 and k == 1)
    }
    patches, faces = [], []
    offset = 0
    for cell in sorted(cells):
        for axis in range(3):
            i, j = (axis + 1) % 3, (axis + 2) % 3
            for side in (-1, 1):
                near = list(cell)
                near[axis] += side
                if tuple(near) in cells:
                    continue
                u, v = np.meshgrid(spans[i][cell[i]], spans[j][cell[j]])
                p = np.empty((*u.shape, 3))
                p[:, :, i], p[:, :, j] = u, v
                p[:, :, axis] = breaks[axis][cell[axis] + int(side > 0)]
                patches.append(p.reshape(-1, 3))
                ids = np.arange(u.size).reshape(u.shape) + offset
                offset += u.size
                quads = np.stack(
                    (ids[:-1, :-1], ids[:-1, 1:], ids[1:, 1:], ids[1:, :-1]), axis=-1
                )
                faces.append(quads.reshape(-1, 4)[:, ::side])
    xyz, indices = np.unique(np.vstack(patches), axis=0, return_inverse=True)
    faces = indices.ravel()[np.vstack(faces)]
    # A short fillet on every exposed edge, including the armrest returns.
    a, b = faces.ravel(), np.roll(faces, -1, axis=1).ravel()
    degree = np.bincount(a)
    for _ in range(9):
        for col in xyz.T:
            col[:] = 0.2 * col + 0.8 * np.bincount(a, col[b]) / degree
    return xyz, faces


def ribbon(x, y, knots):
    """A tapered relief following a Catmull-Rom centreline (u, v, half width)."""
    path = np.array([knots[0], *knots, knots[-1]])
    field = np.full_like(x, 10.0)
    for a, b, c, d in zip(path, path[1:], path[2:], path[3:]):
        for t in np.linspace(0, 1, 1 + int(np.linalg.norm(c - b) * 7)):
            u, v, r = b + 0.5 * t * (
                c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))
            )
            local = (abs(x - u) < r + 0.3) & (abs(y - v) < r + 0.3)
            field[local] = np.minimum(
                field[local], np.hypot(x[local] - u, y[local] - v) / r
            )
    return ramp(field, 1.12, 0.68) * (0.99 - 0.21 * np.minimum(field, 1) ** 2)


def scroll(x, z):
    # Two mirrored volutes and the small central boss.
    x = abs(x)
    t = np.linspace(0, 2.48 * np.pi, 44)
    radius = 0.5 + 0.53 * t
    points = list(
        zip(10.5 + 1.52 * radius * np.cos(t), radius * np.sin(t), 0.84 + 0.06 * t)
    )
    curl = ribbon(
        x,
        z,
        points
        + [
            (5.2, 3.6, 1.25),
            (2, 1.5, 1.18),
            (1.75, -1.1, 1),
            (4, -3.5, 1),
            (8, -4.5, 0.75),
            (15, -4.9, 0.24),
        ],
    )
    leaf = ribbon(
        x, z, [(17.8, -4.8, 0.25), (16, -3, 1), (13, -2.7, 0.6), (10, -3, 0.2)]
    )
    return np.maximum.reduce([curl, leaf, ramp(np.hypot(x, z - 3.8), 1.72, 1.05)])


def beast(u, v):
    # Facing the front of the seat. The neck turns under the diagonal
    # tail at the lower crossing and passes over it at the upper crossing.
    body = ribbon(
        u,
        v,
        [
            (4, 22, 1.35),
            (6.7, 26, 2.38),
            (10, 25, 2.45),
            (14, 19, 2.4),
            (19, 10, 2.1),
            (20, 5, 1.95),
            (17, 4, 1.8),
            (10, 12, 1.66),
            (6, 15, 1.35),
            (3.6, 14, 0.9),
        ],
    )
    tail = ribbon(
        u,
        v,
        [
            (3, 5, 0.34),
            (5.8, 4.3, 1.3),
            (9, 5.4, 1.6),
            (15, 14, 1.57),
            (20, 24, 1.42),
            (19, 28, 1.12),
            (17.3, 27, 0.96),
            (18, 24, 0.28),
        ],
    )
    head = ribbon(
        u, v, [(2.8, 23.4, 0.8), (4, 24.5, 1.6), (7, 25.3, 2.15), (8.7, 28.5, 0.39)]
    )
    jaw = ribbon(u, v, [(3.3, 21.3, 0.42), (6.5, 21.5, 0.92), (10, 24, 0.76)])
    haunch = ribbon(
        u, v, [(3.6, 16.3, 0.42), (5, 15, 1.5), (10.5, 16.3, 1.4), (12, 19, 0.4)]
    )
    eye = np.hypot(u - 5.4, v - 25.1)
    high = np.maximum.reduce([head, body, jaw, haunch])
    high -= 0.66 * ramp(eye, 1, 0.65) * ramp(eye, 0.23, 0.51)
    over = ramp(v, 13, 9) * ramp(u, 6, 9)
    return np.maximum(high * (1 - over * tail), tail * (1 - (1 - over) * high))


def carving(xyz):
    x, y, z = xyz.T.copy()

    # Inset fields have a narrow incised rule within a broad flat border.
    def panel(mask, edge, pattern):
        relief = np.zeros(len(x))
        pick = mask & (edge > 0)
        d = edge[pick]
        relief[pick] = -0.21 * ramp(abs(d - 0.5), 0.43, 0.08) + ramp(d, 1, 1.65) * (
            -0.81 + 0.92 * pattern(pick)
        )
        return relief

    # Stop the flutes at the lip of the seat and leave both front posts square.
    front = (y < -14.9) & (abs(x) < CLEAR + 0.5)
    grooves = ramp(abs((x + 1.22) % 2.44 - 1.22), 0.36, 0.04)
    xyz[front, 1] += (
        0.31 * grooves * ramp(z, 1, 1.65) * ramp(z, 22.7, 22)
        + 0.34 * ramp(abs(z - 22.8), 0.43, 0.12)
        + 0.27 * ramp(abs(abs(x) - 15), 0.39, 0.04) * ramp(z, 26.5, 26)
    )[front]
    side = panel(
        abs(x) > 20.9,
        np.minimum(13.9 - abs(y), np.minimum(z - 1.15, 34.5 - z)),
        lambda m: beast(y[m] + 12, z[m] - 3),
    )
    xyz[:, 0] += np.sign(x) * side
    crest = np.minimum(19.5 - abs(x), 6.94 - abs(z - 59.45))
    for sign, mask in [(-1, (y < BACK + 0.01) & (y > BACK - 0.01)), (1, y > 14.9)]:
        xyz[:, 1] += sign * panel(mask, crest, lambda m: scroll(x[m], z[m] - 59.45))

    def knot(m):
        # Interleave a pair of closed bands at the four return bends.
        u, v = x[m], z[m] - 26
        t = np.linspace(0, 2 * np.pi, 121)
        lobe = 0.68 + 0.32 * np.cos(4 * t)
        a = 15.4 * np.cos(t) * lobe
        b = 20.2 * np.sin(t) * lobe
        band = ribbon(u, v, list(zip(a, b, np.full_like(t, 1.49))))
        ring = ribbon(
            u,
            v,
            list(
                zip(
                    15.4 * (1.34 - lobe) * np.cos(t),
                    20.2 * (1.34 - lobe) * np.sin(t),
                    np.full_like(t, 1.49),
                )
            ),
        )
        over = ramp(u * v * (u**2 - (0.76 * v) ** 2), -250, 250)
        return np.maximum(band * (1 - ring * over), ring * (1 - band * (1 - over)))

    xyz[:, 1] += panel(y > 14.9, np.minimum(19.5 - abs(x), 24.4 - abs(z - 26)), knot)


def rebuild(mesh):
    xyz, faces = shell()
    carving(xyz)
    mesh.clear_geometry()
    mesh.from_pydata((xyz * 0.001).tolist(), [], faces.tolist())
    mesh.update()


def finish(obj):
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.002)
    bpy.ops.object.mode_set(mode="OBJECT")
    # Prevent distant ridges shading the long triangles in the flat recesses.
    mesh = obj.data
    points = values(mesh.vertices, "co", 3, np.float32) * 1000
    normals = values(mesh.vertices, "normal", 3, np.float32)
    for axis, plane, sign in [
        (0, HALF_WIDTH - 0.81, 1),
        (0, 0.81 - HALF_WIDTH, -1),
        (1, HALF_DEPTH - 0.81, 1),
        (1, BACK + 0.81, -1),
        (1, -HALF_DEPTH, -1),
    ]:
        mask = (np.abs(points[:, axis] - plane) < 0.045) & (
            normals[:, axis] * sign > 0.38
        )
        normals[mask] = np.eye(3)[axis] * sign
    mesh.normals_split_custom_set_from_vertices(normals.tolist())
