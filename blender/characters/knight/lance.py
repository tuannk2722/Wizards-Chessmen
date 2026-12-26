"""Closed lance and mounted right arm. Work in millimetres until binding."""

from math import cos, pi, radians, sin

import bpy
import numpy as np
from characters.knight.proportions import ramp as ease
from mathutils import Matrix, Quaternion, Vector
from pipeline.geometry.inspect_mesh import values


def points(obj):
    return values(obj.data.vertices, "co", 3, np.float32).astype(float) * 1000


def axis():
    # Fit the carved shaft inside the closed palm in bind space.
    m = bpy.data.objects["knight_spear"].data
    p = np.empty(len(m.vertices) * 3, np.float32)
    m.vertices.foreach_get("co", p)
    p = p.reshape(-1, 3).astype(float) * 1000
    h = p[(p[:, 2] > 50) & (p[:, 2] < 59)]
    x, y, _ = h.T
    a, b, c = np.linalg.lstsq(
        np.column_stack((2 * x, 2 * y, np.ones_like(x))), x * x + y * y, rcond=None
    )[0]
    return Vector((a, b, 54.5)), np.sqrt(c + a * a + b * b)


def metal(obj):
    centre, r = axis()
    mesh = bpy.data.meshes.new("Lá giáo · Sống kép")
    pts = []
    polys = []
    n = 128

    def row(fn):
        prev = len(pts)
        for i in range(n):
            a = 2 * pi * i / n
            x, y, z = fn(a)
            pts.append(
                tuple(
                    (
                        centre
                        + Vector((x, y, z + 2.0 * min(1, max(0, (abs(z) - 5) / 12))))
                    )
                    * 0.001
                )
            )
            if prev:
                j = prev + i
                k = prev + (i + 1) % n
                polys.append((j - n, k - n, k, j))

    def tube(z, rad, pattern=0):
        def circle(a):
            rr = rad + pattern * (cos(a * 12) * 0.5 + 0.5)
            return rr * cos(a), rr * sin(a), z

        row(circle)

    def band(z, width, outer):
        for d, t in [
            (0, 0.0),
            (0.09, 0.02),
            (0.14, 0.76),
            (0.25, 0.98),
            (0.36, 1),
            (0.7, 1),
            (0.84, 0.89),
            (0.91, 0.03),
            (1, 0),
        ]:
            tube(z + width * d, r + (outer - r) * t)

    for z, t in [
        (-24.5, 0.32),
        (-24.47, 0.45),
        (-24.23, 0.75),
        (-24.14, 0.86),
        (-24.05, 0.88),
        (-23.92, 0.88),
        (-23.87, 0.79),
        (-23.81, 0.77),
        (-23.78, 0.84),
        (-23.68, 0.86),
        (-23.49, 0.86),
        (-23.44, 0.80),
        (-23.37, 0.79),
        (-23.22, 0.8),
    ]:
        tube(z, t)
    polys.append(tuple(reversed(range(n))))
    for z, t, g in [
        (-23.15, 0.79, 0),
        (-23.09, 0.76, 0.045),
        (-22.99, 0.71, 0.107),
        (-21.4, 0.67, 0.096),
        (-21.3, 0.715, 0.05),
        (-21.23, 0.76, 0),
        (-21.17, r, 0),
    ]:
        tube(z, t, g)
    band(-21.16, 0.51, 0.86)
    band(-20.61, 0.25, 0.78)
    tube(-19.9, r)
    band(-4.3, 0.25, 0.767)
    band(-4.02, 0.43, 0.81)
    tube(-3.45, r)
    tube(3.45, r)
    band(3.59, 0.43, 0.81)
    band(4.05, 0.25, 0.767)
    tube(4.55, r)
    tube(28.2, 0.672)
    tube(29.94, r)
    band(30, 0.35, 0.827)
    band(30.4, 0.62, 0.91)
    for z, t, g in [
        (31.07, 0.737, 0),
        (31.18, 0.765, 0),
        (31.29, 0.73, 0.076),
        (31.39, 0.71, 0.105),
        (32.48, 0.80, 0.11),
        (32.59, 0.885, 0.04),
        (32.68, 0.925, 0),
        (32.74, 0.938, 0),
        (32.8, 0.84, 0),
        (32.89, 0.84, 0),
        (32.97, 0.99, 0),
        (33.04, 1.016, 0),
        (33.24, 1.016, 0),
        (33.31, 0.94, 0),
        (33.38, 0.84, 0),
        (33.46, 0.84, 0),
        (33.52, 0.96, 0),
        (33.63, 0.96, 0),
        (33.73, 0.85, 0),
    ]:
        tube(z, t, g)

    # One closed surface. Mirrored lenticular bevels, fullers and spine.
    def blade(z, width, thickness, mix, cut):
        def section(a):
            u = abs(sin(a))
            f = np.interp(
                u,
                [
                    0,
                    0.047,
                    0.16,
                    0.24,
                    0.29,
                    0.33,
                    0.39,
                    0.48,
                    0.72,
                    0.78,
                    0.82,
                    0.948,
                    0.99,
                    1,
                ],
                [
                    1,
                    0.99,
                    0.75,
                    0.6,
                    0.56,
                    0.52,
                    0.525,
                    0.5,
                    0.423,
                    0.4,
                    0.365,
                    0.109,
                    0.05,
                    0,
                ],
            )
            groove = np.interp(
                u,
                [0, 0.12, 0.185, 0.225, 0.255, 0.325, 0.38, 0.54, 0.68, 0.73, 0.78, 1],
                [0, 0, 0.012, 0.045, 0.157, 0.168, 0.145, 0.077, 0.05, 0.032, 0, 0],
            )
            h = (1 - mix) * abs(cos(a)) + mix * (f - cut * groove)
            return (1 if cos(a) > 0 else -1) * thickness * h, width * sin(a), z

        row(section)

    nodes = np.array(
        [
            (33.85, 0.84, 0.82, 0.05, 0),
            (34.04, 0.86, 0.79, 0.18, 0),
            (34.31, 1, 0.77, 0.42, 0.1),
            (34.65, 1.35, 0.744, 0.69, 0.28),
            (35.12, 1.83, 0.73, 0.92, 0.66),
            (35.6, 2.105, 0.723, 1, 0.94),
            (36, 2.192, 0.71, 1, 1),
            (36.48, 2.2, 0.697, 1, 1),
            (37.18, 2.106, 0.667, 1, 1),
            (38.1, 1.945, 0.626, 1, 1),
            (39.3, 1.687, 0.566, 1, 1),
            (40.65, 1.354, 0.49, 1, 0.98),
            (42, 1.001, 0.389, 1, 0.86),
            (43.5, 0.594, 0.265, 1, 0.44),
            (44.64, 0.27, 0.134, 1, 0),
            (45.39, 0.041, 0.025, 1, 0),
        ]
    )
    nodes[:, 1] *= 0.86 + 0.14 * np.maximum(0, 1 - (nodes[:, 0] - 33.85) / 1.8)
    for i in range(len(nodes) - 1):
        a, b = nodes[i : i + 2]
        t0 = (b - nodes[max(0, i - 1)]) * 0.5
        t1 = (nodes[min(len(nodes) - 1, i + 2)] - a) * 0.5
        for t in (0, 0.25, 0.5, 0.75):
            p = (
                a
                + (b - a) * (3 - 2 * t) * t * t
                + t * (1 - t) * ((1 - t) * t0 - t * t1)
            )
            p[3:] = np.clip(p[3:], 0, 1)
            blade(*p)
    blade(*nodes[-1])
    end = len(pts)
    pts.append(tuple((centre + Vector((0, 0, 47.5))) * 0.001))
    for i in range(n):
        polys.append((end - n + i, end - n + (i + 1) % n, end))
    mesh.from_pydata(pts, [], polys)
    mesh.update()
    for f in mesh.polygons:
        f.use_smooth = len(f.vertices) <= 4
    prev = obj.data
    for mat in prev.materials:
        mesh.materials.append(mat)
    obj.data = mesh
    obj.vertex_groups.clear()
    obj.vertex_groups.new(name="Spear").add(list(range(len(pts))), 1, "REPLACE")
    if prev.users == 0:
        bpy.data.meshes.remove(prev)


