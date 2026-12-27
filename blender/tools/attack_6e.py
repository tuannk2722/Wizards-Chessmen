"""6E blocking. Front, millimetres, Z up, clockwise negative, 30 Hz."""

import itertools
import json
import re
import sys
from math import ceil, degrees, radians, sqrt
from pathlib import Path
from typing import NamedTuple

import bpy
import numpy as np
from mathutils import Euler, Quaternion, Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import library_6c as lib
from characters.queen import gait, grip
from pipeline.animation.stride import ease, yaw
from pipeline.geometry.inspect_mesh import positions, triangle_indices

BASE = lib.ROOT / "artifacts/6e"
END = 114
POSES = {
    19: "Slide",
    32: "Stand",
    42: "Turn",
    54: "Grip",
    72: "Windup",
    89: "Coil",
    95: "Impact",
    114: "Hold",
}
ROOT = Vector((0, -23, 0))
RAIL = Vector((0, 18.7, 47))
REVERSE = yaw(radians(180))


def ramp(f, a, b):
    return ease((f - a) / (b - a))


def curve(f, *keys):
    """Monotone cubic through the breakdowns, stop at reversals."""
    if f > END:
        # M2 recovery uses the original F54 grip as the landing pose.
        return curve(END, *keys) + ramp(f, 119, 154) * (
            curve(54, *keys) - curve(END, *keys)
        )
    for i, ((a, x), (b, y)) in enumerate(itertools.pairwise(keys)):
        if f <= b:

            def slope(j):
                if j == 0 or j == len(keys) - 1:
                    return 0
                t, v = keys[j]
                left = (v - keys[j - 1][1]) / (t - keys[j - 1][0])
                right = (keys[j + 1][1] - v) / (keys[j + 1][0] - t)
                return 2 * left * right / (left + right) if left * right > 0 else 0

            u = max(0, (f - a) / (b - a))
            return (
                x
                + ease(u) * (y - x)
                + (b - a) * u * (1 - u) * ((1 - u) * slope(i) - u * slope(i + 1))
            )
    return keys[-1][1]


def foot_angle(f, sign):
    # Each placement has a stationary opposite foot. No vertical root motion.
    if f > END:
        start = 115 if sign < 0 else 124
        return -16 - 92 * (ramp(f, start, start + 9) + ramp(f, start + 18, start + 27))
    a = 33 if sign > 0 else 38
    b = 78 if sign < 0 else 84
    return 80 * (ramp(f, a, a + 5) + ramp(f, a + 10, a + 15)) - 88 * (
        ramp(f, b, b + 6) + ramp(f, b + 12, b + 18)
    )


def pelvis(f):
    if f > END:
        return curve(f - END, (0, -43), (16, -103), (33, -177), (40, -180))
    return curve(
        f,
        (32, 0),
        (38, 26),
        (44, 105),
        (50, 172),
        (54, 180),
        (72, 211),
        (81, 171),
        (86, 146),
        (89, 121),
        (95, 40),
        (99, -11),
        (105, -35),
        (114, -43),
    )


def heading(f):
    if f > END:
        return curve(f - END, (0, -83), (18, -135), (34, -180))
    # The spine initiates both turns. The weapon trails the unloading hips.
    return curve(
        f,
        (24, 0),
        (32, 10),
        (38, 63),
        (44, 138),
        (50, 180),
        (54, 180),
        (72, 251),
        (82, 202),
        (86, 175),
        (89, 163),
        (91, 119),
        (94, 37),
        (95, 10),
        (96, -3),
        (99, -47),
        (105, -79),
        (114, -83),
    )


