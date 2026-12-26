"""Carved mounted fauld and paired tassets. Coordinates in millimetres."""

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import positions, triangle_indices

CX = -2.24274
FABRIC = "knight_rider.fabric"

# Half pattern from the open front edge to the rear split. Each row follows
# the belt, thigh, or hanging hem in the seated pose, never the standing leg.
PANEL = [
    [
        (2.95, -0.63, 48.68),
        (4.77, 0.42, 48.68),
        (6.16, 2.12, 48.68),
        (6.73, 4.07, 48.68),
        (6.60, 6.23, 48.68),
        (5.68, 8.15, 48.68),
        (4.13, 9.65, 48.68),
        (2.27, 10.50, 48.68),
        (0.32, 10.83, 48.68),
    ],
    [
        (5.7, -1.15, 47.42),
        (7.43, 0.1, 47.18),
        (8.31, 2.1, 46.93),
        (8.29, 4.28, 46.78),
        (7.74, 6.71, 46.76),
        (6.62, 8.86, 46.95),
        (4.76, 10.41, 47.18),
        (2.57, 11.17, 47.37),
        (0.36, 11.43, 47.55),
    ],
    [
        (8.52, -1.68, 45.77),
        (9.77, 0.03, 45.27),
        (10.19, 2.3, 44.75),
        (9.77, 4.95, 44.36),
        (8.85, 7.38, 44.24),
        (7.42, 9.43, 44.54),
        (5.35, 10.95, 45.2),
        (2.93, 11.67, 46.15),
        (0.44, 11.86, 46.72),
    ],
    [
        (11.04, -1.91, 43.94),
        (11.86, 0.31, 43.03),
        (11.84, 2.9, 42.5),
        (11.03, 5.75, 42.06),
        (9.77, 8.13, 41.86),
        (8.03, 10.07, 42.19),
        (5.93, 10.98, 43.78),
        (3.27, 11.54, 45.3),
        (0.55, 11.92, 46.22),
    ],
    [
        (13.25, -1.65, 42.05),
        (13.52, 0.93, 40.87),
        (12.84, 3.76, 40.03),
        (11.48, 6.54, 39.55),
        (9.46, 8.72, 39.3),
        (8.11, 10.25, 40.01),
        (6.14, 11.02, 42.42),
        (3.56, 11.43, 44.61),
        (0.76, 11.91, 45.76),
    ],
    [
        (13.76, -0.81, 40.44),
        (13.47, 1.52, 39.57),
        (12.27, 4.58, 38.21),
        (9.78, 7.28, 37.0),
        (7.96, 9.35, 36.15),
        (7.24, 10.83, 38.36),
        (6.22, 11.05, 41.53),
        (3.83, 11.32, 44.14),
        (1.0, 11.82, 45.48),
    ],
]


def spline(rows, steps):
    """Interpolate across rows with one-sided tangents at free edges."""
    p = np.concatenate(([2 * rows[0] - rows[1]], rows, [2 * rows[-1] - rows[-2]]))
    t = np.linspace(0, len(rows) - 1, steps)
    i = np.minimum(t.astype(int), len(rows) - 2)
    f = (t - i)[:, None, None]
    a, b, c, d = (p[i + j] for j in range(4))
    return b + 0.5 * f * (
        c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))
    )


def unit(a):
    return a / np.linalg.norm(a, axis=-1, keepdims=True)


def ridge(t, width):
    return np.exp(-((t / width) ** 2))


def tasset():
    rows = spline(np.asarray(PANEL), 73)
    xyz = spline(rows.swapaxes(0, 1), 121).swapaxes(0, 1)
    v, u = np.mgrid[0:1:73j, 0:1:121j]
    roll = np.maximum(1 - 3 * v, 0) ** 2
    xyz[..., 0] *= 1 - 0.086 * roll
    xyz[..., 1] += (4.69 - xyz[..., 1]) * 0.087 * roll
    xyz[..., 2] += 0.19 * roll
    dv, du = np.gradient(xyz, axis=(0, 1))
    normal = unit(np.cross(dv, du))
    k = np.clip((u - 0.64) * 4, 0, 1)[..., None]
    normal = unit(
        (1 - k) * normal
        + k * np.stack((0.6 * (1 - u), 1 + 0 * u, 0.18 + 0 * u), axis=2)
    )
    # The carving sweeps down from the belt and back up towards the split.
    line = 0.24 + 0.19 * np.sin(np.pi * u) + 0.11 * u
    ribs = ridge(np.sin(np.pi * (7 * u + 0.1 * v)), 0.23)
    relief = 0.156 * ribs * np.clip((line - v - 0.014) * 16, 0, 1)
    for offset in (0, 0.095, 0.19):
        relief += 0.195 * ridge(v - line - offset, 0.026) - 0.062 * ridge(
            v - line - offset - 0.034, 0.018
        )
    return xyz, normal, relief


