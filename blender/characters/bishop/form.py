"""Bishop study. Fit the closed hands and vestments in M3B world millimetres."""

import bmesh
import numpy as np
from pipeline.geometry.inspect_mesh import positions, values

MID = 0.716
STAFF = np.array([10.75, -11.8, 50.95])
SPINE = np.array([-7.9, -9.44, 48.35])
BOOK = np.array([19.949, -17.145, 56.78])
SHAFT = np.array([-9.983, -16.508, 0.078])


# Lean the top into the chest, turning the spine towards the right wrist.
def rotation(axis, angle):
    a = np.radians(angle)
    c, s = np.cos(a), np.sin(a)
    m = np.eye(3)
    i, j = (axis + 1) % 3, (axis + 2) % 3
    m[i, i] = m[j, j] = c
    m[i, j], m[j, i] = -s, s
    return m


COVER = rotation(2, -4) @ rotation(0, -6) @ rotation(1, 2)


def ramp(v, a, b):
    u = np.clip((v - a) / (b - a), 0, 1)
    return u * u * (3 - 2 * u)


def put(obj, p):
    if not np.isfinite(p).all():
        raise ValueError(obj.name)
    obj.data.vertices.foreach_set(
        "co", np.ascontiguousarray(p * 0.001, np.float32).ravel()
    )
    obj.data.update()


def graft_hand(obj):
    """Replace the upturned open palm with the sculpt's opposing grip.
    Join inside the forearm, well behind the wrist and thumb web."""
    bm = bmesh.new()
    bm.from_mesh(obj.data)

    def arm(v, side):
        x, y, z = v.co * 1000
        return side * (x - MID) > (6 if y < -10 else 9.3) and 39 < z < 54

    def cut(side, y):
        verts = {v for v in bm.verts if arm(v, side) and abs(v.co.y * 1000 - y) < 3}
        faces = {f for v in verts for f in v.link_faces}
        edges = {e for f in faces for e in f.edges}
        bmesh.ops.bisect_plane(
            bm,
            geom=list(verts | faces | edges),
            dist=1e-8,
            plane_co=(0, y * 0.001, 0),
            plane_no=(0, 1, 0),
        )

    cut(-1, -5.9)
    cut(1, -4.4)
    bmesh.ops.delete(
        bm,
        geom=[v for v in bm.verts if arm(v, 1) and v.co.y < -0.004401],
        context="VERTS",
    )
    faces = [
        f for f in bm.faces if all(arm(v, -1) and v.co.y <= -0.005899 for v in f.verts)
    ]
    copy = bmesh.ops.duplicate(bm, geom=faces)["geom"]
    for v in copy:
        if isinstance(v, bmesh.types.BMVert):
            v.co.x = 2 * MID * 0.001 - v.co.x
    bmesh.ops.reverse_faces(
        bm, faces=[f for f in copy if isinstance(f, bmesh.types.BMFace)]
    )
    edges = [e for e in bm.edges if e.is_boundary and all(arm(v, 1) for v in e.verts)]
    bmesh.ops.bridge_loops(bm, edges=edges)
    if any(e.is_boundary for e in bm.edges):
        raise ValueError("Open forearm seam")
    seam = [v for v in bm.verts if arm(v, 1) and -0.0066 < v.co.y < -0.0037]
    for _ in range(4):
        bmesh.ops.smooth_vert(
            bm,
            verts=seam,
            factor=0.38,
            use_axis_x=True,
            use_axis_y=True,
            use_axis_z=True,
        )
    bm.to_mesh(obj.data)
    bm.free()


def grip(x, y, z, left):
    """Map the carved grip to the two different support surfaces."""
    u, v = x + 9.983, y + 16.508
    if left:
        # Close palm against the thicker upper section. Roll fingertips in.
        palm = ramp(u, -0.25, -1.6) * ramp(v, -1.5, 0.2)
        u = u + 0.34 * palm
        v = (
            v
            + 0.138 * ramp(v, 0, -1.1)
            - 0.14 * ramp(v, 0, 1.2)
            - 0.10 * ramp(z, 47, 49) * ramp(v, 0, -1)
        )
        curl = ramp(u, 0.15, 1.9) * ramp(v, 1.4, -0.45)
        theta = (0.48 + 0.16 * ramp(z, 46, 49)) * curl
        a = u * np.cos(theta) - v * np.sin(theta)
        b = v * np.cos(theta) + u * np.sin(theta)
        return np.column_stack((-a, b, (z - 46.75) * 0.927)) + STAFF
    # Unroll the four pads onto the front board, with thumb behind.
    q = u + 1.53
    front = ramp(v, 0.7, 0.16)
    pad = ramp(q, -0.45, 1.05)
    radius = np.hypot(u, v)
    angle = np.arctan2(np.maximum(u, 0), -v)
    tip = ramp(u, -0.3, 0.55) * front
    q = q + 0.24 * pad + tip * (1.62 * angle - u)
    v = (
        v
        - 0.89 * front * ramp(q, -0.5, 1.04)
        + 0.235 * tip
        + tip * (-radius - v)
        + 1.06 * ramp(v, 0.22, 0.76) * pad
    )
    v += 0.078 * front * pad * np.exp(-(((z - 45.82) / 0.82) ** 2))
    q -= 0.068 * ramp(abs(v), 2, 1) * ramp(q, 1.4, 0)
    z = z - 0.09 * front * pad * (z - 46.8) + 0.09 * tip
    return np.column_stack((q, v, z - 46.75)) @ COVER.T + SPINE