def plant(bones, f):
    hips = pelvis(f)
    rise = ramp(f, 24, 28)
    origin = Vector((0, -11.3 - 11.7 * rise, 0))
    body = yaw(radians(hips))
    hinge = grip.turn(
        (1, 0, 0),
        curve(
            f,
            (24, 0),
            (32, 2),
            (45, 2),
            (51, 13.5),
            (54, 14),
            (72, 7),
            (89, 9),
            (95, 4),
            (114, 0),
        ),
    )
    grip.key(bones["CTRL_Root"], "location", origin * 0.001, f)
    grip.key(bones["CTRL_Root"], "rotation_euler", (0, 0, radians(hips)), f)
    grip.key(bones["CTRL_Pelvis"], "rotation_euler", hinge.to_euler(), f)
    drop = curve(
        f,
        (24, 8.8),
        (32, 3.3),
        (45, 2.45),
        (54, 2.53),
        (72, 4.4),
        (89, 5.9),
        (95, 4.3),
        (114, 2.9),
    )
    forward = curve(
        f,
        (24, 0.9),
        (32, 0),
        (45, -0.1),
        (48, 1.5),
        (51, 6.9),
        (54, 6.9),
        (72, 4),
        (89, 3.8),
        (95, 7.4),
        (114, 7.3),
    )
    if f > END:
        drop += curve(f - END, (0, 0), (7, 2.8), (28, 2.8), (40, 0))
    move = Vector((0, -forward, -drop))
    grip.key(bones["CTRL_Pelvis"], "location", move * 0.001, f)
    grip.key(
        bones["CTRL_SkirtKnee"],
        "location",
        Vector(
            (
                curve(
                    f,
                    (32, 0),
                    (43, 1.25),
                    (47, -1.2),
                    (54, -0.3),
                    (72, 1.5),
                    (80, 0),
                    (89, 2.8),
                    (95, 0),
                ),
                -curve(
                    f,
                    (24, 3.5),
                    (28, 8),
                    (33, 5),
                    (42, 4.65),
                    (46, 2.4),
                    (54, 3.45),
                    (70, 7),
                    (89, 8.6),
                    (95, 3),
                    (114, 1),
                ),
                0,
            )
        )
        * 0.001,
        f,
    )
    if f < 33:
        hem = bones["CTRL_SkirtHem"]
        grip.key(
            hem,
            "location",
            Vector((0, curve(f, (24, 7.2), (26, -5), (30, 0)), hem.location.z * 1000))
            * 0.001,
            f,
        )
    for side, sign in grip.SIDES.items():
        angle = foot_angle(f, sign)
        # Lift just the free shoe during the two broad turns.
        u = (angle / 80 if f <= 78 else (160 - angle) / 88) % 1
        if f > END:
            u = (-(angle + 16) / 92) % 1
        lift = 1.35 * 4 * u * (1 - u)
        ankle = yaw(radians(angle)) @ Vector(
            ((6 + 3.4 * rise) * sign, -2.1 * (1 - rise), 5 + lift)
        )
        facing = angle + sign * 9 * rise
        angles, _ = gait.leg(
            Vector((0.4 * sign, -1, -20)),
            Vector((0.25 * sign, 1, -21)),
            body @ (move + Vector((sign * 5.35, 0, 46))),
            ankle,
            radians(hips - sign * 10 * rise + curve(f, (37, 0), (45, -13), (50, 0))),
            body @ hinge,
            yaw(radians(facing)),
        )
        for part, angle in zip(("Thigh", "Shin", "Foot"), angles, strict=True):
            ctrl = bones["CTRL_" + part + "_" + side]
            grip.key(
                ctrl, "rotation_euler", angle.to_euler("XYZ", ctrl.rotation_euler), f
            )
    return body


def pose_body(bones, f):
    pitch = curve(
        f,
        (24, 20),
        (32, 6),
        (45, 6),
        (51, 39),
        (54, 40),
        (72, 17),
        (89, 24),
        (95, 15),
        (114, -4),
    )
    bank = curve(f, (32, 0), (41, -1.5), (54, 0), (72, -5), (89, 0), (95, -2), (114, 4))
    twist = heading(f) - pelvis(f)
    chin = curve(
        f,
        (24, -7),
        (32, -3),
        (45, -3),
        (54, -22),
        (72, -9),
        (89, -13),
        (95, -10),
        (114, -2),
    )
    look = curve(
        f,
        (24, 0),
        (32, 9),
        (40, 19),
        (50, 0),
        (72, -22),
        (89, -42),
        (95, -20),
        (114, 55),
    )
    for part, lean, roll, spin in (
        ("Spine", 0.58 * pitch, 0.6 * bank, 0.46 * twist),
        ("Chest", 0.42 * pitch, 0.4 * bank, 0.54 * twist),
        ("Neck", 0.55 * chin, -0.15 * bank, 0.5 * look),
        ("Head", 0.45 * chin, -0.24 * bank, 0.5 * look),
        ("SkirtKnee", 0, 0, curve(f, (41, 0), (49, -12), (54, -12), (72, 0))),
        ("SkirtHem", 0, 0, (foot_angle(f, 1) + foot_angle(f, -1)) * 0.5 - pelvis(f)),
    ):
        grip.key(
            bones["CTRL_" + part],
            "rotation_euler",
            tuple(map(radians, (lean, roll, spin))),
            f,
        )
    if f < 50:
        for side, sign in grip.SIDES.items():
            for part, x, y in (("UpperArm", -21, 7), ("Forearm", -37, 2)):
                ctrl = bones["CTRL_" + part + "_" + side]
                target = Vector((radians(x), radians(y * sign), 0))
                current = Vector(ctrl.rotation_euler)
                grip.key(
                    ctrl, "rotation_euler", current.lerp(target, ramp(f, 24, 33)), f
                )