def fauld():
    v, a = np.mgrid[0:1:37j, 0 : 2 * np.pi : 161j]
    side = np.sin(a) ** 2
    hem = 45.52 + 2.08 * side + 0.22 * (1 - np.cos(a))
    z = 48.92 + (hem - 48.92) * v
    n = np.stack((np.sin(a), -np.cos(a), v * 0), axis=-1)
    xyz = np.stack(
        (
            (5.19 + 0.88 * v - 0.88 * side * v) * np.sin(a),
            4.69 - (4.69 + 0.98 * v - 0.7 * side * v) * np.cos(a),
            z,
        ),
        axis=-1,
    )
    return xyz, n, 0.115 * ridge(v - 0.51, 0.055) - 0.07 * ridge(v - 0.59, 0.04)


def shell(pattern, loop=False):
    xyz, normal, relief = pattern

    # Distances to the four edges along the mid-surface.
    def distances(axis):
        lengths = np.linalg.norm(np.diff(xyz, axis=axis), axis=2)
        s = np.cumsum(lengths, axis=axis)
        s = np.insert(s, 0, 0, axis=axis)
        return np.minimum(s, np.take(s, [-1], axis=axis) - s)

    edge = distances(0)
    if not loop:
        edge = np.minimum(edge, distances(1))
    # Round the arris and carve a bead just inside the border.
    half = 0.39 - 0.18 * np.maximum(1 - edge / 0.23, 0) ** 2
    relief = relief * np.clip((edge - 0.18) / 0.35, 0, 1) + 0.118 * ridge(
        edge - 0.32, 0.14
    )
    sides = np.stack(
        [xyz + normal * (half + relief)[..., None], xyz - normal * half[..., None]]
    )
    if loop:
        sides = sides[:, :, :-1]
    _, nv, nu, _ = sides.shape
    ids = np.arange(2 * nv * nu).reshape(2, nv, nu)
    if loop:
        ids = np.concatenate((ids, ids[:, :, :1]), axis=2)
    faces = []

    def join(a, b):
        faces.extend(
            np.stack((a[..., :-1], b[..., :-1], b[..., 1:], a[..., 1:]), axis=-1)
            .reshape(-1, 4)
            .tolist()
        )

    join(ids[0, :-1], ids[0, 1:])
    join(ids[1, 1:], ids[1, :-1])
    join(ids[1, 0], ids[0, 0])
    join(ids[0, -1], ids[1, -1])
    if not loop:
        join(ids[0, :, 0], ids[1, :, 0])
        join(ids[1, :, -1], ids[0, :, -1])
    return sides.reshape(-1, 3), np.asarray(faces)