def pose(p, left, sleeve):
    x, y, z = p.T
    sign = 1 if left else -1
    a = sign * (x - MID)
    # Work in the original right palm coordinates on both sides.
    target = grip(MID - a, y, z, left)
    elbow = ramp(z, 39, 44) * ramp(z, 60, 49) * ramp(a, 8, 12)
    folded = p.copy()
    folded[:, 0] -= sign * 1.08 * elbow
    folded[:, 2] -= 0.46 * elbow
    # Swing the forearm from the elbow. Cross sections turn with the cuff.
    t = np.clip((2.8 - y) / 15, 0, 1)
    active = (
        ramp(a, 8.8, 10.5) * ramp(z, 38, 42) * ramp(z, 56, 52) if not sleeve else 1.0
    )
    across = a - 13.55
    above = z - 46.3
    offset = np.column_stack(
        (
            np.full_like(x, -sign * (0.72 if left else 3.15)),
            (3.6 if left else 4.55)
            - across * (0.12 if left else 0.37)
            + above * (0.35 if left else 0.13),
            np.full_like(x, 4.05 if left else 1.46),
        )
    )
    folded += offset * (t * active)[:, None]
    if sleeve:
        folded[:, 1] += 0.18 * t * t
        return folded
    weight = ramp(-y, 6.2, 13.35) * ramp(a, 5, 7) * ramp(z, 38, 42) * ramp(z, 56, 52)
    return folded + (target - folded) * weight[:, None]


def relax(obj, p, mask, steps):
    """Fair the surface along the mesh, keeping opposite sheets separate."""
    a, b = values(obj.data.edges, "vertices", 2).T
    i, j = np.r_[a, b], np.r_[b, a]
    keep = mask[i] > 0
    i, j = i[keep], j[keep]
    count = np.maximum(1, np.bincount(i, minlength=len(p)))
    for _ in range(steps):
        for v in p.T:
            mean = np.bincount(i, weights=v[j], minlength=len(p)) / count
            v += mask * (mean - v)
    return p


