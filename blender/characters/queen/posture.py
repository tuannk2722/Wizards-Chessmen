"""3B on the locked 3A rig. Dimensions in mm, forward along -Y."""

from math import pi, radians, sin, sqrt

import numpy as np
from characters.queen.binding import SIDES
from characters.queen.standing import CLOTH, profile
from characters.queen.standing import ease as fade
from mathutils import Matrix, Quaternion, Vector
from pipeline.animation.planar import planted_leg
from pipeline.geometry.inspect_mesh import positions

SECTIONS = [
    (0, "Tựa tay"),
    (10, "Chuyển trọng tâm"),
    (29, "Rời ngai"),
    (48, "Bước ra"),
    (82, "Đứng thẳng"),
    (102, "Lùi về"),
    (142, "Hạ người"),
    (165, "Tựa tay trở lại"),
]
LAST = 196
STRIDE = 9.6
ANKLE_Y = -13.4
HIP_Y = 6.0
DROP = 18.4


def ease(x, start, end):
    u = min(1, max(0, (x - start) / (end - start)))
    return u * u * (3 - 2 * u)


def timing(frame):
    time = frame if frame <= 92 else (LAST - frame) * 92 / (LAST - 92)
    steps = (ease(time, 48, 61), ease(time, 65, 78))
    heights = tuple(2.25 * sin(pi * u) for u in steps)
    steps = tuple(STRIDE * u for u in steps)
    rise = ease(time, 29, 66)
    advance = ease(time, 24, 56)
    bow = 24 * ease(time, 14, 34) * (1 - ease(time, 38, 76))
    if frame > 92:
        bow *= 0.89
    lean = -1.8 * (ease(time, 41, 49) - 2 * ease(time, 56, 66) + ease(time, 72, 81))
    return time, rise, advance, bow, lean, steps, heights


def seat_drape(xyz):
    """Bend the same cross sections around the knee and over the seat lip.
    The return folds and inside lining follow the outer dress in material space.
    """
    x, y, z = xyz.T
    (depth,) = profile(
        z,
        [
            (0, 16.05),
            (8, 15.55),
            (20, 13.95),
            (32, 11.92),
            (43, 9.62),
            (49, 8.08),
            (54, 6.85),
            (60, 6.7),
        ],
    )
    front = fade(-y, -8.7, 8.7)
    # Front and back displacement at each height, including the tucked train.
    fy, fz, by, bz, width = profile(
        z,
        [
            (0, -27, 0.22, -3.35, 0.22, 0.845),
            (12, -24, 11.8, -3.35, 11.8, 0.85),
            (20, -22.6, 20, -3.25, 19.1, 0.86),
            (23, -21.8, 23, -2.85, 20.35, 0.875),
            (24, -21.5, 24, -2.35, 20.53, 0.88),
            (25, -21.2, 25, -1.72, 20.60, 0.882),
            (29, -20.2, 28, 1.6, 20.74, 0.89),
            (34, -17.9, 30.9, 6.6, 20.94, 0.91),
            (39, -13.7, 32.05, 11.5, 21.6, 0.94),
            (44, -8.4, 33.11, 14.85, 23.2, 0.985),
            (49, -3.6, 34.04, 14.4, 30.6, 1.015),
            (54, -0.85, 35.6, 12.85, 35.6, 1),
            (58, -0.7, 39.6, 12.7, 39.6, 1),
        ],
    )
    u = fade(z, 56, 54)
    # Offset in pelvis coordinates. Preserve the wall thickness and surface relief.
    travel = front * (fy + depth - HIP_Y) + (1 - front) * (by - depth - HIP_Y)
    height = bz + (fz - bz) * front
    return np.column_stack((x * (width - 1), u * travel, u * (height + DROP - z)))


def shape(scene, parts, name, field):
    pelvis = scene.objects["ARM_Queen"].pose.bones["CTRL_Pelvis"]
    pelvis[name] = 0.0
    pelvis.id_properties_ui(name).update(min=0.0, max=1.0)
    for part in parts:
        obj = scene.objects[part]
        xyz = positions(obj) * 1000.0
        if obj.data.shape_keys is None:
            obj.shape_key_add(name="Basis")
        key = obj.shape_key_add(name=name, from_mix=False)
        key.data.foreach_set(
            "co",
            np.ascontiguousarray((xyz + field(xyz)) * 0.001, dtype=np.float32).ravel(),
        )
        driver = key.driver_add("value").driver
        v = driver.variables.new()
        v.name = "pressure"
        v.targets[0].id = pelvis.id_data
        v.targets[0].data_path = pelvis.path_from_id() + f'["{name}"]'
        driver.expression = "pressure"


