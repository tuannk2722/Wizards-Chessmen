"""Mounted rig. All landmarks are in the centred M3B frame, in mm."""

from math import radians

import bpy
import numpy as np
from characters.knight.proportions import RIDER, SHIFT, height, mounted
from characters.knight.proportions import ramp as smooth
from mathutils import Quaternion, Vector
from pipeline.rigging.humanoid import leg_chain

CX = -2.24
SIDES = (("L", 1), ("R", -1))
BODY = "HorseBody"
ROOT = "KnightRoot"


def legs():
    # Carpus bends forward, hock backward. Leave room for flexion at rest.
    for side, sign in SIDES:
        x = CX + 5.8 * sign
        for label, y, bend in (("Fore", -11, -1), ("Hind", 19, 1)):
            yield (
                label + "_" + side,
                (x, y - bend * 1.6, 24),
                (x, y + bend * 0.65, 12.5),
                (x, y, 4.6),
                bend,
            )


def skeleton():
    bpy.data.objects.remove(bpy.data.objects[ROOT], do_unlink=True)
    rig = bpy.data.objects.new("ARM_Knight", bpy.data.armatures.new("Mounted"))
    bpy.context.scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    rig.data.display_type = "STICK"
    rig.show_in_front = True
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones

    rider_bones = set()

    def bone(name, parent, start, end):
        b = bones.new(name)
        points = np.array([start, end], dtype=float)
        if name in ("Spear", "Shield"):
            points = mounted("knight_" + name.lower(), points)
        elif name == "Pelvis" or parent in rider_bones:
            rider_bones.add(name)
            points = mounted(RIDER, points)
        elif name != ROOT:
            points[:, 2] = height(points[:, 2])
            points += SHIFT
        b.head = Vector(points[0]) * 0.001
        b.tail = Vector(points[1]) * 0.001
        b.use_deform = not name.startswith("CTRL_")
        if parent:
            b.parent = bones[parent]
        return b

    bone(ROOT, None, (0, 0, 0), (0, 0, 6))
    bone(BODY, ROOT, (CX, 5, 26), (CX, 5, 39))
    bone("HorseNeck", BODY, (CX, -9, 36), (CX, -15, 48))
    bone("HorseHead", "HorseNeck", (CX, -15, 48), (CX, -25, 39))
    bone("Tail", BODY, (CX, 22, 30), (CX - 0.5, 27, 9.4))
    for key, base, knee, ankle, bend in legs():
        upper = bone("Upper" + key, BODY, base, knee)
        # IK uses the bone's local X as zero pole direction.
        upper.align_roll((upper.vector.cross(Vector((0, bend, 0))) * -1).normalized())
        bone("Lower" + key, upper.name, knee, ankle)
        toe = (ankle[0], ankle[1] - 1, 0)
        bone("Hoof" + key, "Lower" + key, ankle, toe)
        bone("CTRL_Foot" + key, ROOT, ankle, toe)
        pole = (knee[0], knee[1] + bend * 15, knee[2])
        bone("CTRL_Pole" + key, ROOT, pole, (pole[0], pole[1], pole[2] + 3))
    bone("Saddle", BODY, (CX, 5, 39), (CX, 5, 41))
    bone("Pelvis", "Saddle", (CX, 5, 41), (CX, 5, 49))
    bone("Spine", "Pelvis", (CX, 5, 49), (CX, 5, 55))
    bone("Chest", "Spine", (CX, 5, 55), (CX, 5, 62))
    bone("Neck", "Chest", (CX, 5, 62), (CX, 5, 65))
    bone("Head", "Neck", (CX, 5, 65), (CX, 5, 81))
    for side, sign in SIDES:

        def point(x, y, z, sign=sign):
            return (CX + sign * x, y, z)

        for args in leg_chain(
            side,
            point(4, 5, 44),
            point(12.1, -3.8, 39.3),
            point(14.1, -3, 28.4),
            point(14.65, -9.5, 26.2),
        ):
            bone(*args)
        shoulder = point(9, 5, 60)
        elbow = point(12.5, 3.8, 52)
        wrist = point(13, -5.8, 52.6)
        grip = point(11.4 if sign == 1 else 11.15, -8.85, 53)
        bone("Clavicle_" + side, "Chest", point(3, 5, 60), shoulder)
        bone("UpperArm_" + side, "Clavicle_" + side, shoulder, elbow)
        bone("Forearm_" + side, "UpperArm_" + side, elbow, wrist)
        bone("Hand_" + side, "Forearm_" + side, wrist, grip)
        bone(
            "Shield" if sign == 1 else "Spear",
            "Hand_" + side,
            grip,
            (grip[0], grip[1], 60),
        )
    bpy.ops.object.mode_set(mode="OBJECT")
    for key, *_ in legs():
        lower = rig.pose.bones["Lower" + key]
        ik = lower.constraints.new("IK")
        ik.target = ik.pole_target = rig
        ik.subtarget = "CTRL_Foot" + key
        ik.pole_subtarget = "CTRL_Pole" + key
        ik.chain_count = 2
        ik.use_stretch = False
        copy = rig.pose.bones["Hoof" + key].constraints.new("COPY_ROTATION")
        copy.target = rig
        copy.subtarget = ik.subtarget
    groups = {
        k: rig.data.collections.new(k)
        for k in ("Mount", "Rider", "Controls", "Equipment")
    }
    for b in rig.data.bones:
        if b.name.startswith("CTRL_"):
            group, color = "Controls", "THEME03"
        elif b.name in ("Saddle", "Shield", "Spear"):
            group, color = "Equipment", "THEME09"
        elif b.name == "Pelvis" or any(a.name == "Pelvis" for a in b.parent_recursive):
            group, color = "Rider", "THEME04"
        else:
            group, color = "Mount", "THEME02"
        groups[group].assign(b)
        b.color.palette = color
    bpy.context.view_layer.update()
    return rig


