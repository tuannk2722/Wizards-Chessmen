"""Seated King with a rigid sheathed sword. Blender Z-up, mm in rig space."""

from math import radians, sqrt

from mathutils import Matrix, Quaternion, Vector
from pipeline.animation.stride import yaw

from . import motion

LEFT_MM = 19.85

# Contact centres in the unposed hands, roll about the blade, XYZ for each joint.
GRIP = {
    "R": (
        (-26.7, 0.58, 52.944),
        13,
        (
            (12.409, -37.6, 14.651, 2.726, -16.44, 1.985, -2.56, 45, 4.04),
            (3.587, -17.5, 0.408, 0.878, -32.4, -1.45, -0.232, -21.819, -0.606),
            (-0.042, -21.795, 1.15, 0.028, -38.297, 0.431, -0.021, -21.854, -0.063),
            (-3.353, -23.071, 3.55, -1.956, -29.001, 4.657, -0.023, -16.932, 2.523),
            (-3.048, -8.9, -0.282, -0.131, -25.6, -0.208, -0.119, -20.4, -0.153),
        ),
    ),
    "L": (
        (25.84, -0.9, 52.74),
        12,
        (
            (-38.45, 11, 1.613, -0.003, 5.8, -0.186, 0, -19.0, -0.03),
            (3.141, -18.7, 0.057, 0.7, -31.899, -1.363, -0.267, -21.507, -0.372),
            (-0.308, -22.3, 0.954, -0.038, -37.007, 0.464, -0.038, -19.766, 0.005),
            (-3.369, -22.87, 3.53, -1.966, -28.503, 4.649, -0.035, -16.528, 2.482),
            (-3.001, -10.45, 0.001, -0.001, -20.9, 0.008, 0, -14.838, 0.005),
        ),
    ),
}


def arm(p, rig, side, point, frame):
    sign = motion.SIDES[side]
    center, roll, angles = GRIP[side]
    hand = (
        frame
        @ Quaternion((1, 0, 0), radians(roll))
        @ Matrix(((0, -1, 0), (0, 0, 1), (-1, 0, 0))).to_quaternion()
    )
    names = ["UpperArm_" + side, "Forearm_" + side, "Hand_" + side]
    shoulder, elbow, wrist = [rig.data.bones[n].head_local * 1000 for n in names]
    upper = elbow - shoulder
    lower = wrist - elbow
    shoulder += Vector((0, motion.ANKLE - 3.45 + motion.REACH, -motion.DROP))
    # Solve the elbow in a plane just outside the ribs. Distribute roll
    # between wrist and forearm while leaving the grip frame fixed.
    ray = point - hand @ (Vector(center) - wrist) - shoulder
    axis = ray.normalized()
    pole = Vector((sign * 0.4, 0.4, -1))
    along = (ray.length_squared + upper.length_squared - lower.length_squared) / (
        2 * ray.length
    )
    bent = axis * along + (pole - axis * pole.dot(axis)).normalized() * sqrt(
        upper.length_squared - along**2
    )
    a = upper.rotation_difference(bent)
    dest = ray - bent
    neutral = (a @ lower).rotation_difference(dest) @ a
    aligned = (hand @ lower).rotation_difference(dest) @ hand
    b = neutral.slerp(aligned, 0.6)
    for name, q in zip(names, (a, a.inverted() @ b, b.inverted() @ hand), strict=True):
        p.channels[name, "rotation_euler"] = q.to_euler()
    for digit, row in zip(motion.DIGITS, angles, strict=True):
        for i in range(3):
            x, y, z = row[3 * i : 3 * i + 3]
            p.angle(f"{digit}_{i + 1:02d}_{side}", x, -sign * y, -sign * z)


def seated(rig, scale, origin):
    p = motion.posture(rig, 0, m2=True)
    feet = {}
    for side, sign in motion.SIDES.items():
        angle = radians(5 * sign)
        feet[side] = (Vector((sign * 6.25, -26, 6.38)), yaw(angle), angle, 0)
    p.lower(rig, Vector((0, -29.45, 0)), 0, (0, motion.REACH, -motion.DROP), 0, feet)
    frame = yaw(radians(-10.5)) @ Quaternion((0, 1, 0), radians(5.1))
    hilt = Vector((-14.4, -24.4, 41.49))
    orient = frame @ Quaternion((0, 1, 0), radians(90))
    rim = hilt + orient @ origin
    arm(p, rig, "R", hilt, frame)
    arm(p, rig, "L", rim + orient @ Vector((0, 0, LEFT_MM / scale)), frame)
    # Forearm extended under the scabbard, sleeve head carried forward.
    p.mantle["Cap_L"] = 1
    motion.apply(rig, p, p.channels)
    return hilt, rim, orient


def bearing(robe, xyz, loads, rim, orient):
    """Form a continuous pressure trough and displaced cloth alongside the rigid load."""
    import numpy as np
    from pipeline.geometry.inspect_mesh import positions, triangle_indices

    from .forms import ramp

    along = np.array(orient @ Vector((0, 0, 1)))
    across = np.array(orient @ Vector((0, 1, 0)))
    s = (xyz - np.array(rim)) @ along
    d = (xyz - np.array(rim)) @ across
    z = xyz[:, 2]

    # Folded fabric drapes over the separated thighs, falling between the knees.
    def bell(t):
        return np.exp(-t * t)

    thigh = bell((abs(xyz[:, 0]) - 5.2) / 3.8)
    width = ramp(abs(xyz[:, 0]), 12, 8) * ramp(z, 33, 36)
    support = width * bell(d / 8) * (0.58 * thigh - 0.25 * bell(xyz[:, 0] / 2.3))
    # Rounded lower shell, ferrule and guard in the sword's own coordinates.
    height = rim.z + along[2] * s
    underside = (
        height - (3.10 - 0.015 * np.maximum(s - 2, 0)) - 2.27 * bell((s + 1.40) / 1.42)
    )
    press = np.maximum(
        z + support - underside + 0.105 + 0.08 * ramp(s, 7, 12), 0
    ) * ramp(s, -4, -2)
    spread = bell(d / 2.05)
    ridges = bell((abs(d) - 3.15 - 0.26 * np.sin(s * 0.78)) / 1.12)
    delta = (
        width * (-press * spread + (0.19 + 0.39 * thigh) * ridges * ramp(s, -6, -2))
        + support
    )
    # Keep the lining below the outer fold as their curvatures diverge.
    lining = ramp(np.array([v.normal.y for v in robe.data.vertices]), 0, 0.6)
    delta -= 0.38 * lining * width * bell(d / 6)
    # Resolve residual clearance on the actual tessellation. Correct broad
    # regions of the fold, keeping both sides of the fabric together.
    from mathutils.bvhtree import BVHTree

    faces = triangle_indices(robe.data)
    for _ in range(3):
        cloth = xyz.copy()
        cloth[:, 2] += delta
        surface = BVHTree.FromPolygons(cloth, faces, all_triangles=True)
        change = np.zeros(len(delta))
        for load in loads:
            gap, where = min(
                (float(pt[2] - q.z), float(pt[0]))
                for pt in load
                if (q := surface.ray_cast((pt[0], pt[1], 45), (0, 0, -1))[0])
                is not None
            )
            change += (gap + 0.055) * bell((xyz[:, 0] - where) / 2.55) * bell(d / 3.1)
        delta += width * change
    key = robe.shape_key_add(name="Pressure", from_mix=False)
    bind = positions(robe) * 1000
    bind[:, 2] += delta
    key.data.foreach_set(
        "co", np.ascontiguousarray(bind * 0.001, dtype=np.float32).ravel()
    )
    key.value = 1