def cope(p, obj):
    x, y, z = p.T
    a = abs(x - MID)
    side = np.sign(x - MID)
    # Take the fullness out below each shoulder, retain flare at the floor.
    scale = np.interp(
        z, [6, 25, 36, 44, 51, 55, 59], [0.686, 0.664, 0.69, 0.76, 0.81, 0.95, 1]
    )
    u = a * scale
    # Round in over the elbows, with more fullness at the hem.
    u -= 0.6 * ramp(z, 34, 44) * ramp(z, 56, 51) * ramp(a, 12, 21)
    u += 0.32 * ramp(z, 20, 12) * ramp(a, 10, 15) * ramp(a, 24, 18)
    back = ramp(y, 1, 16) * np.interp(
        z, [6, 30, 43, 52, 59], [2.01, 2.47, 2.2, 1.65, 0]
    )
    v = y - back
    v += ramp(-y, 0, 11) * ramp(z, 55, 43) * 3.9
    # Turn the raised band in towards the inner tunic.
    front = ramp(-y, 0, 3) * ramp(z, 49, 51.2) * ramp(z, 63, 60)
    edge = np.interp(
        z,
        [52, 54, 57, 58, 59, 60, 61, 62],
        [2.8, 2.65, 2.8, 2.45, 2.95, 3.55, 4.6, 5.6],
    )
    edge = np.where(
        x < MID,
        edge,
        np.interp(
            z,
            [52, 54, 57, 58, 59, 60, 61, 62],
            [5.2, 4.65, 4.25, 3.35, 3.5, 4.35, 5.34, 6],
        ),
    )
    u -= front * ramp(a, 13, 5) * (edge * scale + 0.16)
    base = np.interp(
        z, [51, 54, 56, 58, 60, 62, 64], [-6.15, -5.73, -5.13, -4.37, -3.81, -3.3, -3.0]
    )
    contact = base + 0.026 * u * u - 0.72
    blend = front * ramp(a, 15, 8)
    v -= 1.2 * ramp(-y, 1, 4) * ramp(a, 7, 10) * ramp(a, 20, 13) * ramp(z, 56, 52)
    v += blend * (contact + 0.32 * (y - base) - v)
    z = z + 1.72 * ramp(-y, 0, 3) * ramp(a, 4, 11) * ramp(a, 21, 15) * ramp(
        z, 57, 51
    ) * ramp(z, 44, 49) * ramp(x, 0, 10)
    v += ramp(-y, 1, 3) * ramp(u, 9, 5) * ramp(z, 57, 52) * ramp(z, 49, 51) * 0.61
    # Flatten the turned-up points of the orphrey and lap one edge over the other.
    patch = ramp(-y, 1, 3) * ramp(z, 53, 56) * ramp(z, 63, 60) * ramp(u, 8, 2)
    v += patch * (base - 0.69 + 0.032 * u * u - v) * 0.65
    v += front * side * 0.18 * ramp(u, 2, 0)
    # Carry the overlap across the notch just below the V of the collar.
    u -= patch * (
        0.21 + 0.21 * np.exp(-(((z - 57.6) / 0.66) ** 2)) + 0.39 * ramp(z, 58.8, 60.1)
    )
    # Preserve the double return at centre without the lifted collar points.
    v += 0.03 * patch * side + 0.09 * patch
    z = z - 0.39 * ramp(u, 7, 2) * ramp(z, 57, 53) * front * side
    q = np.column_stack((MID + side * u, v, z))
    band = ramp(-y, 1, 5) * ramp(z, 48, 51) * ramp(z, 57, 54)
    q = relax(obj, q, np.maximum(patch * 0.42, band * 0.32), 14)
    # The short tunic sleeves form two ridges below the diagonal trim.
    # Follow these ridges and keep the outside return above the inside one.
    x, y, z = q.T
    a = abs(x - MID)
    trim = ramp(-y, 0, 2.2) * ramp(a, 5, 7.5) * ramp(a, 12.5, 10)
    y -= trim * ramp(z, 54, 56) * ramp(z, 63, 61) * 0.40
    lap = ramp(-y, 2, 4) * ramp(a, 2.4, 0.7) * ramp(z, 53, 55) * ramp(z, 61, 59)
    y -= lap * np.where(side < 0, 0.19, -0.055)
    return drape_front(shorten_front(q, obj), obj)


def shorten_front(p, obj):
    x, y, z = p.T
    a = abs(x - MID)
    side = np.sign(x - MID)
    # Bring the leading folds round the sides without disturbing the back.
    edge = ramp(y, 12, -7)
    elbow = ramp(z, 25, 43) * ramp(z, 60, 46)
    u = a + edge * (
        ramp(z, 43, 9) * ramp(a, 22, 8) * 4.4
        + elbow * ramp(a, 9, 15) * ramp(a, 22, 14) * 0.9
    )
    u += 0.41 * elbow * ramp(a, 9, 14) * ramp(y, 12, 5)
    u -= 2.0 * ramp(z, 45, 54) * ramp(z, 62, 56) * ramp(a, 10, 19) * edge
    # Raise the front border, following the higher crozier elbow.
    raise_by = (4.23 + (0.86 + 0.85 * ramp(x, 0, 10)) * ramp(u, 3, 12)) * ramp(
        z, 32, 49
    )
    lift = raise_by * ramp(z, 63, 51.5) * ramp(y, 7, -5) * (1 - 0.46 * ramp(u, 13, 20))
    height = z + lift
    # Wrap the facing back, preserving a margin around the elbows.
    low = ramp(height, 58, 48)
    lower = edge * 5.7 + 1.74 * elbow * ramp(a, 9, 14) * ramp(y, -7, 0) * ramp(y, 14, 2)
    chest = (0.95 + 0.16 * ramp(u, 4, 9)) * ramp(y, 0, -6)
    outer = 0.51 * np.maximum(-y - 1.9, 0) + 2.6 * ramp(u, 10, 17) * ramp(y, 8, -4)
    upper = chest + (outer - chest) * ramp(u, 6, 12)
    v = y + low * lower + (1 - low) * upper * ramp(height, 62, 58.6)
    # Leave space for the higher cuff to swing out beneath the facing.
    v += (
        (0.64 * ramp(u, 6, 10) + 0.86 * ramp(u, 10, 15))
        * ramp(height, 46, 53)
        * ramp(height, 60.5, 57.7)
        * ramp(v, 2, -4.5)
    )
    q = np.column_stack((MID + side * u, v, height))
    return relax(
        obj,
        q,
        0.48 * ramp(a, 2, 9) * ramp(z, 40, 51) * ramp(z, 60, 56) * ramp(y, 6, -2),
        6,
    )


