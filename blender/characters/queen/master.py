"""Queen master layout. All controls start at zero in the corrected T bind."""
import bpy
from mathutils import Matrix, Vector
import numpy as np

from characters.queen.binding import SIDES, influences, ramp, skeleton
from characters.queen.shoulder import relax
from pipeline.rigging.controls import Layout, axis, drive, knob, switch_limb
from pipeline.rigging.skin import skin
from pipeline.geometry.inspect_mesh import positions
from pipeline.clothing.queen import cloth_layout, cloth_drivers

DIGITS = ("Thumb", "Index", "Middle", "Ring", "Little")


def anatomy(points):
    dims = skeleton(points)
    dims.update({
        "Root": (None, (0, 0, 0), (0, 0, .008)),
        "Pelvis": ("Root", (0, 0, .051), (0, 0, .059)),
        "Spine": ("Pelvis", (0, 0, .059), (0, 0, .065)),
        "Chest": ("Spine", (0, 0, .065), (0, 0, .074)),
        "Neck": ("Chest", (0, -.005, .069), (0, -.005, .076)),
        "Head": ("Neck", (0, -.005, .076), (0, 0, .096)),
    })
    for side, sign in SIDES.items():
        suffix = "_" + side
        upper = "UpperArm" + suffix
        shoulder = "Shoulder" + suffix
        dims[shoulder] = ("Chest", (.003 * sign, 0, .070), dims[upper][1])
        dims[upper] = (shoulder, *dims[upper][1:])
        ankle = points[f"R2.{side}.ankle"]
        ball = (ankle[0], -.004, .0018)
        dims["Foot" + suffix] = ("Shin" + suffix, ankle, ball)
        dims["Toe" + suffix] = ("Foot" + suffix, ball, (ankle[0], -.009, .001))
        for finger in DIGITS:
            parent = "Hand" + suffix
            for i in range(3):
                name = f"{finger}_{i + 1:02d}{suffix}"
                base = f"R4.{side}.{finger}."
                dims[name] = (parent, points[base + str(i)], points[base + str(i + 1)])
                parent = name
    return dims


def add_limb(layout, dims, chain, is_leg):
    upper, lower, end = chain
    suffix = end[-2:]
    attach = dims[upper][0]
    parent = "CTRL_" + attach
    if not is_leg:
        parent = layout.add("MCH_Lift" + suffix, parent, axis(dims[upper][1]))
    for name in chain:
        control = layout.control(name, parent, dims[name][1], 2.6 if name != end else 2)
        layout.attach(name, dims[name][0], dims[name][1:], control)
        parent = control
    start = dims[end][1]
    target = layout.control("IK_" + end, "CTRL_Root", start, 4, "IK")
    tip = target
    if is_leg:
        heel = (start[0], .003, 0)
        tip = layout.control("Heel" + suffix, tip, heel, 2.8, "IK")
        tip = layout.control("Ball" + suffix, tip, dims[end][2], 1.8, "IK")
    origin = Vector(dims[upper][1])
    joint = Vector(dims[lower][1])
    direction = (Vector(start) - origin).normalized()
    offset = joint - origin
    bend = (offset - direction * offset.dot(direction)).normalized()
    pole = joint + (Vector((0, -.027, 0)) if is_leg else bend * .023)
    pole = layout.control("Pole_" + lower, "CTRL_Root", pole, 2, "IK")
    layout.add("MCH_IK_" + upper, attach, dims[upper][1:])
    layout.add("MCH_IK_" + lower, "MCH_IK_" + upper, dims[lower][1:])
    layout.add("MCH_IK_" + end, tip, dims[end][1:])
    if is_leg:
        for part in (upper, lower):
            layout.add("MCH_Aim_" + part, attach, dims[part][1:])
    return target, pole


