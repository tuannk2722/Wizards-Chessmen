"""King rest forms. Fit new loops to the pinned carving in millimetres."""

import bmesh
import numpy as np
from numpy import cos, pi, sin
from pipeline.geometry.inspect_mesh import positions, triangle_indices


def ramp(x, a, b):
    u = np.clip((x - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def curves(u, rows):
    x, *ys = np.array(rows).T
    for y in ys:
        v = np.interp(u, x, y)
        for _ in range(3):
            v[1:-1] = 0.25 * (v[:-2] + v[2:]) + 0.5 * v[1:-1]
        yield v


def circle(n):
    return np.arange(n)[None, :] * 2 * pi / n - pi


def grid(x, y, z):
    return np.stack(np.broadcast_arrays(x, y, z), axis=-1)


def loft(xyz, *, closed=False, omit=None):
    m, n, _ = xyz.shape
    i = np.arange(m * n).reshape(m, n)
    j = np.roll(i, -1, axis=0)
    faces = np.stack((i, np.roll(i, -1, axis=1), np.roll(j, -1, axis=1), j), axis=-1)
    if not closed:
        faces = faces[:-1]
    if omit is not None:
        faces = faces[~omit]
    return xyz.reshape(-1, 3), faces.reshape(-1, 4)


def put(bm, points, faces):
    verts = [bm.verts.new(p) for p in points]
    for f in faces:
        bm.faces.new([verts[i] for i in f])
    return verts


def bridge(bm, a, b, smooth=0):
    # Stable order matters to bridge_loops, especially when counts differ.
    seam = list(a) + list(b)
    members = set(seam)
    edges = [
        e
        for v in seam
        for e in v.link_edges
        if e.is_boundary and e.verts[0] == v and e.other_vert(v) in members
    ]
    bmesh.ops.bridge_loops(bm, edges=edges)
    for _ in range(smooth):
        bmesh.ops.smooth_vert(
            bm,
            verts=seam,
            factor=0.43,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )


def finish(bm):
    bmesh.ops.delete(
        bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"
    )
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.verts.index_update()
    data = (
        [tuple(v.co) for v in bm.verts],
        [[v.index for v in f.verts] for f in bm.faces],
    )
    bm.free()
    return data


def cast(obj, origins, directions):
    """Distance from a centre line to the first surface along each spoke."""
    starts, rays = np.broadcast_arrays(origins, directions)

    def radius(p, d):
        ok, hit, _, _ = obj.ray_cast(p, d)
        return (hit - p).length * 1000 if ok else np.nan

    from mathutils import Vector

    dist = np.fromiter(
        (
            radius(Vector(p), Vector(d))
            for p, d in zip(
                (starts * 0.001).reshape(-1, 3).tolist(), rays.reshape(-1, 3).tolist()
            )
        ),
        float,
    )
    return dist.reshape(starts.shape[:-1])


def radial(obj, a, z, cy=2):
    return cast(obj, grid(0, cy, z), grid(sin(a), -cos(a), 0))


def section(bm, source, mask, point, normal):
    """Trim a local patch. Overscan keeps the cutting plane inside the patch."""
    points, faces = source
    local = faces[mask[faces].all(axis=1)]
    indices, mapping = np.unique(local.ravel(), return_inverse=True)
    patch = bmesh.new()
    put(patch, points[indices], mapping.reshape(-1, 3))
    bmesh.ops.bisect_plane(
        patch,
        geom=[*patch.verts, *patch.edges, *patch.faces],
        plane_co=point,
        plane_no=normal,
        clear_outer=True,
        dist=1e-6,
    )
    patch.verts.index_update()
    vertices = put(
        bm,
        [v.co.copy() for v in patch.verts],
        [[v.index for v in f.verts] for f in patch.faces],
    )
    rim = [vertices[v.index] for v in patch.verts if v.is_boundary]
    patch.free()
    return rim


def anatomy(obj):
    """Continuous skull, neck, trunk and arms, bridged to carved hands and legs."""
    bm = bmesh.new()
    points = positions(obj) * 1000
    source = (points, triangle_indices(obj.data))
    x, _y, h = points.T
    hip = section(bm, source, (abs(x) < 12) & (h < 64), (0, 0, 61.5), (0, 0, 1))
    a = circle(96)
    z = np.linspace(62, 91, 84)[:, None]
    w, d, cy = curves(
        z,
        [
            (62, 8.08, 5.93, 1.72),
            (65, 7.39, 5.42, 1.45),
            (69, 7.3, 5.27, 1.02),
            (74, 8.22, 5.96, 0.98),
            (79, 9.22, 6.38, 1.56),
            (82, 9.73, 6.03, 2.05),
            (84, 10.1, 5.56, 2.61),
            (86, 9.81, 4.79, 3.07),
            (87.4, 7.96, 4.05, 3.24),
            (88.8, 4, 3.5, 3.1),
            (90, 3.42, 3.35, 2.68),
            (91, 3.5, 3.7, 2.07),
        ],
    )
    chest = grid(w * sin(a), cy - d * cos(a), z)
    # A single opening at each deltoid, away from the collar.
    holes = ((abs(a + pi / a.size) - pi / 2) / 0.61) ** 2 + (
        ((z[:-1] + z[1:]) / 2 - 82.8) / 3.6
    ) ** 2 < 1
    trunk = put(bm, *loft(chest, omit=holes))
    bridge(bm, hip, trunk[: a.size], 4)
    for s in (-1, 1):
        socket = [v for v in trunk if v.is_boundary and v.co.z < 89 and v.co.x * s > 0]
        hand = section(bm, source, (x * s > 17) & (h < 65), (0, 0, 59.5), (0, 0, 1))
        t = np.linspace(0, 1, 64)[:, None]
        ax, ay, az, r, tilt = curves(
            t,
            [
                (0, 10.47, 3.12, 83, 3.46, 0.15),
                (0.09, 12.44, 3.26, 82.7, 3.43, 0.55),
                (0.2, 13.94, 3.49, 79.35, 3.25, 1.1),
                (0.38, 16.22, 3.53, 74.55, 2.98, 1.1),
                (0.54, 18.64, 3.35, 69.95, 2.52, 1.03),
                (0.69, 20.92, 2.32, 66.1, 2.72, 1),
                (0.87, 23.53, 1.18, 62.45, 2.32, 1.12),
                (1, 25.28, 0.35, 59.96, 2.08, pi / 2),
            ],
        )
        u = circle(len(socket))
        arm = put(
            bm,
            *loft(
                grid(
                    s * (ax + r * sin(tilt) * cos(u)),
                    ay + r * sin(u),
                    az + r * cos(tilt) * cos(u),
                )
            ),
        )
        bridge(bm, socket, arm[: u.size], 6)
        bridge(bm, arm[-u.size :], hand, 4)

    # Project facial relief only onto the front of the skull. Leave depth for
    # the beard, locks and inner wall of the coronet.
    b = circle(288)
    z = np.linspace(91.23, 105.95, 166)[:, None]
    w, d, cy = curves(
        z,
        [
            (91, 3.55, 3.8, 2),
            (93, 4.44, 4.94, 1.23),
            (96, 4.85, 5.3, 1.1),
            (100, 4.97, 5.28, 0.96),
            (102, 4.95, 5.42, 0.93),
            (103, 4.75, 5.15, 0.93),
            (104.4, 3.9, 4.17, 1),
            (105.6, 2.12, 2.39, 1),
            (105.95, 0.9, 1, 1),
        ],
    )
    base = grid(w * sin(b), cy - d * cos(b), z)
    front = radial(obj, b, z, 1)
    weight = ramp(z, 92.8, 94.33) * ramp(z, 103.4, 101.8) * ramp(abs(b), 1.29, 0.89)
    front -= 0.32 * ramp(z, 94.6, 93.8)
    shape = (
        base + (grid(front * sin(b), 1 - front * cos(b), z) - base) * weight[..., None]
    )
    skull = put(bm, *loft(shape))
    bridge(bm, trunk[-a.size :], skull[: b.size], 3)
    bm.faces.new(skull[-b.size :])
    return finish(bm)


def crown(obj):
    p = positions(obj) * 1000
    bm = bmesh.new()
    section(
        bm,
        (p, triangle_indices(obj.data)),
        p[:, 2] > 101,
        (0, 0, 103.65),
        (0, -0.10, -1),
    )
    # Above this oblique plane the scalp is a separate island.
    top = max(bm.verts, key=lambda v: v.co.z)
    connected = {top}
    stack = [top]
    while stack:
        v = stack.pop()
        for e in v.link_edges:
            other = e.other_vert(v)
            if other not in connected:
                connected.add(other)
                stack.append(other)
    bmesh.ops.delete(
        bm, geom=[v for v in bm.verts if v not in connected], context="VERTS"
    )
    edge = [e for e in bm.edges if e.is_boundary]
    for dz, scale in ((-0.98, 0.986), (-0.25, 1.013), (-0.15, 0.987)):
        geom = bmesh.ops.extrude_edge_only(bm, edges=edge)["geom"]
        for v in geom:
            if isinstance(v, bmesh.types.BMVert):
                v.co.x *= scale
                v.co.y = 1 + (v.co.y - 1) * scale
                v.co.z += dz
        edge = [e for e in geom if isinstance(e, bmesh.types.BMEdge) and e.is_boundary]
    bmesh.ops.bridge_loops(bm, edges=edge)
    # Extrusion can emit the same rim faces in different orders. Fix the
    # accumulation order of smooth normals before building the export mesh.
    points, faces = finish(bm)
    return points, sorted(faces)


def hair(obj):
    """Two carved shells sharing the rigid head attachment, clear of the face."""
    bm = bmesh.new()
    for beard in (True, False):
        t = np.linspace(0, 1, 134)[:, None]
        u = np.linspace(-1, 1, 141 if beard else 274)[None, :]
        if beard:
            low = 82.45 + 6.15 * abs(u) ** 1.58
            high = 94.18 + 1.4 * np.exp(-((u / 0.42) ** 2)) - 1.53 * abs(u) ** 3
        else:
            low = 85.1 + 4.5 * abs(u) ** 2 + 0.48 * cos(23 * u)
            high = 102.65 - 0.53 * abs(u)
        z = low + t * (high - low)
        if beard:
            a = u * (0.52 + 0.33 * ramp(z, 85, 92))
        else:
            a = pi + u * (1.88 + 0.30 * ramp(z, 91, 100))

        # The outermost hit preserves projecting tips over the neckline.
        outer = grid(18 * sin(a), 2 - 18 * cos(a), z)
        r = 18 - cast(obj, outer, grid(-sin(a), cos(a), 0))
        if beard:
            r += 0.13 * ramp(t, 1, 0.85)
            r -= 0.11 * ramp(t, 0.89, 1)
        else:
            limit = (
                9.6
                - 3.25 * ramp(z, 89, 98)
                - 1.6 * ramp(abs(u), 0.54, 1) * ramp(z, 95, 88)
            )
            r = np.minimum(r, limit + 0.19 * cos(37 * u + 1.1 * sin(z)))
        for _ in range(2):
            r[1:-1, 1:-1] = 0.5 * r[1:-1, 1:-1] + 0.125 * (
                r[2:, 1:-1] + r[:-2, 1:-1] + r[1:-1, 2:] + r[1:-1, :-2]
            )
        lip = ramp(abs(u), 0.90, 1) + ramp(t, 0.15, 0)
        r -= (0.38 if beard else 0.86) * lip
        outer = grid(r * sin(a), 2 - r * cos(a), z)
        inner = grid(0.77 * r * sin(a), 2 - 0.77 * r * cos(a), z)
        # Open rectangular patch, with a returned rim on all four sides.
        v = np.arange(r.size).reshape(r.shape)
        f = np.stack([v[:-1, :-1], v[:-1, 1:], v[1:, 1:], v[1:, :-1]], axis=-1).reshape(
            -1, 4
        )
        outside = put(bm, outer.reshape(-1, 3), f)
        inside = put(bm, inner.reshape(-1, 3), f)
        bm.verts.index_update()
        for e in [
            e
            for v in outside
            for e in v.link_edges
            if e.is_boundary and e.verts[0] == v
        ]:
            i, j = e.verts
            bm.faces.new(
                [
                    i,
                    j,
                    inside[j.index - outside[0].index],
                    inside[i.index - outside[0].index],
                ]
            )
    return finish(bm)