def turn(x, y=0, z=0):
    return (
        Quaternion((0, 0, 1), radians(z))
        @ Quaternion((0, 1, 0), radians(y))
        @ Quaternion((1, 0, 0), radians(x))
    )


def norm(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def gauss(x):
    return np.exp(-x * x)


def matrix(rig, name):
    b = rig.pose.bones[name]
    m = np.array(b.matrix @ b.bone.matrix_local.inverted())
    m[:3, 3] *= 1000
    return m


def frame(a, b):
    a = a.normalized()
    n = a.cross(b).normalized()
    return Matrix((a, n.cross(a), n)).transposed()


def rotate(rig, E, W):
    metal(bpy.data.objects["knight_spear"])
    bones = rig.pose.bones
    hrot = turn(58, 0, 8) @ turn(0, 0, -9)
    a, b, c = [bones[n + "_R"] for n in ("UpperArm", "Forearm", "Hand")]
    S, F, P = [n.bone.head_local * 1000 for n in (a, b, c)]
    root = Vector((-11.96, 4.55, 56.83))
    Rt = (F - S).rotation_difference(E - S).to_matrix()
    Rf = frame(W - E, E - root) @ frame(P - F, F - S).transposed()

    def set_pose(b, R, pt):
        m = (R @ b.bone.matrix_local.to_3x3()).to_4x4()
        m.translation = pt * 0.001
        b.matrix = m
        bpy.context.view_layer.update()

    set_pose(a, Rt, S)
    set_pose(b, Rf, E)
    set_pose(c, hrot.to_matrix(), W)


def weights(o, sel, fields):
    sel = sel.tolist()
    for g in o.vertex_groups:
        g.remove(sel)
    for name, w in fields.items():
        w = np.rint(4096 * w).astype(int)
        choose = np.flatnonzero(w > 0)
        if not len(choose):
            continue
        vg = o.vertex_groups.get(name) or o.vertex_groups.new(name=name)
        idx = choose[np.argsort(w[choose])]
        for ii in np.split(idx, np.flatnonzero(np.diff(w[idx])) + 1):
            vg.add([sel[i] for i in ii], int(w[ii[0]]) / 4096, "REPLACE")
    o.data.update()


def finish(rig):
    # Store the bent limb as the neutral position.
    # This keeps the three joints connected without pose-bone translations.
    dg = bpy.context.evaluated_depsgraph_get()
    names = ["UpperArm_R", "Forearm_R", "Hand_R", "Spear"]
    locs = {n: rig.pose.bones[n].head.copy() for n in names}
    axis = {n: rig.pose.bones[n].matrix.to_3x3().col[2].copy() for n in names}
    tip = rig.pose.bones["Spear"].tail.copy()
    posed = {}
    for name in ("knight_rider.figure", "knight_rider.sleeveR", "knight_spear"):
        o = bpy.data.objects[name]
        posed[o] = points(o.evaluated_get(dg))
    for o, p in posed.items():
        o.data.vertices.foreach_set("co", (p * 0.001).astype(np.float32).ravel())
        o.data.update()
    for n in names:
        rig.pose.bones[n].matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = rig.data.edit_bones
    for n, end in zip(names, [locs["Forearm_R"], locs["Hand_R"], locs["Spear"], tip]):
        eb[n].head = locs[n]
        eb[n].tail = end
        eb[n].align_roll(axis[n])
        eb[n].use_connect = True
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.context.view_layer.update()


def relax(o, sel, out, influence):
    edges = np.empty(len(o.data.edges) * 2, dtype=np.int32)
    o.data.edges.foreach_get("vertices", edges)
    rev = np.full(len(o.data.vertices), -1, np.int32)
    rev[sel] = np.arange(len(sel))
    ab = rev[edges.reshape(-1, 2)]
    ab = ab[(ab >= 0).all(1)]
    i, j = ab.T
    i, j = np.r_[i, j], np.r_[j, i]
    keep = influence[i] > 0
    i, j = i[keep], j[keep]
    count = np.maximum(1, np.bincount(i, minlength=len(sel)))
    initial = out.copy()
    for _ in range(40 if len(o.data.vertices) > 90000 else 13):
        mean = np.array(
            [np.bincount(i, c[j], minlength=len(sel)) / count for c in out.T]
        ).T
        out += influence[:, None] * (mean - out)
    delta = out - initial
    for _ in range(7):
        mean = np.array(
            [np.bincount(i, c[j], minlength=len(sel)) / count for c in delta.T]
        ).T
        delta += influence[:, None] * (mean - delta)
    out -= 0.8 * delta


def fair(o, p, amount):
    me = o.data
    e = np.empty(2 * len(me.edges), np.int32)
    me.edges.foreach_get("vertices", e)
    i, j = e.reshape(-1, 2).T
    i, j = np.r_[i, j], np.r_[j, i]
    N = len(p)
    me.calc_loop_triangles()
    f = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get("vertices", f)
    a, b, c = f.reshape(-1, 3).T
    nor = np.cross(p[b] - p[a], p[c] - p[a])
    unit = lambda h: h / np.maximum(np.linalg.norm(h, axis=1, keepdims=True), 1e-10)
    normal = np.stack([np.bincount(f, np.repeat(v, 3), minlength=N) for v in nor.T], 1)
    count = np.maximum(1, np.bincount(i, minlength=N))
    smooth = lambda h: np.stack(
        [np.bincount(i, v[j], minlength=N) / count for v in h.T], 1
    )
    normal = unit(normal)
    for _ in range(12 if N > 35000 else 5):
        normal = unit(0.25 * normal + 0.75 * smooth(normal))
    plane = unit(normal[i] + normal[j])
    for _ in range(18 if N > 35000 else 9):
        delta = np.einsum("ij,ij->i", p[j] - p[i], plane)
        p += (
            normal
            * (0.72 * amount * np.bincount(i, delta, minlength=N) / count)[:, None]
        )


def rake(P, a, b):
    return (
        np.asarray(P) @ np.array(Vector(a).rotation_difference(Vector(b)).to_matrix()).T
    )


def set_guard(rig):
    S, F, P = [
        np.array(rig.pose.bones[name + "_R"].bone.head_local) * 1000
        for name in ["UpperArm", "Forearm", "Hand"]
    ]
    E = np.array((-14.32, 4.76, 52.83))
    W = np.array((-16.86, -2.95, 49.14))
    relief = 1.01
    rotate(rig, Vector(E), Vector(W))
    for name in ["knight_rider.figure", "knight_rider.sleeveR"]:
        o = bpy.data.objects[name]
        sleeve = name.endswith("sleeveR")
        q = points(o)
        x, y, z = q.T
        sel = (
            np.arange(len(q))
            if sleeve
            else np.flatnonzero((x < -6.75) & (z > 49.4) & (z < 65))
        )
        p = q[sel]
        x, y, z = p.T
        d = (-x - 11.02) * 0.563 - (y - 3.38) * 0.136 - (z - 56.47) * 0.815
        r = (p - F) @ norm(norm(F - S) + norm(P - F))
        t = ease(r, -2.60, 2.85)
        hand = ease(-y, 2.4, 6.21)
        arm = (
            ease(d, -3.25, 0.25)
            * ease(-x, 7.48, 10.14)
            * ease(z, 50.3, 52.0)
            * ease(z, 60.2, 57.9)
        )
        arm = np.maximum(arm, ease(-y, 1.1, 3.55) * ease(-x, 7.35, 9.42))
        arm[(y < -3.65) & (z < 59.0)] = 1
        arm *= ease(z, 60.3, 58.3)
        if sleeve:
            arm = ease(d, -3.25, 0.25) * ease(-x, 7.48, 10.14) * ease(z, 60.2, 57.9)
            arm = np.maximum(arm, ease(-y, 1.1, 3.55))
        t = np.maximum(t, hand)
        if sleeve:
            hand *= 0.42
        ws = {
            "Hand_R": arm * hand,
            "Forearm_R": arm * (t - hand),
            "UpperArm_R": arm * (1 - t),
            "Chest": 1 - arm,
        }
        weights(o, sel, ws)
        hi = rake(p - F, F - S, E - S) + E
        hi += np.outer(
            ((p - F) @ norm(F - S))
            * (np.linalg.norm(E - S) / np.linalg.norm(F - S) - 1),
            norm(E - S),
        )
        low = rake(p - F, P - F, W - E) + E
        low += np.outer(
            ((p - F) @ norm(P - F))
            * (np.linalg.norm(W - E) / np.linalg.norm(P - F) - 1),
            norm(W - E),
        )
        dest = hi + (low - hi) * t[:, None]
        outer = norm(norm(E - S) - norm(W - E))
        dest += np.outer(relief * gauss((r - 0.15) / 2.45), outer)
        if not sleeve:
            m = matrix(rig, "Hand_R")
            dest += (p @ m[:3, :3].T + m[:3, 3] - dest) * ease(-y, 4.68, 6.86)[:, None]
        dest = p + (dest - p) * arm[:, None]

        if sleeve:
            fin = ease(d, 0.32, 1.45) * ease(-y, 5.1, 4.2)
            inner = ease((p - F) @ norm(norm(F - S) - norm(P - F)), 0.4, -2.2)
            dest += np.outer(0.165 * inner * gauss((r + 0.05) / 0.73), outer)
            relax(o, sel, dest, 0.55 * fin)

            fair(o, dest, fin)
        else:
            fin = ease(d, 0.31, 1.6) * ease(-y, 6.6, 5.7) * arm
            under = (
                ease(d, -3.5, -1.7)
                * ease(d, -0.10, -0.5)
                * ease(y, 2.8, 4.5)
                * ease(z, 59.2, 57.5)
                * ease(-x, 7.6, 9.5)
            )
            relax(o, sel, dest, 0.74 * np.maximum(under, fin))
        M = sum(group[:, None, None] * matrix(rig, n) for n, group in ws.items())
        q[sel] = np.linalg.solve(M[:, :3, :3], (dest - M[:, :3, 3])[:, :, None])[
            :, :, 0
        ]
        o.data.vertices.foreach_set("co", (q * 0.001).astype(np.float32).ravel())
        o.data.update()
    bpy.context.view_layer.update()
    finish(rig)