def stride_drape(xyz):
    x, y, z = xyz.T
    d = fade(z, 49, 30)
    return np.column_stack((-x * 0.06 * d, -d * (1.5 + 6.2 * fade(y, -4, 11)), d * 0))


def flex(xyz):
    x, y, z = xyz.T
    knee = fade(z, 18, 25) * fade(z, 34, 27)
    hip = fade(z, 37, 44) * fade(z, 54, 46)
    offset = hip * np.maximum(-y, 0) * 0.61 - knee * np.maximum(y + 1, 0) * 0.61
    offset *= fade(abs(x), 11, 9)

    return np.column_stack((x * 0, offset, z * 0))


def setup(scene):
    from characters.queen.support import corrective, evaluated, update
    from pipeline.geometry.inspect_mesh import values

    rig = scene.objects["ARM_Queen"]
    arms = {side: arm(sign) for side, sign in SIDES.items()}
    # Build pressure targets in contact space, then invert the skin transform.
    pose(scene, 0, arms)
    scene.frame_set(0)
    update(rig)
    pelvis = rig.pose.bones["CTRL_Pelvis"]
    for side in SIDES:
        obj = scene.objects["Sleeve_" + side]
        target = evaluated(obj)
        _x, _y, z = target.T
        plane = 29.87 if side == "L" else 33.12
        bottom = 28.84 if side == "L" else 30.40
        z += (plane - bottom - 0.12) * fade(z, plane + 1.5, bottom)
        corrective(obj, rig, "Pressure" + side, target, pelvis)
    body = scene.objects["Body"]
    basis = values(body.data.vertices, "co", 3, np.float32)
    xyz = basis * 1000
    z = xyz[:, 2]

    # Relax the inner crease across the original hip and knee edge loops.
    def sample(delta):
        body.data.vertices.foreach_set(
            "co", np.ascontiguousarray((xyz + delta) * 0.001, dtype=np.float32).ravel()
        )
        body.data.update()
        update(rig)
        return evaluated(body).astype(float)

    target = sample(flex(xyz))
    body.data.vertices.foreach_set("co", basis.ravel())
    body.data.update()
    update(rig)
    mask = (
        fade(z, 17, 23) * fade(z, 34, 28) + fade(z, 35, 41) * fade(z, 53, 47)
    ) * fade(abs(xyz[:, 0]), 10.9, 9.2)
    edges = values(body.data.edges, "vertices", 2)
    row, col = np.concatenate((edges, edges[:, ::-1])).T
    degree = np.maximum(np.bincount(row, minlength=len(z)), 1)
    for i in range(10):
        mean = np.array(
            [
                np.bincount(row, weights=c[col], minlength=len(z)) / degree
                for c in target.T
            ]
        ).T
        target += (mean - target) * mask[:, None] * 0.52
    # Keep the side of the hip cylindrical, even where the thigh meets the pelvis.
    mid = Matrix.Rotation(radians(-41), 3, "X")
    arc = (xyz - [0, 0, 46]) @ np.asarray(mid).T + [0, HIP_Y, 46 - DROP]
    blend = (
        fade(abs(xyz[:, 0]), 11, 9.3)
        * fade(abs(xyz[:, 0]), 6.2, 8.3)
        * fade(abs(z - 46), 7, 2.6)
        * fade(abs(xyz[:, 1]), 4.4, 1.2)
    )
    target += (arc - target) * blend[:, None]
    corrective(body, rig, "Flex", target, pelvis)
    rig.animation_data.action = None
    shape(scene, CLOTH, "SeatFold", seat_drape)
    shape(scene, CLOTH, "Gather", stride_drape)