def build_layout(dims):
    layout = Layout()
    for name in ("Root", "Pelvis", "Spine", "Chest", "Neck", "Head"):
        parent, head, tail = dims[name]
        control = layout.control(name, "CTRL_" + parent if parent else None, head,
                                 {"Root": 20, "Pelvis": 10, "Chest": 7, "Head": 9}.get(name, 4), "Body")
        layout.attach(name, parent, (head, tail), control)
    limbs = []
    for side in SIDES:
        suffix = "_" + side
        name = "Shoulder" + suffix
        control = layout.control(name, "CTRL_Chest", dims[name][1], 2, "Body")
        layout.attach(name, "Chest", dims[name][1:], control)
        for is_leg, names in [(False, ("UpperArm", "Forearm", "Hand")), (True, ("Thigh", "Shin", "Foot"))]:
            chain = [name + suffix for name in names]
            limbs.append((chain, *add_limb(layout, dims, chain, is_leg)))
        toe = "Toe" + suffix
        ctrl = layout.control(toe, "Foot" + suffix, dims[toe][1], 1.2)
        layout.attach(toe, "Foot" + suffix, dims[toe][1:], ctrl)
        for limb in ("Forearm", "Thigh"):
            parent = limb + suffix
            twist = limb + "Twist" + suffix
            head, tail = dims[parent][1:]
            middle = (Vector(head) + Vector(tail)) / 2
            ctrl = layout.control(twist, parent, middle, 1.6)
            layout.attach(twist, parent, (middle, tail), ctrl)
        for finger in DIGITS:
            ctrl = "Hand" + suffix
            for i in range(1, 4):
                name = f"{finger}_{i:02d}{suffix}"
                parent, head, tail = dims[name]
                auto = layout.add("MCH_Curl_" + name, ctrl, axis(head))
                ctrl = layout.control(name, auto, head, .54, "Fingers")
                layout.attach(name, parent, (head, tail), ctrl)
    cloth_layout(layout, dims)
    return layout, limbs


def hand_drivers(rig):
    pose = rig.pose.bones
    for side, sign in SIDES.items():
        master = pose["CTRL_Hand_" + side]
        grip = knob(master, "Grip")
        spread = knob(master, "Spread", -1., 1.)
        oppose = knob(master, "Oppose")
        for j, digit in enumerate(DIGITS):
            curl = knob(master, digit, -1., 1.)
            for i, angle in enumerate((.85, 1.15, .65), 1):
                auto = pose[f"MCH_Curl_{digit}_{i:02d}_{side}"]
                auto.rotation_mode = "XYZ"
                amount = angle * sign * (.58 if not j else 1.)
                drive(auto, "rotation_euler", f"{amount}*min(1,g+c)", {"g": grip, "c": curl}, 1)
                if i == 1 and j:
                    drive(auto, "rotation_euler", f"{(j - 2.4) * .14 * sign}*s", {"s": spread}, 2)
                elif i == 1:
                    drive(auto, "rotation_euler", f"{sign * .3735}*o", {"o": oppose}, 2)
                    drive(auto, "rotation_euler", ".2475*o", {"o": oppose}, 0)


def digits(weights, points, dims, side):
    """Select a digit by nearest centreline, blend adjacent phalanges along it."""
    hand = weights["Hand_" + side]
    indices = np.flatnonzero(hand > .5)
    tips = points[indices]
    distances, parameters = [], []
    for digit in DIGITS:
        joints = [np.array(dims[f"{digit}_{i:02d}_{side}"][1]) * 1000 for i in range(1, 4)]
        joints.append(np.array(dims[f"{digit}_03_{side}"][2]) * 1000)
        segments = np.diff(joints, axis=0)
        local = tips[:, None, :] - np.array(joints[:-1])
        t = np.sum(local * segments, axis=2) / np.sum(segments ** 2, axis=1)
        d = np.linalg.norm(local - np.clip(t, 0, 1)[:, :, None] * segments, axis=2)
        k = d.argmin(axis=1)
        distances.append(d.min(axis=1))
        parameters.append(k + t[np.arange(len(k)), k])
    nearest = np.argmin(distances, axis=0)
    for j, digit in enumerate(DIGITS):
        mask = nearest == j
        subset = indices[mask]
        t = parameters[j][mask]
        a = ramp(t, -.3, .34)
        b = ramp(t, .68, 1.32)
        c = ramp(t, 1.68, 2.32)
        for i, value in enumerate((a - b, b - c, c), 1):
            w = np.zeros_like(hand)
            w[subset] = hand[subset] * value
            weights[f"{digit}_{i:02d}_{side}"] = w
        hand[subset] *= 1 - a


