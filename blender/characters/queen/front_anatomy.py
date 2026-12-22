"""Continuous Front body, face and articulated fingers."""

import numpy as np
from numpy import cos, pi, sin

from .front_garments import armholes
from .front_surface import bell, ease, profile, rings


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