class Grasp(NamedTuple):
    """Wrist in mm relative to RAIL, then XYZ degrees for palm and phalanges."""

    wrist: tuple
    orientation: tuple
    fingers: tuple


HOLD = Grasp(
    (17.27, 3.13, 2.38),
    (-49, 16, 7),
    (
        (-79, 22, -17, -27, 24, -51, -12, 10, -26),
        (12, 44, 0, 0, 48, 0, 0, 23, 0),
        (4, 42, 0, 0, 40, 0, 0, 17, 0),
        (-8, 41, 0, 0, 28, 0, 0, 13, 0),
        (-18, 28, 10, 0, 19, 0, 0, 8, 0),
    ),
)


def reach_posts(sc, rig, f, body, start_fk):
    bones = rig.pose.bones
    angle = curve(
        f, (54, 0), (61, 17), (72, 46), (89, 51), (95, 76), (101, 88), (114, 90)
    )
    height = curve(
        f, (54, 47), (61, 53.2), (72, 56), (89, 53), (95, 59.7), (101, 68), (114, 71)
    )
    if f > END:
        height += curve(f - END, (0, 0), (24, 4), (40, 0))
    depth = curve(
        f,
        (54, 41.7),
        (59, 41.15),
        (72, 31),
        (89, 31),
        (95, 32),
        (102, 26.4),
        (114, 25.3),
    )
    q = yaw(radians(heading(f)))
    tilt = grip.turn((1, 0, 0), -angle)
    hand = HOLD

    def offset(sign):
        x, y, z = hand.wrist
        return Vector((sign * x, y, z))

    w = ramp(f, 40, 51)
    for side, sign in grip.SIDES.items():
        grip.key(
            bones["CTRL_Shoulder_" + side],
            "rotation_euler",
            (
                0,
                radians(curve(f, (40, 0), (53, -10), (76, 7)) * sign),
                radians(-14 * sign * w),
            ),
            f,
        )
    sc.frame_set(f)
    shoulders = {}
    for side, sign in grip.SIDES.items():
        shoulder = bones["UpperArm_" + side].head * 1000
        shoulders[side] = q.inverted() @ (shoulder - ROOT) - tilt @ offset(sign)
    lateral = ramp(f, 54, 61) * sum(v.x for v in shoulders.values()) * 0.5
    if f > END:
        lateral *= 1 - ramp(f, 141, 154)
    if f >= 54:
        for side, v in shoulders.items():
            reach = (
                sum(bones[n + "_" + side].bone.length for n in ("UpperArm", "Forearm"))
                * 1000
            )
            available = (reach - 0.19) ** 2 - (v.x - lateral) ** 2 - (v.z - height) ** 2
            depth = min(depth, -v.y + sqrt(available))
        if f == 54 and depth < 41.7:
            raise ValueError(("Cannot reach stationary throne", depth))
    rail = Vector((lateral, -depth, height))
    local = body.inverted() @ q
    rotation = local @ tilt
    for side, sign in grip.SIDES.items():
        suffix = "_" + side
        x, y, z = hand.orientation
        palm = (
            rotation
            @ Euler(tuple(map(radians, (x, y * sign, z * sign)))).to_quaternion()
        )
        goal = bones["CTRL_IK_Hand" + suffix]
        amount = ramp(f, 40, 51)
        approach = curve(f, (42, 0), (48, 1), (51, 0))
        pos = local @ rail + rotation @ offset(sign)
        start = local @ Vector((sign * 16, -17, 47))
        pos = (
            start.lerp(pos, ramp(f, 44, 51))
            + local @ Vector((3.5 * sign, 6, 2)) * approach
        )
        grip.key(goal, "location", pos * 0.001 - goal.bone.head_local, f)
        goal.rotation_mode = "QUATERNION"
        grip.key(goal, "rotation_quaternion", start_fk[side].slerp(palm, amount), f)
        goal["IK"] = float(ramp(f, 42, 49))
        goal.keyframe_insert(data_path='["IK"]', frame=f)
        pole = bones["CTRL_Pole_Forearm" + suffix]
        direction = pos + local @ Vector(
            (sign * curve(angle, (0, 21), (60, 13), (90, 11)), 14, -48)
        )
        grip.key(pole, "location", direction * 0.001 - pole.bone.head_local, f)
        for j, (digit, angles) in enumerate(
            zip(
                ("Thumb", "Index", "Middle", "Ring", "Little"),
                hand.fingers,
                strict=True,
            )
        ):
            close = ramp(f, 51, 54)
            for k in range(3):
                ctrl = bones[f"CTRL_{digit}_{k + 1:02d}" + suffix]
                a, b, c = angles[3 * k : 3 * k + 3]
                if j:
                    b *= close
                else:
                    a *= 0.78 + 0.22 * close
                    c *= close
                grip.key(
                    ctrl,
                    "rotation_euler",
                    tuple(radians(v) * amount for v in (a, b * sign, c * sign)),
                    f,
                )

        grip.key(
            bones["CTRL_Hand" + suffix],
            "rotation_euler",
            (
                0,
                radians(
                    curve(angle, (0, -20), (50, -28), (90, -34))
                    * sign
                    * ramp(f, 45, 54)
                ),
                0,
            ),
            f,
        )
        fore = bones["Forearm" + suffix].bone
        axis = (fore.tail_local - fore.head_local).normalized()
        # Retract the loose cuff along the solved forearm as the post rolls.
        tuck = curve(angle, (0, 1.65), (32, 2.9), (50, 3.6), (90, 4))
        grip.key(
            bones["CTRL_Cuff" + suffix], "location", -axis * tuck * amount * 0.001, f
        )

    return q @ REVERSE, REVERSE @ rail, REVERSE @ tilt @ REVERSE


