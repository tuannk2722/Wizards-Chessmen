"""Rest study in M3B world millimetres. Keep both props rigid with their grips."""

import numpy as np
from pipeline.geometry.inspect_mesh import positions

MID = -2.16
HILT = np.array([-17.975, -12.28, 51.52])
HANDLE = np.array([14.13, -12.26, 51.4])
SWORD = np.array([-17.75, -11.4, 48.85])
SHIELD = np.array([-6.05, -7.15, 49.35])


def rotation(axis, angle):
    a = np.radians(angle)
    c, s = np.cos(a), np.sin(a)
    m = np.eye(3)
    i, j = (axis + 1) % 3, (axis + 2) % 3
    m[i, i] = m[j, j] = c
    m[i, j], m[j, i] = -s, s
    return m


# Roll only the rigid sword about its long axis. The hand follows the tilt
# with its own palm frame so the thumb remains opposite the finger pads.
TILT = rotation(1, 9.65) @ rotation(0, 12)
BLADE = TILT @ rotation(2, -92)
FIST = TILT @ rotation(2, -2)
SHIELD_ROTATION = rotation(2, -67.5)


def ramp(v, a, b):
    u = np.clip((v - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def put(o, p):
    if not np.isfinite(p).all():
        raise ValueError(o.name)
    o.data.vertices.foreach_set(
        "co", np.ascontiguousarray(p * 0.001, np.float32).ravel()
    )
    o.data.update()


def unit(p):
    return p / np.linalg.norm(p, axis=-1, keepdims=True)


# M3B world mm, before recentering. The wrist sits inside the original cuff.
ELBOW = np.array([14.35, -1.7, 47.03])
WRIST = SHIELD + SHIELD_ROTATION @ (np.array([16.74, -5, 51.10]) - HANDLE)
FOREARM = unit(ELBOW - WRIST)
UPPER = unit(np.array([13.38, 6.25, 56.7]) - ELBOW)


def cut(p, f, sleeve):
    # Retain the wrist and the integrated shoulder cap. On the cloth,
    # retain the opening, turned hem and the part compressed by the strap.
    x, y, z = p.T
    h = 0.89 * (z - 52) - 0.455 * (x - 16)
    remove = (y > 2.3) if sleeve else ((x > 11) & (y > -4.65) & (h < 3.8) & (z > 43))
    cut = remove[f].all(1)
    edge = np.vstack([f[:, [i, (i + 1) % 3]] for i in range(3)])
    keys, inv = np.unique(np.sort(edge, axis=1), axis=0, return_inverse=True)
    boundary = keys[np.intersect1d(inv[np.tile(cut, 3)], inv[~np.tile(cut, 3)])]
    return f[~cut], boundary


def rim(edges, points, origin, axis, normal):
    # Walk the actual edge loop. Polar sorting alone can jump a concave edge.
    neighbours = {}
    for i, j in edges:
        neighbours.setdefault(i, []).append(j)
        neighbours.setdefault(j, []).append(i)
    if not neighbours or not all(len(v) == 2 for v in neighbours.values()):
        raise ValueError("Broken seam")
    ids = [edges[0, 0], edges[0, 1]]
    while len(ids) < len(edges):
        a, b = neighbours[ids[-1]]
        ids.append(b if a == ids[-2] else a)
    if len(set(ids)) != len(edges):
        raise ValueError("Multiple seams")
    ids = np.array(ids)
    radial = points[ids] - origin
    angles = np.arctan2(radial @ normal, radial @ axis)
    if np.unwrap(angles)[-1] < angles[0]:
        ids, angles = ids[::-1], angles[::-1]
    j = np.argmin(abs(angles))
    return np.roll(ids, -j), np.unwrap(np.roll(angles, -j))


def stitch(faces, start, end):
    # Connect loops of different densities by advancing the next angular midpoint.
    lo, a = start
    hi, b = end
    a = np.r_[a, a[0] + 2 * np.pi, np.inf]
    b = np.r_[b, b[0] + 2 * np.pi, np.inf]
    i = j = 0
    while i < len(lo) or j < len(hi):
        x = lo[i % len(lo)]
        y = hi[j % len(hi)]
        if a[i + 1] + a[i] < b[j + 1] + b[j]:
            i += 1
            faces.append((x, y, lo[i % len(lo)]))
        else:
            j += 1
            faces.append((x, y, hi[j % len(hi)]))


def fair_seams(p, tri, anchors, sleeve):
    # Relax the irregular cut loops into the regular cross sections.
    a, b = np.vstack([tri[:, [i, (i + 1) % 3]] for i in range(3)]).T
    w = np.zeros(len(p))
    w[anchors] = 1
    for factor in [0.9, 0.72, 0.45, 0.18]:
        w[np.setdiff1d(np.unique(a[w[b] > 0]), np.flatnonzero(w))] = factor
    if sleeve:
        w *= ramp(((p - SHIELD) @ SHIELD_ROTATION)[:, 1], 13.85, 14.65)
    else:
        height = (p - ELBOW) @ UPPER
        w *= ramp(height, 11.4, 10.1)
    i, j = a[w[a] > 0], b[w[a] > 0]
    count = np.maximum(1, np.bincount(i, minlength=len(p)))
    for _ in range(9):
        for v in p.T:
            mean = np.bincount(i, weights=v[j], minlength=len(p)) / count
            v += 0.55 * w * (mean - v)


def cloth_profile(height, side, inside):
    # Ease the full deltoid into the upper sleeve, with a diagonal compression
    # fold towards the armpit and tension running to the outside of the elbow.
    t = ramp(height, 9, 15.5)
    fullness = (
        4.10
        + t * (0.10 - 0.62 * side - 0.24 * inside - 0.18 * inside**2)
        - 0.41 * ramp(inside, 0.53, 0.98) * ramp(height, 10, 12.55)
    )
    crease = height - 11.45 + 1.55 * side - 0.77 * inside
    folds = (
        0.25 * np.exp(-(((crease + 0.83) / 0.88) ** 2))
        - 0.19 * np.exp(-(((crease - 0.17) / 0.66) ** 2))
        + 0.14 * np.exp(-(((crease - 1.1) / 0.9) ** 2))
    )
    return (
        fullness
        + folds * (0.12 + 0.88 * ramp(inside, -0.91, 0.38))
        + 0.075 * np.sin(4 * np.arctan2(inside, side) + height * 0.42)
    )


def shoulder_radius(height, side, inside, layer):
    # Cross at a shallow angle, then turn the sleeve hem under the cap.
    seam = 12.65 - 0.42 * side + 0.13 * inside
    return cloth_profile(height, side, inside) + layer * 0.011 * (height - seam)


def shoulder_normals(obj, center):
    # Both meshes follow the same cloth. Use its differential across the
    # join so independently simplified triangles catch the light together.
    from pipeline.geometry.inspect_mesh import values

    if not obj.name.endswith(("figure", "sleeveL")):
        return
    mesh = obj.data
    k = unit(np.cross(FOREARM, UPPER))
    m = np.cross(k, UPPER)
    q = positions(obj) * 1000 + center - ELBOW
    h = q @ UPPER
    theta = np.arctan2(q @ m, q @ k)
    side, inside = np.cos(theta), np.sin(theta)
    radial = np.outer(side, k) + np.outer(inside, m)
    tangent = np.outer(side, m) - np.outer(inside, k)
    radius = cloth_profile(h, side, inside)
    error = np.abs(np.hypot(q @ k, q @ m) - radius)
    w = (
        ramp(h, 10, 11.55)
        * ramp(h, 15.2, 13.65)
        * ramp(inside, 0.81, 0.34)
        * ramp(error, 0.68, 0.23)
    )
    old = values(mesh.vertices, "normal", 3, np.float32)
    w *= ramp(np.sum(old * radial, axis=1), 0.22, 0.62)

    def r(z, t):
        return cloth_profile(z, np.cos(t), np.sin(t))

    e = 0.02
    slope = (r(h + e, theta) - r(h - e, theta)) / (2 * e)
    twist = (r(h, theta + e) - r(h, theta - e)) / (2 * e * radius)
    target = radial - np.outer(slope, UPPER) - tangent * twist[:, None]
    normal = old + (target - old) * w[:, None]
    normal /= np.maximum(1e-9, np.linalg.norm(normal, axis=1, keepdims=True))
    normal[w == 0] = 0
    mesh.normals_split_custom_set_from_vertices(normal.tolist())


def cap(p, faces, weight, k, m):
    # Round off the flat underside of the original cap before matching
    # the two layers. Work along the surface, away from torso and strap.
    a, b = np.vstack([faces[:, [i, (i + 1) % 3]] for i in range(3)]).T
    i, j = a[weight[a] > 0], b[weight[a] > 0]
    count = np.maximum(1, np.bincount(i, minlength=len(p)))
    for _ in range(36):
        for v in p.T:
            mean = np.bincount(i, weights=v[j], minlength=len(p)) / count
            v += 0.54 * weight * (mean - v)
    idx = np.flatnonzero(weight)
    q = p[idx] - ELBOW
    height = q @ UPPER
    radius = np.hypot(q @ k, q @ m)
    side, inside = (q @ k) / radius, (q @ m) / radius
    target = shoulder_radius(height, side, inside, 1)
    blend = (
        ramp(inside, 0.85, 0.41)
        * weight[idx]
        * ramp(height, 10.1, 11.95)
        * ramp(height, 16.75, 13.45)
    )
    p[idx] += ((target - radius) * blend)[:, None] * (
        np.outer(side, k) + np.outer(inside, m)
    )


def shield_arm(obj, p, sleeve):
    from pipeline.geometry.inspect_mesh import triangle_indices

    faces, edges = cut(p, triangle_indices(obj.data), sleeve)
    x, y, z = p.T
    elbow, f, h = ELBOW, FOREARM, UPPER
    k = unit(np.cross(f, h))
    n = np.cross(k, f)
    m = np.cross(k, h)
    # Original hand, cuff and strap seat remain in the common grip frame.
    hand = (grasp(p, True) - HANDLE) @ SHIELD_ROTATION.T + SHIELD
    if sleeve:
        hand[:, 2] -= 0.18 * ramp(y, 5, 1) * ramp(y, -5, -2) * ramp(z, 50, 53)
        hand[:, 2] -= 0.19 * ramp(z, 49, 46) * ramp(y, -2, 0) * ramp(y, 4, 2)
        posed = hand
    else:
        original = unit(np.array([-0.455, 0, 0.89]))
        outer = np.cross([0, 1, 0], original)
        origin = np.array([16, 10, 52])
        d = (p - origin) @ outer
        height = (p - origin) @ original
        right = unit(np.cross([0, 1, 0], h))
        upper = (
            elbow
            + np.outer(height + 7.1, h)
            + np.outer(d, right)
            + np.outer(y - 10, np.cross(h, right))
        )
        weight = (
            ramp(x, 8.9, 13)
            * ramp(height, 12.2, 5)
            * ramp(height, -1, 1.8)
            * ramp(d, -5.8, -4.1)
        )
        posed = p + (upper - p) * weight[:, None]
        palm = (x > 10) & (y < 0) & (z > 42) & (z < 58)
        posed[palm] = hand[palm]
        shoulder = (
            ramp(height, 2, 4.2)
            * ramp(height, 10.3, 7.7)
            * ramp(d, -5.4, -3.5)
            * ramp(np.hypot(d, y - 10), 6.1, 4.9)
        )
        cap(posed, faces, shoulder, k, m)
    first = rim(edges[p[edges[:, 0], 1] < 4], posed, elbow, k, n)
    if not sleeve:
        last = rim(edges[p[edges[:, 0], 1] >= 4], posed, elbow, k, m)
    sections, theta = arm_sections(sleeve, k, n, m)
    count = len(theta)
    links = []
    previous = first
    for i in range(len(sections)):
        layer = (len(p) + i * count + np.arange(count), theta)
        stitch(links, previous, layer)
        previous = layer
    if not sleeve:
        stitch(links, previous, last)
    vertices = np.vstack([posed, *sections])
    used, indices = np.unique(np.vstack([faces, links]), return_inverse=True)
    vertices = vertices[used]
    fair_seams(
        vertices, indices.reshape(-1, 3), np.searchsorted(used, edges.ravel()), sleeve
    )
    obj.data.clear_geometry()
    obj.data.from_pydata(
        (vertices * 0.001).tolist(), [], indices.reshape(-1, 3).tolist()
    )
    obj.data.update()
    return vertices


def arm_sections(sleeve, k, n, m):
    elbow, f, h = ELBOW, FOREARM, UPPER
    turn = np.arccos(f @ h)
    slope = np.tan(turn / 2)
    # Rings of the forearm, elbow and upper arm, in the flexion plane.
    count = 80 if sleeve else 56
    theta = np.arange(count) * 2 * np.pi / count
    side = np.cos(theta)
    inside = np.sin(theta)
    r = 3.94 if sleeve else 2.81
    sections = []
    across = r * side
    depth = r * inside
    # Each longitudinal strip has its own short tangent arc. This lets
    # the inner elbow compress while retaining a distinct outside corner.
    radius = (2.62 if sleeve else 2.04) - 0.235 * depth
    inset = (depth + radius) * slope
    start = -5.85 if sleeve else -11.45
    for u in np.linspace(0, 1, 10 if sleeve else 16, endpoint=False):
        along = start + (-inset - start) * u
        b = (
            r + 0.30 * (1 - ramp(u, 0, 1))
            if sleeve
            else 2.26 + 0.72 * ramp(u, 0, 0.73) - 0.17 * ramp(u, 0.73, 1)
        )
        if sleeve:
            b += (
                0.08
                * np.sin(2 * np.pi * u)
                * ramp(inside, -0.9, 0.4)
                * ramp(inside, 1, 0.3)
                * np.sin(u * np.pi)
            )
        # The extensor mass widens towards the elbow, the wrist stays slim.
        width = b if sleeve else b - 0.26 * (1 - u) ** 2 + 0.17 * np.sin(np.pi * u) ** 2
        sections.append(
            elbow
            + np.outer(along, f)
            + np.outer(side * width, k)
            + np.outer(inside * b, n)
        )
    for angle in np.linspace(0, turn, 19):
        q = (
            elbow
            + np.outer(across, k)
            + np.outer(radius * np.sin(angle) - inset, f)
            + np.outer(depth + radius * (1 - np.cos(angle)), n)
        )
        # Keep the point of the elbow taut. The crease is on the opposing surface.
        t = angle / turn
        tip = 0.34 * ramp(inside, -0.35, -1) * np.sin(np.pi * t) ** 2
        crease = (
            (0.24 if sleeve else 0.12)
            * ramp(inside, -0.1, 0.9)
            * np.sin(np.pi * t) ** 2
        )
        if sleeve:
            ridge = (
                0.21
                * np.sin(2 * np.pi * t)
                * np.sin(np.pi * t) ** 2
                * ramp(inside, -0.65, 0.8)
            )
            q += np.outer(ridge * side, k) + np.outer(
                ridge * inside, n * np.cos(angle) - f * np.sin(angle)
            )
        q -= np.outer(tip + crease, n * np.cos(angle) - f * np.sin(angle))
        sections.append(q)
    for u in np.linspace(0, 1, 38 if sleeve else 13)[1:]:
        along = inset + ((14.6 if sleeve else 8.45) - inset) * u
        b = r + (0.14 if sleeve else 0.42) * ramp(u, 0, 0.85)
        if sleeve:
            phase = along - 2.05 * side + 0.44 * np.sin(2 * theta)
            fold = (
                0.39 * np.exp(-(((phase - 6.32) / 1.04) ** 2))
                - 0.25 * np.exp(-(((phase - 7.62) / 0.75) ** 2))
                + 0.16 * np.exp(-(((phase - 8.81) / 1.10) ** 2))
            )
            b += fold * ramp(inside, -1, 0.1) * ramp(u, 0, 0.18)
            b += 0.10 * np.sin(5 * theta + 0.23 * along) * np.sin(np.pi * u) ** 2
            outer = shoulder_radius(along, side, inside, -1)
            b += (outer - b) * ramp(along, 8.7, 11.5)
            b -= 0.68 * ramp(along, 13.63, 14.6)
        width = b if sleeve else b - 0.17 * np.sin(np.pi * u) ** 2
        sections.append(
            elbow
            + np.outer(along, h)
            + np.outer(side * width, k)
            + np.outer(inside * b, m)
        )
    return sections, theta


def sword_arm(p, sleeve):
    x, y, z = p.T
    a = MID - x
    hand = (grasp(p, False) - HILT) @ FIST.T + SWORD
    forearm = (p - np.array([-21.36, 3, 50])) @ rotation(2, 2.5).T + [
        -19.96,
        3.74,
        47.45,
    ]
    if not sleeve:
        # The web turns with the hilt. Release the back of the hand into the forearm axis.
        weight = ramp(y, -4.8, -11.75)
        weight = np.maximum(weight, ramp(x, -21.95, -19.4) * ramp(y, -6.8, -8.55))
        forearm += (hand - forearm) * weight[:, None]
    upper = p + np.array([1.77, 0.65, -2.5])
    fold = ramp(y + 0.55 * (z - 50), 10, 1)
    q = upper + (forearm - upper) * fold[:, None]
    w = ramp(a, 10.9, 17.95) * ramp(z, 65, 52) * ramp(z, 40, 45)
    w = np.maximum(
        w, ramp(a, 10, 12.6) * ramp(y, 5, -1) * ramp(z, 62, 56.5) * ramp(z, 40, 45)
    )
    if sleeve:
        w = np.maximum(w, ramp(y, 5, -1))
    return (q - p) * w[:, None]


def grasp(p, left):
    base = HANDLE if left else HILT
    u, v, z = (p - base).T
    # Oppose the thumb and wrap the four pads around the grip.
    if left:
        # Move the palm onto the arched inner handle and curl the fingertips.
        u = (
            u
            - 0.32
            + 0.014 * z * z
            + 0.13 * ramp(u, -0.5, -1.65)
            - 0.772 * ramp(u, 0.05, 1.17) * ramp(abs(v), 2.62, 0.22) * ramp(u, 4.8, 2.5)
        )
        v = (
            v
            + (0.132 - 0.196 * ramp(z, -1.7, -3.1)) * ramp(v, 0, -1.28)
            - 0.55 * ramp(v, 0.3, 1.55)
        )
    else:
        u = u + (0.09 + 0.355 * ramp(abs(v), 1.55, 0.55)) * ramp(u, 0, -1.65)
        u += 0.038 * ramp(u, 0, -1.25) * ramp(abs(v), 1.1, 0.55)
        v = v + 0.16 * ramp(v, 0, -1.4) - 0.24 * ramp(v, 0.4, 1.6)
    grip = np.column_stack((u, v, z * (0.93 if left else 0.96))) + base
    return p + (grip - p) * ramp(p[:, 1], -6.8, -9.6)[:, None]


def soften(obj, p):
    # Fair the web-to-wrist transition only. Keep the gripping pads fixed.
    from pipeline.geometry.inspect_mesh import values

    x, y, z = p.T
    mask = ramp(z, 43, 45) * ramp(z, 55, 53)
    right = ramp(x, -16, -18.95) * ramp(y, -11, -8.65) * ramp(y, -2, -5)
    w = 0.52 * mask * right
    a, b = values(obj.data.edges, "vertices", 2).T
    i, j = np.r_[a, b], np.r_[b, a]
    i, j = i[w[i] > 0], j[w[i] > 0]
    count = np.maximum(np.bincount(i, minlength=len(p)), 1)
    for _ in range(5):
        for v in p.T:
            mean = np.bincount(i, weights=v[j], minlength=len(p)) / count
            v += w * (mean - v)


def sculpt(objects):
    parts = {}
    for name, o in objects.items():
        p = positions(o).astype(float) * 1000
        if name.endswith("shield"):
            p = (p - HANDLE) @ SHIELD_ROTATION.T + SHIELD
        if name.endswith("sword"):
            p = (p - HILT) @ BLADE.T + SWORD
        if name.endswith("figure"):
            posed = shield_arm(o, p + sword_arm(p, False), False)
            soften(o, posed)
            p = posed
        if name.endswith("sleeveL"):
            p = shield_arm(o, p, True)
        if name.endswith("sleeveR"):
            p += sword_arm(p, True)
        parts[name] = p
    all_points = np.vstack(list(parts.values()))
    center = (all_points.min(0) + all_points.max(0)) / 2
    center[2] = all_points[:, 2].min()
    for name, o in objects.items():
        put(o, parts[name] - center)
    return center