def fields(name, p, lock):
    """Partition a chain at cumulative joint fields, without vertex IDs."""
    x, y, z = p.T
    u = x - CX
    a = abs(u)
    if name == "horse":
        head = smooth(-y, 14, 20) * smooth(z, 32, 37)
        neck = smooth(-y, 6, 13) * smooth(z, 36, 44)
        tail = lock * smooth(z, 31, 22)
        body = (1 - head) * (1 - neck) - tail
        yield "HorseHead", head
        yield "HorseNeck", neck * (1 - head)
        yield "Tail", tail
        for key, base, knee, ankle, bend in legs():
            side = u * (1 if key.endswith("L") else -1) > 0
            limb = side * smooth(bend * y, 2, 8) * smooth(z, 23, 14)
            limb *= 1 - tail
            lower = limb * smooth(z, 16, 9)
            foot = lower * smooth(z, 7, 3.8)
            body -= limb
            yield "Upper" + key, limb - lower
            yield "Lower" + key, lower - foot
            yield "Hoof" + key, foot
        yield BODY, body
        return

    sleeve = "sleeve" in name
    # Sleeves bridge the bent elbows. On the body distinguish glove from
    # chest by both depth and lateral offset, independent of tessellation.
    spine = smooth(z, 49.3, 54)
    chest = spine * smooth(z, 53, 58)
    neck = chest * smooth(z, 61, 64.5)
    head = neck * smooth(z, 63, 65.2)
    arm = (
        np.ones(len(p))
        if sleeve
        else smooth(a, 6.8, 9.8) * smooth(z, 48, 49.5) * smooth(z, 66, 61)
    )
    upper = arm * smooth(a, 7.4, 10.5)
    fore = upper * smooth(4 - y + (53 - z) * 0.9, -3, 3)
    hand = fore * smooth(y, -3.8, -6.1)
    thigh = smooth(a, 3.5, 8.7) * smooth(z, 47, 42)
    shin = thigh * smooth(z, 41.7, 37)
    foot = shin * smooth(z, 29.5, 27)
    yield "Pelvis", (1 - spine) * (1 - arm) - thigh
    yield "Spine", (spine - chest) * (1 - arm)
    yield "Chest", (chest - neck) * (1 - arm)
    yield "Neck", (neck - head) * (1 - arm)
    yield "Head", head * (1 - arm)
    for side, sign in SIDES:
        mask = u * sign > 0
        for label, value in (
            ("Clavicle", arm - upper),
            ("UpperArm", upper - fore),
            ("Forearm", fore - hand),
            ("Hand", hand),
            ("Thigh", thigh - shin),
            ("Shin", shin - foot),
            ("Foot", foot),
        ):
            yield label + "_" + side, mask * value