def smooth_hands(w, xyz, triangles):
    # Diffuse across neighbouring faces only. Euclidean smoothing would bridge
    # adjacent fingers. Maintain a fixed wrist boundary.
    region = np.flatnonzero(abs(xyz[:, 0]) > 38)
    index = np.full(len(xyz), -1, dtype=int)
    index[region] = np.arange(len(region))
    local = index[triangles]
    local = local[(local >= 0).all(axis=1)]
    a, b = local.ravel(), np.roll(local, -1, axis=1).ravel()
    degree = np.maximum(1, np.bincount(a, minlength=len(region)))
    blend = .5 * ramp(abs(xyz[region, 0]), 41, 42)
    names = [key for key, weights in w.items() if weights[region].max() > 0]
    groups = np.array([w[key][region] for key in names])
    for _ in range(10):
        for group in groups:
            average = np.bincount(a, weights=group[b], minlength=len(region)) / degree
            group += blend * (average - group)
    order = np.argsort(-groups, axis=0)
    np.put_along_axis(groups, order[4:], 0, axis=0)
    groups /= groups.sum(axis=0)
    for key, group in zip(names, groups):
        w[key][region] = group


def body_weights(xyz, dims, triangles):
    w = influences("Body", xyz)
    x, y, z = xyz.T
    # Spread axial twist through the continuous mantle without opening the belt.
    a = np.clip((z - 59.3) / 11.7, 0, 1)
    # Bring the full chin under Head. Fade through the hood behind the
    # jaw and below it into the bib, away from the lips and cheeks.
    front = ramp(-y, -1, 9) * ramp(abs(x), 17, 5)
    c = ramp(z, 63, 80 - 10 * front)
    d = ramp(z, 63, 82 - 11 * front)
    # Keep room for the mantle within the four-weight limit at the sides.
    c = d + (c - d) * np.maximum(ramp(abs(x), 9, 6), ramp(z, 75, 78))
    b = c + (1 - c) * ramp(z, 71, 75)
    a = np.maximum(a, b)
    torso = w["Pelvis"].copy()
    w.update(Pelvis=torso * (1 - a), Spine=torso * (a - b), Chest=torso * (b - c),
             Neck=torso * (c - d), Head=torso * d)
    for side, sign in SIDES.items():
        u = sign * x
        suffix = "_" + side
        foot = w["Shin" + suffix] * ramp(z, 9, 4)
        toe = foot * ramp(y, -2, -6)
        w["Shin" + suffix] -= foot
        w["Foot" + suffix] = foot - toe
        w["Toe" + suffix] = toe
        for limb, share in [("Forearm", ramp(u, 31, 38) * .55), ("Thigh", ramp(z, 43, 31) * .5)]:
            extra = w[limb + suffix] * share
            w[limb + suffix] -= extra
            w[limb + "Twist" + suffix] = extra
        digits(w, xyz, dims, side)
    smooth_hands(w, xyz, triangles)
    np.testing.assert_allclose(sum(w.values()), 1, atol=2e-6)
    return w


def create(scene, points):
    dims = anatomy(points)
    layout, limbs = build_layout(dims)
    rig = layout.create(scene, "ARM_Queen", scene.objects["QueenRoot"])
    for chain, target, pole in limbs:
        switch_limb(rig, chain, target, pole)
    hand_drivers(rig)
    cloth_drivers(rig, dims)
    identity = {b.name: Matrix.Identity(4) for b in rig.data.bones}
    for name in ("Body", "Sleeve_L", "Sleeve_R", "Skirt"):
        obj = scene.objects[name]
        xyz = positions(obj) * 1000
        if name == "Body":
            obj.data.calc_loop_triangles()
            triangles = np.array([t.vertices[:] for t in obj.data.loop_triangles])
            # Relax the hood folds where the rigid face meets the moving bib.
            x, y, z = xyz.T
            face = ramp(-y, 7.8, 9) * ramp(abs(x), 7, 5) * ramp(z, 67, 71)
            hood = ramp(z, 61, 65) * ramp(z, 82, 78) * ramp(abs(x), 11, 9)
            relax(xyz, triangles, hood * (1 - face), .38, .45)
            # The side folds compress against the jaw during a deep lateral tilt.
            sides = ramp(abs(x), 5, 7) * ramp(abs(x), 11, 9) * ramp(-y, 1, 5)
            relax(xyz, triangles, sides * ramp(z, 65, 70) * ramp(z, 81, 77), .2, .4)
            groups = body_weights(xyz, dims, triangles)
        else:
            groups = influences(name, xyz)
        skin(obj, rig, xyz, groups, identity)
    bpy.context.view_layer.update()
    return rig