def drape_front(p, obj):
    """Drop the border from the chest over each upper arm, freeing the skirt."""
    x, y, z = p.T
    a = abs(x - MID)
    side = np.sign(x - MID)
    left = ramp(x, 0, 6)
    front = ramp(y, 4, -3)
    h = z + (0.79 - 0.48 * ramp(a, 8, 15)) * ramp(z, 49, 55) * ramp(z, 61.7, 58) * front

    # Smooth profiles at 2 mm intervals from the clasp towards each elbow.
    def curve(values):
        return (
            sum(
                np.interp(a + da, np.arange(0, 21, 2), values)
                for da in np.linspace(-1, 1, 9)
            )
            / 9
        )

    # The raised crozier arm starts with a higher, upturned facing.
    fall = curve([0, 0, 0.13, 1.02, 2.4, 3.39, 3.79, 3.74, 3.68, 3.05, 2])
    fall += left * curve([0, 0.24, 0.67, 1.12, 1.47, 1.64, 1.46, 1.04, 0.44, 0, 0])
    weight = ramp(y, 8, -1.4) * ramp(z, 34, 55) * ramp(z, 63.7, 57.4)
    h -= fall * weight

    # Seat the trim against the upper arms while clearing the shoulder ridges.
    seat = curve([0, 0, 0.19, 0.54, 1.67, 2.45, 2.07, 1.68, 1.21, 0.58, 0.1])
    support = curve([0, 0, 0.05, 0.51, 0.65, 1.12, 1.44, 1.18, 0.51, 0, 0])
    v = y + seat * weight * ramp(h, 57.4, 53.45)
    v -= support * ramp(h, 53.2, 57.1) * ramp(h, 64, 59) * ramp(y, 8, -0.6)

    # Keep the elbow span. Leave the straight front folds alone below 25 mm.
    u = a - (0.929 + 0.077 * left) * ramp(a, 15.48, 19.38) * ramp(y, 12, 1) * ramp(
        z, 25, 43
    ) * ramp(z, 60, 51)
    u -= 0.62 * ramp(a, 13.9, 16.8) * ramp(y, 8, -1) * ramp(z, 50, 54) * ramp(z, 59, 56)

    # Round the elbow turn and tuck the underside above each moving cuff.
    u += (
        (0.58 - 0.28 * left)
        * ramp(a, 11.5, 14.7)
        * ramp(a, 18.3, 15)
        * ramp(h, 47, 50)
        * ramp(h, 56, 52)
        * ramp(y, 7, -2)
    )
    v += (
        (0.75 + 0.22 * left)
        * ramp(a, 4.2, 7.8)
        * ramp(a, 14, 11)
        * ramp(h, 52, 55)
        * ramp(h, 57.04, 55.77)
        * ramp(y, 0, -3)
    )

    # Preserve the flare at the rear hem only.
    theta = np.arctan2(y - 1.94, a)
    train = 0.66 * ramp(np.degrees(theta), 9, 21) * ramp(z, 15, 8)
    u += train * np.cos(theta)
    v += train * np.sin(theta)
    return relax(
        obj,
        np.column_stack((MID + side * u, v, h)),
        0.53 * ramp(a, 4, 10) * ramp(z, 42, 53) * ramp(z, 64, 59) * ramp(y, 10, -1),
        6,
    )


def sculpt(objects):
    graft_hand(objects["bishop_body.figure"])
    for name, o in objects.items():
        p = positions(o).astype(float) * 1000
        if name == "bishop_book":
            p = (p - BOOK) * [-1, 1, 1]
            p[:, 2] += 1.8
            p = p @ COVER.T + SPINE
            o.data.flip_normals()
        elif name == "bishop_crozier":
            p = (p - SHAFT) * [-1, 1, 1] + [STAFF[0], STAFF[1], 0]
            p[:, 2] -= p[:, 2].min()
            o.data.flip_normals()
        elif name == "bishop_cope":
            p = cope(p, o)
        elif name.endswith("figure"):
            p = np.where(p[:, 0:1] > MID, pose(p, True, False), pose(p, False, False))
            x, y, z = p.T
            wrist = (
                ramp(abs(x - MID), 8, 10)
                * ramp(z, 40, 44)
                * ramp(z, 54, 50)
                * ramp(y, -10, -6)
                * ramp(y, 4, 0)
            )
            p = relax(o, p, wrist * 0.38, 5)
            knuckles = (
                ramp(-y, 10, 12)
                * ramp(abs(x - MID), 6, 8)
                * ramp(z, 42, 44)
                * ramp(z, 55, 53)
            )
            p = relax(o, p, knuckles * 0.28, 2)
        elif "sleeve" in name:
            p = pose(p, name.endswith("L"), True)
        put(o, p)
    allp = np.vstack([positions(o) for o in objects.values()]) * 1000
    center = (allp.min(0) + allp.max(0)) / 2
    center[2] = allp[:, 2].min()
    for o in objects.values():
        put(o, positions(o) * 1000 - center)
    return center