def atlas(pattern, loop=False):
    # Each shell gets its own horizontal strip. Give front, lining and return
    # distinct rectangles, unrolling the waist seam at the front.
    nv, nu = pattern[0].shape[:2]
    uv = np.stack(np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)), axis=2)
    result = []

    def strip(a, b):
        return np.stack(
            (a[..., :-1, :], b[..., :-1, :], b[..., 1:, :], a[..., 1:, :]), axis=-2
        ).reshape(-1, 4, 2)

    result.append(strip(uv[:-1], uv[1:]) * [0.48, 0.25] + [0.01, 0.005])
    result.append(strip(uv[1:], uv[:-1]) * [-0.48, 0.25] + [0.99, 0.005])
    for i, n in enumerate((nu, nu) if loop else (nu, nu, nv, nv)):
        edge = np.stack(np.meshgrid(np.linspace(0, 1, n), [0.0, 1.0]), axis=2)
        result.append(
            strip(edge[0], edge[1]) * [0.48, 0.025]
            + [0.01 + 0.5 * (i % 2), 0.263 + 0.034 * (i // 2)]
        )
    return np.concatenate(result)


def verify_shells(offset, waist_z):
    """Verify the actual triangles, including the GLB after reimport."""
    objects = bpy.context.scene.objects
    obj = objects[FABRIC]
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    try:
        if any(not v.is_manifold for v in bm.verts) or any(
            not e.is_contiguous for e in bm.edges
        ):
            raise ValueError("Open, loose or inconsistently oriented armor")
        count = 0
        for vertex in bm.verts:
            if vertex.tag:
                continue
            count += 1
            stack = [vertex]
            while stack:
                v = stack.pop()
                if v.tag:
                    continue
                v.tag = True
                stack.extend(e.other_vert(v) for e in v.link_edges)
        if count != 3:
            raise ValueError(f"Expected a fauld and two closed panels, got {count}")
    finally:
        bm.free()
    points = positions(obj) * 1000
    faces = triangle_indices(obj.data)
    a, b, c = points[faces.T]
    if np.min(np.linalg.norm(np.cross(b - a, c - a), axis=1)) < 1e-8:
        raise ValueError("Degenerate armor triangle")
    tree = BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True)
    for i, j in tree.overlap(tree):
        if i < j and set(faces[i]).isdisjoint(faces[j]):
            raise ValueError(f"Armor intersects itself at {i}/{j}")
    deps = bpy.context.evaluated_depsgraph_get()
    shell = BVHTree.FromObject(obj, deps)
    hits = {}
    for other in objects:
        if other.type != "MESH" or other == obj:
            continue
        if other.matrix_world != obj.matrix_world:
            raise ValueError("Expected the same space as the mounted rider")
        pairs = shell.overlap(BVHTree.FromObject(other, deps))
        if not pairs:
            continue
        centers = np.array([obj.data.polygons[i].center[:] for i, _ in pairs]) * 1000
        x, y, z = (centers - offset).T
        if other.name == "seat":
            # Both lower tips rest on the saddle skirt, below the cantle.
            if not (x.min() < CX < x.max() and z.max() < 38 and y.min() > 8):
                raise ValueError("Check the tasset tips and cantle")
        elif other.name != "knight_rider.figure" or z.min() < waist_z:
            raise ValueError(f"Unexpected armor contact with {other.name}")
        hits[other.name] = {
            "pairs": len(pairs),
            "minMm": centers.min(0).tolist(),
            "maxMm": centers.max(0).tolist(),
        }
    if set(hits) != {"seat", "knight_rider.figure"}:
        raise ValueError(f"Missing armor contact: {hits}")
    return {
        "closedParts": count,
        "triangles": len(faces),
        "selfIntersections": 0,
        "contacts": hits,
    }


def replace(obj):
    side, waist = tasset(), fauld()
    panel, quads = shell(side)
    band, rings = shell(waist, True)
    verts = np.concatenate([band, panel, panel * [-1, 1, 1]])
    verts[:, 0] += CX
    faces = np.concatenate(
        [rings, quads + len(band), quads[:, ::-1] + len(band) + len(panel)]
    )
    mesh = bpy.data.meshes.new("MountedFauld")
    mesh.from_pydata((verts * 0.001).tolist(), [], faces.tolist())
    mesh.materials.append(obj.data.materials[0])
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    panel_uv = atlas(side)
    uv = np.concatenate(
        (atlas(waist, True), panel_uv + [0, 1 / 3], panel_uv[:, ::-1] + [0, 2 / 3])
    )
    mesh.uv_layers.new(name="UVMap").data.foreach_set(
        "uv", uv.astype(np.float32).ravel()
    )
    mesh.update()
    old = obj.data
    obj.vertex_groups.clear()
    obj.data = mesh
    if old.users == 0:
        bpy.data.meshes.remove(old)
    for name, start, size in (
        ("Waist", 0, len(band)),
        ("Tasset_L", len(band), len(panel)),
        ("Tasset_R", len(band) + len(panel), len(panel)),
    ):
        obj.vertex_groups.new(name=name).add(
            list(range(start, start + size)), 1.0, "REPLACE"
        )
