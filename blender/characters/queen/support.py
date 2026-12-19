"""Reusable seated hip fold and independent cuff compression for Queen."""
from math import radians
import bpy
import numpy as np
from mathutils import Matrix, Vector
from characters.queen.binding import ramp, SIDES
from pipeline.geometry.inspect_mesh import positions


def update(rig):
    rig.update_tag()
    bpy.context.view_layer.update()


def evaluated(obj):
    return positions(obj.evaluated_get(bpy.context.evaluated_depsgraph_get())) * 1000


def corrective(obj, rig, name, target, control):
    # Invert the blended skin matrix per point to express pressure in bind space.
    rest = positions(obj) * 1000
    matrices = np.array([(rig.pose.bones[g.name].matrix @ rig.data.bones[g.name].matrix_local.inverted()).to_3x3()
                         for g in obj.vertex_groups])
    blend = np.zeros((len(rest), 3, 3))
    for v in obj.data.vertices:
        for g in v.groups:
            blend[v.index] += g.weight * matrices[g.group]
    delta = np.linalg.solve(blend, (target - evaluated(obj))[..., None]).squeeze(-1)
    if obj.data.shape_keys:
        raise ValueError(f"Unexpected existing corrective on {obj.name}")
    obj.shape_key_add(name="Basis")
    key = obj.shape_key_add(name=name, from_mix=False)
    key.data.foreach_set("co", ((rest + delta) * .001).ravel())
    control[name] = 0.
    control.id_properties_ui(name).update(min=0., max=1., default=0.)
    curve = key.driver_add("value")
    curve.keyframe_points.clear()
    var = curve.driver.variables.new()
    var.name = "pressure"
    var.targets[0].id = rig
    var.targets[0].data_path = control.path_from_id() + f'["{name}"]'
    curve.driver.expression = "pressure"
    control[name] = 1.
    update(rig)


def even_waist(base, target):
    # The seat sculpt flares out across the right side of the belt. Interpolate
    # the opposite rim's displacement in rest space, preserving its carved edge.
    x, y, z = base.T
    opposite = (z > 59) & (x > 9)
    mirror = np.array([-1, 1, 1])
    reflected = base[opposite] * mirror
    delta = target - base
    blend = ramp(y, -3, 0) * ramp(abs(x), 9, 10.7) * ramp(z, 58.85, 59)
    for i in np.flatnonzero((x < -9) & (z > 59) & (blend > 0)):
        distance = np.linalg.norm(reflected - base[i], axis=1)
        shift = np.average(delta[opposite] * mirror, axis=0, weights=np.exp(-distance**2 / 1.5))
        target[i] += (shift - delta[i]) * blend[i]


def fit_seat(scene, rig, reference):
    pose = rig.pose.bones
    pelvis = pose["CTRL_Pelvis"]
    update(rig)
    for name in ("Body", "Skirt"):
        obj = scene.objects[name]
        ref = reference[name]
        target = evaluated(obj)
        xyz = positions(obj) * 1000
        z = xyz[:len(ref), 2]
        mask = ramp(z, 62, 59.6) if name == "Body" else np.ones_like(z)
        if name == "Body":
            # Shoulder refinement preserves the original prefix. Interpolate
            # the same hip fold onto new vertices in the transition region.
            for i in np.flatnonzero(xyz[len(ref):, 2] < 62) + len(ref):
                d = np.linalg.norm(xyz[:len(ref)] - xyz[i], axis=1)
                ids = np.argpartition(d, 4)[:4]
                target[i] += np.average((ref[ids] - target[ids]) * mask[ids, None], axis=0, weights=1/(.01+d[ids])**2)
        target[:len(ref)] += (ref - target[:len(ref)]) * mask[:, None]
        if name == "Skirt":
            even_waist(xyz, target)
        corrective(obj, rig, "SeatFold" + name, target, pelvis)