def body_to_throne(bones, throne):
    root = bones["CTRL_Root"]
    return (
        root.matrix @ root.bone.matrix_local.inverted()
    ).inverted() @ throne.matrix_world


def animate(sc, rig):
    bones = rig.pose.bones
    root = bones["CTRL_Root"]
    throne = sc.objects["ThroneRoot"]
    throne.animation_data_clear()
    # Separate yaw and tilt so glTF interpolation follows the same arc as the
    # wrists between 30 Hz samples. The rig and the rigid mesh stay unchanged.
    pivot = bpy.data.objects.new("Swing", None)
    sc.collection.objects.link(pivot)
    pivot.rotation_mode = "QUATERNION"
    pivot.location.y = -0.023
    edge = bpy.data.objects.new("Rail", None)
    sc.collection.objects.link(edge)
    edge.parent = pivot
    edge.rotation_mode = "QUATERNION"
    throne.parent = edge
    throne.location = -RAIL * 0.001
    throne.rotation_quaternion = Quaternion()
    throne.matrix_parent_inverse.identity()

    for c in lib.curves(rig):
        neutral = c.evaluate(528)
        samples = []
        for f in range(END + 1):
            src = 210 + curve(f, (13, 0), (19, 28), (24, 48), (29, 82))
            samples.append(
                c.evaluate(src) * (1 - ramp(f, 24, 29)) + neutral * ramp(f, 24, 29)
            )
        c.keyframe_points.clear()
        c.keyframe_points.add(len(samples))
        for i, k in enumerate(c.keyframe_points):
            k.co = (i, samples[i])
        c.update()
    for f in range(END + 1):
        sc.frame_set(f)
        slide = 43 * (1 - curve(f, (-1, -0.06), (0, 0), (10, 0.63), (19, 1)))
        swing, rail, rot = (
            Quaternion(),
            RAIL - ROOT + Vector((0, slide, 0)),
            Quaternion(),
        )
        if f < 24:
            root.location.y += slide / 1000
            root.keyframe_insert(data_path="location", frame=f)
        else:
            body = plant(bones, f)
            pose_body(bones, f)
            if f >= 40:
                if f == 40:
                    sc.frame_set(f)
                    start_fk = {
                        s: body.inverted()
                        @ (
                            bones["Hand_" + s].matrix
                            @ bones["Hand_" + s].bone.matrix_local.inverted()
                        ).to_quaternion()
                        for s in grip.SIDES
                    }
                q, r, t = reach_posts(sc, rig, f, body, start_fk)
                if f > 54:
                    swing, rail, rot = q, r, t
        grip.key(pivot, "rotation_quaternion", swing, f)
        grip.key(edge, "location", rail * 0.001, f)
        grip.key(edge, "rotation_quaternion", rot, f)
    for obj in (rig, pivot, edge):
        groups = {}
        for c in lib.curves(obj):
            if c.data_path.endswith("rotation_quaternion"):
                groups.setdefault(c.data_path, []).append(c)
            for k in c.keyframe_points:
                k.interpolation = "BEZIER"
                k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
        for curves in groups.values():
            prev = Quaternion()
            for keys in zip(
                *(
                    c.keyframe_points
                    for c in sorted(curves, key=lambda c: c.array_index)
                ),
                strict=True,
            ):
                value = Quaternion(tuple(k.co.y for k in keys))
                if prev.dot(value) < 0:
                    value.negate()
                    for k in keys:
                        k.co.y = -k.co.y
                prev = value
            for c in curves:
                c.update()
    # During rapid reversals the wrist controllers are in root space but the
    # post follows a separate arc. Interpolate the grip in the post frame.
    for f in range(54, END):
        sc.frame_set(f, subframe=0.5)
        mid = body_to_throne(bones, throne)
        x, y, z = HOLD.wrist
        for side, sign in grip.SIDES.items():
            goal = bones["CTRL_IK_Hand_" + side]
            point = RAIL + REVERSE @ Vector((x * sign, y, z))
            grip.key(
                goal, "location", mid @ (point * 0.001) - goal.bone.head_local, f + 0.5
            )

    sc.frame_start, sc.frame_end = 0, END
    sc.use_preview_range = False
    sc.timeline_markers.clear()
    rig.animation_data.action.name = "Queen_6E"
    edge.animation_data.action.name = "Throne_6E"
    sc.frame_set(0)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, -0.085, 0.0275))
    block = bpy.context.object
    block.name = "Probe55"
    block.dimensions = (0.023, 0.024, 0.055)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    block.color = (0.92, 0.8, 0.54, 1)
    bpy.context.view_layer.update()