def bind(obj, rig, rest):
    obj.parent = rig
    obj.modifiers.new("Mounted", "ARMATURE").object = rig
    fixed = {
        "knight_shield": "Shield",
        "knight_spear": "Spear",
        "seat": "Saddle",
        "frameL": "Saddle",
        "frameR": "Saddle",
        "strapL": "Saddle",
        "strapR": "Saddle",
        "knight_rider.fabric": "Pelvis",
    }
    # Preserve the three named fabric selections outside the deform groups.
    if obj.name in fixed:
        obj.vertex_groups.new(name=fixed[obj.name]).add(
            list(range(len(obj.data.vertices))), 1, "REPLACE"
        )
        return
    # Weights use the same anatomical coordinates as the joint landmarks.
    names, arrays = zip(*fields(obj.name, *rest.pop(obj.name)))
    weights = np.stack(arrays, axis=1)
    if not np.allclose(weights.sum(axis=1), 1, atol=1e-6) or weights.min() < -1e-6:
        raise ValueError(obj.name)
    # Small transition overlaps at the clavicles can involve five fields.
    top = np.argsort(weights, axis=1)[:, -4:]
    kept = np.maximum(0, np.take_along_axis(weights, top, axis=1))
    kept /= kept.sum(axis=1, keepdims=True)
    # Quantize in 1/4096 units to batch vertices in the Blender API.
    units = np.rint(kept * 4096).astype(np.int32)
    units[:, -1] += 4096 - units.sum(axis=1)
    for j, name in enumerate(names):
        rows, cols = np.where((top == j) & (units > 0))
        if not len(rows):
            continue
        vg = obj.vertex_groups.new(name=name)
        values = units[rows, cols]
        order = values.argsort()
        for chunk in np.split(order, np.flatnonzero(np.diff(values[order])) + 1):
            vg.add(rows[chunk].tolist(), int(values[chunk[0]]) / 4096, "REPLACE")


def trial(rig):
    """Short pose checks, with the same bind at both ends."""
    scene = bpy.context.scene
    scene.render.fps = 30
    scene.frame_start = 1
    scene.frame_end = 91
    for frame, amount in ((1, 0), (31, 1), (61, -1), (91, 0)):
        scene.frame_set(frame)
        for name, axis, angle in [
            ("HorseNeck", "Z", 4),
            ("HorseHead", "X", 5),
            ("Head", "Z", -14),
            ("Neck", "Z", -3),
            ("Spine", "X", 3),
            ("Chest", "Z", -3),
            ("Forearm_R", "X", 7),
            ("Hand_R", "X", -11),
            ("Forearm_L", "X", 4),
        ]:
            bone = rig.pose.bones[name]
            local = bone.bone.matrix_local.to_quaternion()
            bone.rotation_quaternion = (
                local.inverted()
                @ Quaternion(
                    Vector((1, 0, 0)) if axis == "X" else Vector((0, 0, 1)),
                    radians(amount * angle),
                )
                @ local
            )
            bone.keyframe_insert("rotation_quaternion", frame=frame, group=name)
        body = rig.pose.bones[BODY]
        body.location = (0, -0.00048 * abs(amount), 0)
        body.keyframe_insert("location", frame=frame, group=BODY)
        scene.timeline_markers.new(
            {1: "Rest", 31: "Brace", 61: "Look", 91: "Restored"}[frame], frame=frame
        )
    rig.animation_data.action.name = "AN_Knight_SupportStudy"
    scene.frame_set(1)