def arm(sign):
    # Solve the supported arm against the rail on the left, the lap on the right.
    shoulder = Vector((sign * 10.25, HIP_Y, 65.8 - DROP))
    wrist = Vector((17.1, -3.35, 32.48) if sign > 0 else (-11.3, -5.6, 34.84))
    upper = Vector((sign * 4.85, 0.14, -8.8))
    lower = Vector((sign * 4.4, -3.49, -11.1))
    target = wrist - shoulder
    axis = target.normalized()
    along = (target.length_squared + upper.length_squared - lower.length_squared) / (
        2 * target.length
    )
    pole = Vector((sign * 0.75, 0.4, -1))
    bend = axis * along + (pole - axis * pole.dot(axis)).normalized() * sqrt(
        upper.length_squared - along**2
    )
    a = upper.rotation_difference(bend)
    b = lower.rotation_difference(target - bend)
    # Aim the middle finger forward, with the thumb facing the midline.
    aim = Vector((0.08, -1, -0.48) if sign > 0 else (0.55, -1, 0.013)).normalized()
    src = Vector((sign * 1.7, -1.79, -5.0)).normalized()

    def basis(direction, across):
        normal = across.cross(direction).normalized()
        return Matrix([direction.cross(normal), direction, normal]).transposed()

    palm = (
        basis(aim, Vector((sign, 0, 0)))
        @ basis(src, Vector((sign * 0.235, 1, 0))).inverted()
    )
    return a, a.inverted() @ b, b.inverted() @ palm.to_quaternion()


def pose(scene, frame, arms):
    rig = scene.objects["ARM_Queen"]
    time, rise, advance, bow, lean, steps, heights = timing(frame)
    spread = abs(steps[0] - steps[1]) / STRIDE
    y = HIP_Y + (ANKLE_Y - HIP_Y) * advance - sum(steps) * 0.5
    dz = -DROP * (1 - rise) - 0.92 * spread

    def key(name, values, channel="rotation_euler"):
        ctrl = rig.pose.bones["CTRL_" + name]
        setattr(ctrl, channel, values)
        ctrl.keyframe_insert(data_path=channel, frame=frame)

    def move(name, x, y, z):
        key(name, (x * 0.001, y * 0.001, z * 0.001), "location")

    def rotate(name, x=0, y=0, z=0):
        key(name, tuple(map(radians, (x, y, z))))

    move("Pelvis", 0, y, dz)
    move(
        "SkirtHem",
        0,
        y + (HIP_Y - ANKLE_Y) * (advance - rise),
        dz + 0.92 * spread + 0.14 * sin(pi * rise),
    )
    move("SkirtKnee", 0, -3.5 * spread - 1.6 * sin(pi * rise), 0)
    pelvis = rig.pose.bones["CTRL_Pelvis"]
    for name, val in (
        ("PressureL", 1 - ease(time, 17, 32)),
        ("PressureR", 1 - ease(time, 13, 30)),
        ("Flex", 1 - ease(time, 38, 60)),
        ("SeatFold", 1 - rise),
        ("Gather", rise * (1 - ease(time, 48, 74))),
    ):
        pelvis[name] = float(val)
        pelvis.keyframe_insert(data_path=f'["{name}"]', frame=frame)
    lower = 0.18 + 0.37 * rise
    rotate("Spine", bow * lower, lean)
    rotate("Chest", bow * (1 - lower), lean)
    rotate("Head", -bow * 0.36 + 2 * sin(pi * rise), -lean)
    for (side, sign), step, lift in zip(SIDES.items(), steps, heights):
        suffix = "_" + side
        angles = planted_leg(
            complex(-1, -20),
            complex(1, -21),
            complex(ANKLE_Y - step - y, -41 - dz + lift),
        )
        for part, pitch in zip(("Thigh", "Shin", "Foot"), angles):
            key(part + suffix, (pitch, 0, 0))
        release = ease(time, 14 if sign > 0 else 9, 43)
        relax = ease(time, 42, 82)
        interim = [(-18, -sign * 10, 0), (-32, 0, -sign * 7), (7, 0, 0)]
        from mathutils import Euler

        for part, seat, mid in zip(
            ("UpperArm", "Forearm", "Hand"), arms[side], interim
        ):
            q = seat.slerp(Euler(tuple(map(radians, mid))).to_quaternion(), release)
            q = q.slerp(Quaternion(), relax)
            key(part + suffix, q.to_euler())
        # Unload the right hand before the torso moves over the knees.
        free = ease(time, 10, 21) * (1 - ease(time, 22, 38))
        rotate("Shoulder" + suffix, -bow - (5 * free if sign < 0 else 0), 0, 0)
        if sign < 0:
            rotate("Thumb_01_R", 0, 13 * (1 - release), 0)