def tree(points, triangles):
    return BVHTree.FromPolygons(points.tolist(), triangles.tolist(), all_triangles=True)


def contacts_in_object(points, triangles, pairs, obj):
    """Triangle centres are evidence of contact distribution, not pressure."""
    centers = points[triangles[[i for i, _ in pairs]]].mean(axis=1)
    inv = np.array(obj.matrix_world.inverted())
    return centers @ inv[:3, :3].T + inv[:3, 3] * 1000


def impact(sc):
    """Find first contact on the actual static probe, then clear it along the sweep."""
    block = sc.objects["Probe55"]
    # Put the object origin on the bottom edge so the box can tip without sinking.
    edge = Vector((-block.dimensions.x / 2, 0, -block.dimensions.z / 2))
    for v in block.data.vertices:
        v.co -= edge
    block.location += edge
    pivot = block.location.copy()
    bpy.context.view_layer.update()
    vertices = positions(block) * 1000
    target = tree(vertices, triangle_indices(block.data))
    chair = sc.objects["ThroneMesh"]
    faces = triangle_indices(chair.data)

    def overlaps(t):
        sc.frame_set(int(t), subframe=t - int(t))
        pts = positions(chair) * 1000
        if (pts.max(axis=0) < vertices.min(axis=0)).any() or (
            pts.min(axis=0) > vertices.max(axis=0)
        ).any():
            return False
        return bool(target.overlap(tree(pts, faces)))

    hi = next((i / 4 for i in range(END * 4 + 1) if overlaps(i / 4)), None)
    if hi is None or hi == 0:
        raise ValueError(("Missing strike or initial overlap", hi))
    lo = hi - 0.25
    for _ in range(14):
        mid = (lo + hi) / 2
        if overlaps(mid):
            hi = mid
        else:
            lo = mid
    hit = ceil(hi)

    if POSES.get(hit) != "Impact":
        raise ValueError(("Strike outside the approved beat", hi))
    # Rough recoil around the trailing edge. No pre-impact yaw.
    for f in range(hit, END + 1):
        t = f - hit
        kick = 1 - (1 - min(1, t / 4)) ** 3
        grip.key(block, "location", pivot + Vector((-0.026, -0.008, 0)) * kick, f)
        grip.key(
            block,
            "rotation_euler",
            (0, -radians(curve(t, (0, 0), (1, 47), (2, 72), (3, 84), (4, 90))), 0),
            f,
        )
    for c in lib.curves(block):
        for k in c.keyframe_points:
            k.interpolation = "LINEAR"
    return hi


def wrist_twist(fore, hand):
    """Remove bind roll before swing/twist about the forearm's longitudinal Y."""
    relative = fore.matrix.to_quaternion().inverted() @ hand.matrix.to_quaternion()
    bind = (
        fore.bone.matrix_local.to_quaternion().inverted()
        @ hand.bone.matrix_local.to_quaternion()
    )
    return degrees((relative @ bind.inverted()).to_swing_twist("Y")[1])


def rail_surfaces(chair):
    pts = np.array([v.co[:] for v in chair.data.vertices]) * 1000
    faces = triangle_indices(chair.data)
    triangles = pts[faces]
    normals = np.cross(
        triangles[:, 1] - triangles[:, 0], triangles[:, 2] - triangles[:, 0]
    )
    centre = triangles.mean(1)
    return {
        side: tree(
            pts,
            faces[
                (centre[:, 0] * sign < -16)
                & (centre[:, 2] > 36)
                & (-sign * normals[:, 0] > 0.45 * np.linalg.norm(normals, axis=1))
            ],
        )
        for side, sign in grip.SIDES.items()
    }