def orient(rig, side, shoulder, swing, wrist, yaw, pitch, roll):
    sign = SIDES[side]
    pose = rig.pose.bones
    upper = pose["CTRL_UpperArm_" + side]
    upper.rotation_euler = (0, radians(sign * shoulder), radians(-sign * swing))
    update(rig)
    elbow = pose["CTRL_Forearm_" + side]
    bone = pose["Forearm_" + side].bone
    axis = (bone.tail_local - bone.head_local).normalized()
    direction = Vector((sign * wrist[0], wrist[1], wrist[2])) * .001 - elbow.head

    flat = Matrix.Rotation(-sign * radians(90), 3, "Z")
    rotation = (flat @ axis).rotation_difference(direction.normalized()).to_matrix() @ flat
    elbow.rotation_euler = (upper.matrix.to_3x3().inverted() @ rotation).to_euler()
    update(rig)
    pose["CTRL_Cuff_" + side].rotation_euler.x = -pose["MCH_Cuff_" + side].rotation_euler.x
    pose["CTRL_Flare_" + side].location = -pose["MCH_Flare_" + side].location
    hand = pose["CTRL_Hand_" + side]
    palm = (Matrix.Rotation(-sign * radians(90 + yaw), 3, "Z") @
            Matrix.Rotation(sign * radians(pitch), 3, "Y") @ Matrix.Rotation(radians(roll), 3, "X"))
    hand.rotation_euler = (rotation.inverted() @ palm).to_euler()
    update(rig)


def press(scene, rig, side):
    obj = scene.objects["Sleeve_" + side]
    x, y, z = (positions(obj) * 1000).T
    u = abs(x)
    t = ramp(u, 23, 37)
    lower = ramp(z, 69, 58)
    # Leave the upper seam alone. Flatten the two lips around the wrist
    # and let the excess fabric hang over the outside of the support.
    dy = (y + 1.7) * .05 + 1.5 * lower + 1.0 + .36 * ramp(y, -3, -7)
    dz = np.maximum(0, 66.74 + .11 * (u - 35) - z) * .92 - np.maximum(0, z - 71.55) * .82
    dz -= .63 * ramp(y, .3, 3.7) * lower
    rot = rig.pose.bones["Forearm_" + side]
    rotation = np.array((rot.matrix @ rot.bone.matrix_local.inverted()).to_3x3())
    offset = np.stack((np.zeros_like(x), dy, dz), axis=1) @ rotation.T
    target = evaluated(obj) + offset * t[:, None]
    # The rail supports the inner fold. The free edge droops past its side.
    width = abs(target[:, 0])
    height = target[:, 2]
    rail = ramp(width, 12.5, 14) * ramp(width, 20.5, 18.6)
    height += rail * ramp(height, 31.8, 30.5) * (29.96 - height) * .69
    height -= .78 * ramp(width, 20.5, 24) * ramp(height, 34, 30)
    corrective(obj, rig, "Pressure", target, rig.pose.bones["CTRL_Cuff_" + side])


def supported(scene, rig, dims, reference=None):
    from characters.queen.bind_study import transforms, LOADS

    pose = rig.pose.bones
    load = LOADS["seat"]
    pelvis = pose["CTRL_Pelvis"]
    pelvis.location = transforms(dims, load)["Pelvis"].translation + Vector((0, -.00155, .0011))
    for side in SIDES:
        pose["CTRL_Thigh_" + side].rotation_euler.x = -radians(load[4])
        pose["CTRL_Shin_" + side].rotation_euler.x = radians(load[4])
    if reference is not None:
        fit_seat(scene, rig, reference)
    else:
        pelvis["SeatFoldBody"] = pelvis["SeatFoldSkirt"] = 1.
    orient(rig, "L", 76, -30, (17.25, -3, 30.86), -14, 38, -35)
    orient(rig, "R", 68, 44, (11, -9, 24.67), 19, 10, -22)
    left, right = pose["CTRL_Hand_L"], pose["CTRL_Hand_R"]
    left["Grip"], left["Thumb"] = .245, -.285
    left["Little"], left["Ring"] = .07, .04
    right["Grip"], right["Thumb"] = .09, -.35
    right["Little"], right["Ring"], right["Index"], right["Middle"] = .026, .028, -.006, .003
    pose["CTRL_Thumb_01_R"].rotation_euler.x = -.174
    update(rig)
    for side in SIDES:
        if reference is not None:
            press(scene, rig, side)
        else:
            pose["CTRL_Cuff_" + side]["Pressure"] = 1.
    update(rig)


def install(scene, rig, dims, reference):
    supported(scene, rig, dims, reference)
    for bone in rig.pose.bones:
        if bone.name.startswith("CTRL_"):
            bone.matrix_basis = Matrix.Identity(4)
            for key in ("SeatFoldBody", "SeatFoldSkirt", "Pressure", "Grip", "Thumb", "Little", "Ring",
                        "Index", "Middle"):
                if key in bone:
                    bone[key] = 0.
    update(rig)
