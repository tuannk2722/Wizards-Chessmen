"""Reopen the exported pawn and chips, check contact, bake editable review actions."""

import json
import math

import bpy
from mathutils import Quaternion, Vector
from mathutils.bvhtree import BVHTree
from pipeline.sources import digest
from review_camera import review_camera


def key(obj, values, index):
    x, y, z, qx, qy, qz, qw = values
    obj.location = Vector((x, -z, y)) * 0.001
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = Quaternion((qw, qx, -qz, qy))
    obj.keyframe_insert("location", frame=index)
    obj.keyframe_insert("rotation_quaternion", frame=index)


def visible(obj, frame, show):
    obj.hide_render = obj.hide_viewport = not show
    for path in ["hide_render", "hide_viewport"]:
        obj.keyframe_insert(path, frame=frame)


def frame(scene, cam, folder, name, direction, point, span):
    cam.data.ortho_scale = span
    cam.location = Vector(point) + Vector(direction)
    cam.rotation_euler = (-Vector(direction)).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(folder / (name + ".png"))
    bpy.ops.render.render(write_still=True)


def review(dest, out):
    manifest = json.loads((out / "manifest.json").read_bytes())
    assert digest(out / "motion.json") == manifest["motion"]
    data = json.loads((out / "motion.json").read_bytes())
    take = data["takes"]["pawn"]
    clip = data["clip"]
    folder = out / "blender"
    folder.mkdir()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    for name, path in [
        ("pawn", dest / "pawn.glb"),
        ("chips", dest / "fracture/chips.glb"),
    ]:
        assert digest(path) == manifest["files"][name]["sha256"]
        bpy.ops.import_scene.gltf(filepath=str(path))
    pawn = scene.objects["Pawn"]
    other = pawn.copy()
    other.data = pawn.data.copy()
    scene.collection.objects.link(other)
    other.location = (-0.035, 0.035, 0)
    other.name = "Target"
    other.data.materials[0] = bpy.data.materials["Crimson"]
    bpy.data.materials["Fresh"].node_tree.nodes["Principled BSDF"].inputs[
        "Base Color"
    ].default_value = (0.39, 0.066, 0.055, 1)
    other.color = (0.42, 0.045, 0.052, 1)
    pawn.color = (0.88, 0.72, 0.48, 1)
    scene.render.fps = 60
    scene.frame_start = 0
    scene.frame_end = clip["end"] * 2
    impact = clip["impact"] * 2
    for name in ["launch", "apex", "impact", "land"]:
        scene.timeline_markers.new(name.title(), frame=clip[name] * 2)
    for index, values in enumerate(take["frames"]):
        key(pawn, values, index)
    pawn.animation_data.action.name = clip["name"]
    visible(other, 0, True)
    visible(other, impact, False)
    for name, tracks in take["fragments"].items():
        chip = scene.objects[name]
        skin = chip.data.materials[0]
        if skin.name.startswith("Ivory"):
            chip.data.materials[0] = bpy.data.materials["Crimson"]
        chip.color = other.color
        visible(chip, 0, False)
        visible(chip, impact, True)
        visible(chip, 158, False)
        for index, values in enumerate(tracks):
            key(chip, values, index + impact)
            if index + impact >= 142:
                t = min(1, (index + impact - 142) / 16)
                chip.scale = (1 - t * t * (3 - 2 * t),) * 3
                chip.keyframe_insert("scale", frame=index + impact)
    for action in bpy.data.actions:
        for layer in action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for point in curve.keyframe_points:
                            point.interpolation = (
                                "CONSTANT"
                                if curve.data_path.startswith("hide")
                                else "LINEAR"
                            )

    # Test the real crown vertex against the underside, and every pre-impact
    # sample against the whole second mesh, independently of the proxy.
    pts = [v.co.copy() for v in pawn.data.vertices]
    faces = [tuple(f.vertices) for f in pawn.data.polygons]
    stationary = [v + other.location for v in pts]
    top = max(stationary, key=lambda v: v.z)
    fixed = BVHTree.FromPolygons(stationary, faces, all_triangles=True)
    gaps = {}
    foot = []
    for i in range(scene.frame_end + 1):
        scene.frame_set(i)
        m = pawn.matrix_world.copy()
        vertices = [m @ p for p in pts]
        bottom = min(v.z for v in vertices) * 1000
        foot.append(bottom)
        if i <= impact + 2:
            tree = BVHTree.FromPolygons(vertices, faces, all_triangles=True)
            if i < impact and tree.overlap(fixed):
                raise ValueError(f"Early contact {i}")
            if i >= impact - 2:
                gaps[i] = tree.find_nearest(top)[3] * 1000
    print("Contact", gaps, "Base", min(foot), max(foot), flush=True)
    assert gaps[impact] < 0.01 and gaps[impact - 1] > 1
    assert min(foot) > -0.005 and max(map(abs, foot[:47])) < 0.005
    assert abs(max(foot) - take["peak"]) < 0.005
    assert (pawn.location - other.location).length < 1e-6
    (folder / "contacts.json").write_text(
        json.dumps({"gaps": gaps, "base": foot}, indent=2)
    )

    scene.world = bpy.data.worlds.new("Pawn")
    scene.world.color = (0.033, 0.054, 0.047)
    scene.view_settings.view_transform = "Standard"
    cam = review_camera(scene, 420)
    scene.display.shading.studio_light = "paint.sl"
    bpy.ops.mesh.primitive_plane_add(size=0.56)
    bpy.context.object.color = (0.12, 0.16, 0.15, 1)
    scene.frame_set(0)
    for angle in [0, 90, 180, 270, 35, 395]:
        a = math.radians(angle)
        close = angle == 395
        frame(
            scene,
            cam,
            folder,
            "pawn-" + str(angle),
            (math.sin(a), -math.cos(a), 0.3),
            (0.035, -0.035, 0.059 * (0.76 if close else 0.5)),
            0.059 * (0.48 if close else 1.2),
        )
    land = clip["land"] * 2
    assert max(map(abs, foot[land:])) < 0.005
    assert all(a > b for a, b in zip(foot[impact:land], foot[impact + 1 : land + 1]))
    samples = {0, 36, 46, 60, 76, 93, 94, 96, 100, 104, 112, 116, 146, 168}
    for i in sorted(samples.union(range(impact - 2, land + 1))):
        scene.frame_set(i)
        frame(
            scene,
            cam,
            folder,
            "pose-" + str(i),
            (-0.52, -1, 0.32),
            (0, 0, 0.076),
            0.211,
        )
        if impact - 2 <= i <= impact + 4:
            frame(
                scene,
                cam,
                folder,
                "hit-" + str(i),
                (-0.7, -1, 0.08),
                (-0.035, 0.035, 0.059),
                0.055,
            )
    scene.frame_set(0)
    bpy.ops.object.select_all(action="DESELECT")
    pawn.select_set(True)
    bpy.context.view_layer.objects.active = pawn
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.shading.color_type = "OBJECT"
            space.clip_start = 0.001
            space.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / "PAWN_ATK_01.blend"))
    bpy.ops.export_scene.gltf(
        filepath=str(folder / "PAWN_ATK_01.glb"),
        use_selection=True,
        export_tangents=True,
        export_skins=False,
        export_animations=True,
        export_force_sampling=True,
        export_animation_mode="ACTIONS",
    )