def grip_gaps(bones, chair, skin, rail, side, sign):
    hand = bones["Hand_" + side]
    normal = (hand.matrix @ hand.bone.matrix_local.inverted()).to_quaternion() @ Vector(
        (-sign, 0, 0)
    )
    knuckles = (bones["Middle_01_" + side].head + bones["Ring_01_" + side].head) * 0.5
    # Project anatomical landmarks to the deformed palmar surface, in mm.
    centers = (hand.head.lerp(knuckles, 0.56), bones["Thumb_01_" + side].head)
    values = []
    for center in centers:
        skin_point = skin.ray_cast(center * 1000, normal, 4)[0]
        if skin_point is None:
            raise ValueError(("No palmar surface", side, center))
        p = (chair.matrix_world.inverted() @ (skin_point * 0.001)) * 1000
        near, n, _, d = rail.find_nearest(p)
        values.append(d if (p - near).dot(n) >= 0 else -d)
    return values


def finger_angles(bones, side):
    result = {}
    for digit in ("Index", "Middle", "Ring", "Little"):
        chain = [bones[f"{digit}_{k:02d}_{side}"] for k in (1, 2, 3)]
        vectors = [chain[0].head - bones["Hand_" + side].head] + [
            b.vector for b in chain
        ]
        result[digit] = [degrees(a.angle(b)) for a, b in itertools.pairwise(vectors)]
    return result


def finger_regions(body):
    """Sample the finger surfaces independently of palm and wrist contacts."""
    names = ("Thumb", "Index", "Middle", "Ring", "Little")
    regions = {}
    for side in grip.SIDES:
        for name in names:
            groups = {
                body.vertex_groups[f"{name}_{k:02d}_{side}"].index for k in (1, 2, 3)
            }
            regions[side, name] = np.array(
                [
                    sum(g.weight for g in v.groups if g.group in groups) > 0.45
                    for v in body.data.vertices
                ]
            )
    return regions


def finger_depths(prop, pts, regions, chair, side):
    data = {}
    for (s, name), mask in regions.items():
        if s != side:
            continue
        contact = []
        for p in pts[mask]:
            near, n, _, d = prop.find_nearest(p)
            point = chair.matrix_world.inverted() @ (near * 0.001)
            if (point.y * 1000 - 18.7) * (-1 if name == "Thumb" else 1) > 0:
                contact.append(d if (Vector(p) - near).dot(n) >= 0 else -d)
        if not contact or min(contact) > 0.1 or min(contact) < -0.7:
            raise ValueError(
                ("Missing or deep digit", side, name, min(contact, default=None))
            )
        data[name] = min(contact)
    return data


