"""Exercise the reopened Queen rig via animator controls. Never save these poses."""
from math import radians

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from characters.queen import bind_study as study
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.validation.bind import contacts


def apply_load(rig, bones, load):
    pose = rig.pose.bones
    target = study.transforms(bones, load)
    shoulder, elbow, wrist, roll, hip, twist = map(radians, load)
    pose["CTRL_Pelvis"].location = target["Pelvis"].translation
    for side, sign in study.SIDES.items():
        pose["CTRL_UpperArm_" + side].rotation_euler = (roll, sign * shoulder, 0)
        pose["CTRL_Forearm_" + side].rotation_euler = (0, 0, -sign * elbow)
        pose["CTRL_Thigh_" + side].rotation_euler = (-hip, 0, 0)
        pose["CTRL_Shin_" + side].rotation_euler = (hip, 0, 0)
        pose["CTRL_Hand_" + side].rotation_euler = (
            target["Forearm_" + side].inverted() @ target["Hand_" + side]).to_euler()
    bpy.context.view_layer.update()
    for name, transform in target.items():
        bone = pose[name]
        np.testing.assert_allclose(bone.matrix, transform @ bone.bone.matrix_local,
                                   atol=1e-5, err_msg=name)


def check_ik(rig, inspect):
    pose = rig.pose.bones
    results = {}
    for side, sign in study.SIDES.items():
        for limb, joint, delta in [("Hand", "Forearm", (-sign * .004, -.005, .001)),
                                   ("Foot", "Shin", (0, -.003, .004))]:
            name = limb + "_" + side
            target = pose["CTRL_IK_" + name]
            target["IK"] = 1.
            for amount in (0., .3, .6, 1.):
                target.location = tuple(amount * x for x in delta)
                inspect("IK_" + name, amount)
            joint_bone = pose[joint + "_" + side]
            distance = (joint_bone.tail - target.head).length * 1000
            if distance > .01 or (pose[name].head - joint_bone.tail).length > .00001:
                raise ValueError(f"IK missed {name} by {distance} mm")
            results[name] = distance
            target["IK"] = 0.
            target.location = (0, 0, 0)
            rig.update_tag()
    bpy.context.view_layer.update()
    return results


def verify(scene, bones):
    rig = scene.objects["ARM_Queen"]
    pose = rig.pose.bones
    if rig.animation_data.action or any(not d.driver.is_valid for d in rig.animation_data.drivers):
        raise ValueError("Unexpected action or invalid driver")
    if any(not c.is_valid for b in pose for c in b.constraints):
        raise ValueError("Invalid constraint")
    objs = {o.name: o for o in scene.objects if o.type == "MESH"}
    faces = {}
    for name, obj in objs.items():
        obj.data.calc_loop_triangles()
        faces[name] = values(obj.data.loop_triangles, "vertices", 3)
        for v in obj.data.vertices:
            if not 1 <= len(v.groups) <= 4 or abs(sum(g.weight for g in v.groups) - 1) > 1e-5:
                raise ValueError(f"Invalid weights in {name}")
    result = dict(tests=[], failures=[], controls=sum(
        b.name.startswith("CTRL_") for b in pose), deformation=sum(b.bone.use_deform for b in pose))

    def inspect(name, step):
        rig.update_tag()
        bpy.context.view_layer.update()
        graph = bpy.context.evaluated_depsgraph_get()
        points = {n: positions(o.evaluated_get(graph)) * 1000 for n, o in objs.items()}
        if name == "horizontal":
            for n, obj in objs.items():
                np.testing.assert_allclose(points[n], positions(obj) * 1000, atol=.001)
        hits = contacts(points, faces)
        result["tests"].append([name, step])
        if hits:
            result["failures"].append([name, step, {k: len(v) for k, v in hits.items()}])

    for name, step, load in study.samples(6):
        if step == 0 and result["tests"]:
            continue
        apply_load(rig, bones, load)
        inspect(name, step)
    apply_load(rig, bones, study.LOADS["horizontal"])
    result["ikErrorMm"] = check_ik(rig, inspect)
    for name in ("Head", "Neck", "Spine", "Chest", "Shoulder_L", "Shoulder_R"):
        control = pose["CTRL_" + name]
        for angle in (.2, -.2):
            control.rotation_euler.z = angle
            inspect(name, angle)
        control.rotation_euler.z = 0
    rest = positions(objs["Body"]) * 1000
    x, y, z = rest.T
    face = (abs(x) < 5) & (y < -9) & (z > 71.5)
    if not face.any() or not np.any(face & (z < 74)):
        raise ValueError("Missing chin")
    for name in ("Head", "Neck"):
        control = pose["CTRL_" + name]
        for angles in [(0, .42, 0), (0, -.42, 0), (0, radians(30), 0), (0, radians(-30), 0),
                       (.18, 0, 0), (-.18, 0, 0),
                       (0, 0, .38), (0, 0, -.38)]:
            control.rotation_euler = angles
            inspect(name, angles)
            head = pose["Head"]
            matrix = np.array(head.matrix @ head.bone.matrix_local.inverted())
            expected = rest[face] @ matrix[:3, :3].T + matrix[:3, 3] * 1000
            graph = bpy.context.evaluated_depsgraph_get()
            actual = positions(objs["Body"].evaluated_get(graph))[face] * 1000
            np.testing.assert_allclose(actual, expected, atol=.001)
        control.rotation_euler = (0, 0, 0)
    for amount in (.1, .25, .45, .65, .8, .9, 1.):
        for side in study.SIDES:
            hand = pose["CTRL_Hand_" + side]
            hand["Grip"], hand["Oppose"] = amount, amount
        inspect("grip", amount)
    for side in study.SIDES:
        for digit in ("Thumb", "Index", "Middle", "Ring", "Little"):
            tip = pose[digit + "_03_" + side]
            if (tip.tail - tip.bone.tail_local).length < .0001:
                raise ValueError(f"No motion in {tip.name}")
    return result


def verify_support(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    points, faces = {}, {}
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            faces[obj.name] = values(obj.data.loop_triangles, "vertices", 3)
            points[obj.name] = positions(obj.evaluated_get(graph)) * 1000
    hits = contacts(points, faces)
    if hits:
        raise ValueError({k: len(v) for k, v in hits.items()})
    result = {}
    body = scene.objects["Body"]
    x, y, _ = (positions(body) * 1000).T
    for side, surface in (("L", "ThroneMesh"), ("R", "Skirt")):
        tree = BVHTree.FromPolygons(points[surface].tolist(), faces[surface].tolist(), all_triangles=True)
        u = study.SIDES[side] * x
        # A fingertip alone can touch while the palm is still hovering.
        palm = points["Body"][(u > 40) & (u < 45.5) & (y > -5)]
        sleeve = "Sleeve_" + side
        rim = points[sleeve][abs(positions(scene.objects[sleeve])[:, 0]) > .032]
        regions = {"Palm": palm, "Sleeve": rim}
        if side == "R":
            for digit in ("Thumb", "Index", "Middle", "Ring", "Little"):
                group = body.vertex_groups[digit + "_03_R"]
                indices = [v.index for v in body.data.vertices
                           if any(g.group == group.index and g.weight > .3 for g in v.groups)]
                regions[digit] = points["Body"][indices]
        for part, coords in regions.items():
            gap = min(tree.find_nearest(point)[3] for point in coords)
            if gap > .15:
                raise ValueError((part, side, surface, gap))
            result[part + "_" + side] = dict(surface=surface, clearanceMm=gap)
    return result