def check(sc, rig, out):
    regions = finger_regions(sc.objects["Body"])
    first = impact(sc)
    sc.frame_set(0)
    block = sc.objects["Probe55"]
    chair = sc.objects["ThroneMesh"]
    faces = triangle_indices(chair.data)
    vertices = positions(block) * 1000
    parts = lib.qa.standing.PARTS
    tris = {n: triangle_indices(sc.objects[n].data) for n in parts}
    bind = positions(sc.objects["Body"]) * 1000
    soles = [(bind[:, 2] < 1) & (s * bind[:, 0] > 0) for s in (-1, 1)]
    rows, morphs = [], []
    feet, reference, contacts, poses = {}, {}, {}, {}
    slip = turn = 0
    bones = rig.pose.bones

    for f in range(END + 1):
        sc.frame_set(f)
        if abs(positions(block)[:, 2].min()) > 1e-6:
            raise ValueError(("Probe off table", f))
        if f <= ceil(first):
            np.testing.assert_allclose(
                block.matrix_world.to_3x3(), np.eye(3), atol=1e-6
            )
            np.testing.assert_allclose(positions(block) * 1000, vertices, atol=1e-5)
        xyz = lib.qa.evaluate(sc, parts)
        pts = positions(chair) * 1000
        prop = tree(pts, faces)
        pairs = prop.overlap(
            tree(positions(block) * 1000, triangle_indices(block.data))
        )
        if pairs:
            samples = contacts_in_object(pts, faces, pairs, block)
            inside = pts[
                ((pts >= vertices.min(0)) & (pts <= vertices.max(0))).all(axis=1)
            ]
            if (
                not len(inside)
                or inside[:, 2].min() > 35
                or not (inside[:, 0].min() < 0 < inside[:, 0].max())
                or not 15 < pts[:, 2].min() < 28
            ):
                raise ValueError(("No body hit", f))
            contacts[f] = {
                "pairs": len(pairs),
                "triangleMeanFromPivotMm": samples.mean(0).tolist(),
                "insideMinMm": inside.min(0).tolist(),
                "insideMaxMm": inside.max(0).tolist(),
            }
        ground = [float(xyz["Body"][m, 2].min()) for m in soles]
        pose = poses[f] = {"solesMm": ground, "baseMm": float(pts[:, 2].min())}
        if (
            min(map(abs, ground)) > 0.001
            or min(ground) < -0.001
            or pose["baseMm"] < -0.001
        ):
            raise ValueError(("Ground", f, pose))
        if f >= 24:
            # Compare all sole vertices over an entire support, not just ankle Z.
            if f >= 28:
                for m, sign in zip(soles, (-1, 1), strict=True):
                    shoes = xyz["Body"][m]
                    key = (sign, foot_angle(f, sign))
                    np.testing.assert_allclose(
                        shoes, feet.setdefault(key, shoes), atol=0.001, rtol=0
                    )
            pitch = sum(
                degrees(bones["CTRL_" + n].rotation_euler.x) for n in ("Spine", "Chest")
            )
            hinge = degrees(bones["CTRL_Pelvis"].rotation_euler.x)
            if 32 <= f <= 45 and (abs(pitch) > 8 or abs(hinge) > 3):
                raise ValueError(("Early lean", f, pitch, hinge))
            if f == 45 and heading(f) < 145:
                raise ValueError(("Early reach", f))
            pose.update(
                hipsDeg=pelvis(f), headingDeg=heading(f), pitchDeg=pitch, hingeDeg=hinge
            )
            if xyz["Skirt"][:, 2].min() < -0.001:
                raise ValueError(("Hem below floor", f))
            body = tree(xyz["Body"], tris["Body"])
            skirt = tree(xyz["Skirt"], tris["Skirt"])
            crossings = body.overlap(skirt)
            leg = xyz["Body"][tris["Body"][[i for i, _ in crossings]]]
            if len(leg) and leg.mean(1)[:, 2].min() < 38:
                raise ValueError(("Knee through skirt", f))
            for n, p in xyz.items():
                hits = tree(p, tris[n]).overlap(prop)
                if hits and (n != "Body" or f < 50):
                    raise ValueError(("Unexpected chair contact", f, n))
                if n != "Body" or f < 54:
                    continue
                if not hits:
                    raise ValueError(("Missing grip", f))
                samples = contacts_in_object(p, tris[n], hits, chair)
                if (
                    (abs(samples[:, 0]) < 14).any()
                    or samples[:, 2].min() < 45
                    or samples[:, 2].max() > 53
                ):
                    raise ValueError(("Outside upper corners", f))
                rail = chair.matrix_world @ (RAIL * 0.001) * 1000
                pose["depthMm"] = -(yaw(radians(-heading(f))) @ (rail - ROOT)).y
                for side, sign in grip.SIDES.items():
                    y = samples[samples[:, 0] * sign < 0, 1]
                    # Check each pad on the correct face below. Triangle centroids can lie
                    # across the rounded corner even with the pad in contact.
                    if not len(y) or y.max() < 20:
                        raise ValueError(("Missing opposed contacts", f, side))
                    err = (
                        bones["Hand_" + side].head - bones["CTRL_IK_Hand_" + side].head
                    ).length * 1000
                    if err > 0.01:
                        raise ValueError(("Wrist out of reach", f, side, err))
                    arm, fore = [bones[n + "_" + side] for n in ("UpperArm", "Forearm")]
                    wrist = degrees(fore.vector.angle(bones["Hand_" + side].vector))
                    pose[side] = {
                        "phalangesDeg": finger_angles(bones, side),
                        "wristDeg": wrist,
                        "fingerDepthMm": finger_depths(prop, p, regions, chair, side),
                        "elbowDeg": degrees(arm.vector.angle(fore.vector)),
                        "postY": [float(y.min()), float(y.max())],
                    }
        xyz["ThroneMesh"] = pts
        row = {n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in xyz.items()}
        for n in ("Probe55", "Swing", "Rail"):
            row[n] = sc.objects[n].matrix_world.copy()
        rows.append(row)
        morphs.append(
            {
                n: [k.value for k in list(keys.key_blocks)[1:]]
                for n in parts
                if (keys := sc.objects[n].data.shape_keys)
            }
        )

    if len(contacts) != 1 or POSES[next(iter(contacts))] != "Impact":
        raise ValueError(("Expected one striking pose", contacts))
    for f, name in POSES.items():
        sc.timeline_markers.new(name, frame=f)
    rails = rail_surfaces(chair)
    samples = []
    approach = []
    last = {}
    for tick in range(40 * 4, 54 * 4 + 1):
        sc.frame_set(tick // 4, subframe=tick % 4 / 4)
        skin = tree(lib.qa.evaluate(sc, ["Body"])["Body"], tris["Body"])
        for side, sign in grip.SIDES.items():
            row = {"frame": tick / 4, "side": side}
            for n in ("Shoulder", "UpperArm", "Forearm", "Hand"):
                bone = bones[n + "_" + side]
                rot = bone.matrix.to_quaternion()
                step = degrees(last.get(bone.name, rot).rotation_difference(rot).angle)
                row[n] = min(step, 360 - step)
                last[bone.name] = rot
            if tick >= 50 * 4:
                palm, thumb = grip_gaps(bones, chair, skin, rails[side], side, sign)
                row.update(palmMm=palm, thumbMm=thumb)
                if tick >= 51 * 4 and max(abs(palm), abs(thumb)) > 0.5:
                    raise ValueError(("Finger closure before palm contact", row))
            approach.append(row)
    for tick in range(54 * 4, END * 4 + 1):
        sc.frame_set(tick // 4, subframe=tick % 4 / 4)
        skin = tree(lib.qa.evaluate(sc, ["Body"])["Body"], tris["Body"])
        for side, sign in grip.SIDES.items():
            fore, hand = bones["Forearm_" + side], bones["Hand_" + side]
            twist = wrist_twist(fore, hand)
            palm, thumb = grip_gaps(bones, chair, skin, rails[side], side, sign)
            bend = degrees(fore.vector.angle(hand.vector))
            rail_axis = chair.matrix_world.to_quaternion() @ Vector((0, 0, -1))
            sample = {
                "frame": tick / 4,
                "side": side,
                "palmMm": palm,
                "thumbMm": thumb,
                "twistDeg": twist,
                "bendDeg": bend,
                "forearmToRailDeg": degrees(fore.vector.angle(rail_axis)),
            }
            samples.append(sample)
            # The r11 zero-roll solve is no longer used. Check the actual joint
            # range, digit contacts and the entire chain across the approach.
            if max(abs(palm), abs(thumb)) > 1 or abs(twist) > 30 or bend > 30:
                raise ValueError(("Grip", sample))
            local = chair.matrix_world.inverted() @ bones["Hand_" + side].matrix
            start = reference.setdefault(side, local)
            turn = max(
                turn,
                degrees(
                    local.to_quaternion()
                    .rotation_difference(start.to_quaternion())
                    .angle
                ),
            )
            slip = max(slip, 1000 * (local.translation - start.translation).length)
    if turn > 2 or slip > 0.5:
        raise ValueError(("Grip moved on post", turn, slip))
    report = {
        "frames": list(POSES),
        "fps": 30,
        "impact": first,
        "marker": next(iter(contacts)),
        "contact": contacts,
        "poses": poses,
        "approach": approach,
        "gripSamples": samples,
        "wristTurnDeg": turn,
        "wristTravelMm": slip,
    }
    (out / "audit.json").write_text(json.dumps(report, indent=2))
    return rows, morphs


def bind_surface(path):
    """Use the baked tangent basis after checking vertex order and UVs."""

    def unpack(data):
        end = 20 + int.from_bytes(data[12:16], "little")
        doc = json.loads(data[20:end])

        def payload(index):
            attr = doc["accessors"][index]
            view = doc["bufferViews"][attr["bufferView"]]
            if attr.get("byteOffset") or view.get("byteStride") or "sparse" in attr:
                raise ValueError("Expected packed surface attributes")
            start = end + 8 + view.get("byteOffset", 0)
            return memoryview(data)[start : start + view["byteLength"]]

        return {m["name"]: m["primitives"][0] for m in doc["meshes"]}, payload

    lock = json.loads((lib.ASSETS / "characters/queen/runtime.json").read_text())
    source = lib.ASSETS / "animations/humanoid/queen/model.glb"
    approved = lib.verify(source, lock["sha256"]["model.glb"])
    meshes, original = unpack(approved.read_bytes())
    data = bytearray(path.read_bytes())
    exported, current = unpack(data)
    for name, mesh in meshes.items():
        other = exported[name]
        if original(mesh["indices"]) != current(other["indices"]):
            raise ValueError((name, "indices"))
        for key, index in mesh["attributes"].items():
            target = current(other["attributes"][key])
            if key == "TANGENT":
                target[:] = original(index)
            elif original(index) != target:
                raise ValueError((name, key))
    path.write_bytes(data)


def main():
    (take,) = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch("[a-zA-Z0-9_-]+", take):
        raise ValueError(take)
    out = BASE / take
    out.mkdir(parents=True)
    sc = lib.open_queen_runtime()
    rig = sc.objects["ARM_Queen"]
    animate(sc, rig)
    rows, morphs = check(sc, rig, out)
    sc.frame_set(0)
    sc.name = "Queen_6E"
    sc.camera.data.ortho_scale = 0.235
    for n in lib.qa.PARTS:
        sc.objects[n].color = (0.48, 0.075, 0.04, 1)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "rough.blend"))
    lib.qa.export_motion(sc, rows, morphs, out, props=("Probe55", "Swing", "Rail"))
    from runtime_knight import variants

    bind_surface(out / "motion.glb")
    variants(out / "motion.glb", with_props=True)


if __name__ == "__main__":
    main()
