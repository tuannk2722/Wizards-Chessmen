"""Body and contact checks, arm review and GLB round trip."""

import bpy
import numpy as np

from .front_skin import bind_arms


def verify_body(points, faces):
    """Reject disconnected anatomy, closed hems and blind cuffs before export."""
    from mathutils.bvhtree import BVHTree

    def surface(name):
        return BVHTree.FromPolygons(
            points[name].tolist(), faces[name].tolist(), all_triangles=True
        )

    body = surface("Body")
    skirt = surface("Skirt")
    for side, sign in [("L", 1), ("R", -1)]:
        start = (sign * 6, 0, -1)
        sole = body.ray_cast(start, (0, 0, 1))[0]
        if sole is None or abs(sole.z) > 0.03:
            raise ValueError(f"Missing grounded sole {side}")
        if skirt.ray_cast(start, (0, 0, 1), 50)[0] is not None:
            raise ValueError(f"Blocked hem {side}")
        sleeve = surface("Sleeve_" + side)
        origin = (sign * 20.6, -4.1, 43.6)
        direction = (-sign * 0.44, 0.35, 1)
        if sleeve.ray_cast(origin, direction, 13)[0] is not None:
            raise ValueError(f"Blocked cuff {side}")
        if body.ray_cast((sign * 16, -12, 55), (0, 1, 0), 18)[0] is None:
            raise ValueError(f"Missing forearm {side}")


ARM_PARTS = ("Body", "Veil", "Sleeve_L", "Sleeve_R")


def posed(frame):
    from pipeline.geometry.inspect_mesh import positions

    scene = bpy.context.scene
    scene.frame_set(frame)
    graph = bpy.context.evaluated_depsgraph_get()
    return {
        n: positions(scene.objects[n].evaluated_get(graph)) * 1000 for n in ARM_PARTS
    }


def check_motion(pts, faces, zones):
    from pipeline.validation.bind import contacts

    region = {}
    for name in (*ARM_PARTS, "Skirt", "Fold", "Drape"):
        t = faces[name]
        x, _, z = pts[name][t].mean(axis=1).T
        region[name] = t[(z < 76) & (z > 31) & (abs(x) > 5)]
    samples = {}
    for frame in (
        0,
        10,
        21,
        32,
        34,
        48,
        56,
        70,
        72,
        87,
        94,
        99,
        107,
        116,
        125,
        135,
        146,
        150,
    ):
        moving = posed(frame)
        if frame in (0, 72, 150):
            for name, xyz in moving.items():
                np.testing.assert_allclose(xyz, pts[name], rtol=0, atol=0.0001)
        if frame in (34, 107):
            for name in ("Sleeve_L", "Sleeve_R"):
                if np.linalg.norm(moving[name] - pts[name], axis=1).max() < 6:
                    raise ValueError(f"Static {name} at {frame}")
        coords = {n: moving.get(n, pts[n]) for n in region}
        for key, hits in contacts(coords, region).items():
            parts = key.split("/")
            if not moving.keys() & set(parts):
                continue
            a = parts[0]
            centers = coords[a][region[a][np.array(hits)[:, 0]]].mean(axis=1)
            if tuple(sorted(parts)) not in zones or centers[:, 2].min() < 60:
                raise ValueError(f"Exposed contact {key} at {frame}")
        samples[frame] = {n: xyz[faces[n][::83]] for n, xyz in moving.items()}
    bpy.context.scene.frame_set(0)
    return samples


def preview_settings():
    from mathutils import Vector

    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = 0.0001
                space.overlay.show_overlays = False
                space.shading.color_type = "MATERIAL"
                view = space.region_3d
                view.view_perspective = "ORTHO"
                view.view_location = (0, 0, 0.05)
                view.view_distance = 0.16
                view.view_rotation = Vector((0, 1, 0)).to_track_quat("-Z", "Y")


def join_limits():
    # Limits in mm for buried joins, excluding exposed surfaces and free edges.
    zones = {
        ("Body", "Crown"): (84, 90),
        ("Body", "Skirt"): (62, 74),
        ("Body", "Veil"): (74, 90),
        ("Crown", "Veil"): (86, 90),
        ("Skirt", "Veil"): (65, 90),
        ("Drape", "Skirt"): (7, 63),
        ("Fold", "Skirt"): (19, 62),
    }
    for side in ("L", "R"):
        sleeve = "Sleeve_" + side
        zones["Body", sleeve] = (62, 69)
        zones["Skirt", sleeve] = (61, 70)
        zones[sleeve, "Veil"] = (64, 71)
    return zones


def review(out):
    """Rebuild the standing pose and arm exercise, independently of the 3A rig."""
    from pipeline.geometry.inspect_mesh import positions, values
    from pipeline.sources import digest
    from pipeline.validation.bind import contacts

    from .standing import build

    bind_arms(build())
    preview_settings()
    bpy.context.preferences.filepaths.save_version = 0
    blend = out / "standing.pending.blend"
    glb = out / "standing.pending.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    pts, faces = {}, {}
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.data.calc_loop_triangles()
            pts[obj.name] = positions(obj) * 1000
            faces[obj.name] = values(obj.data.loop_triangles, "vertices", 3)
    verify_body(pts, faces)
    zones = join_limits()
    pairs = contacts(pts, faces)
    for key, hits in pairs.items():
        parts = key.split("/")
        zone = zones.get(tuple(sorted(parts)))
        if not zone:
            raise ValueError(f"Unexpected intersection {key}")
        name = parts[0]
        centers = pts[name][faces[name][np.array(hits)[:, 0]]].mean(axis=1)
        if parts[0] == "Body" and parts[1] == "Skirt":
            at_shoulder = (abs(centers[:, 0]) > 7.5) & (centers[:, 2] < 69)
            at_collar = (abs(centers[:, 0]) < 5.5) & (centers[:, 2] > 71)
            if not np.all(at_shoulder | at_collar):
                raise ValueError("Body outside the armholes or collar")
        if centers[:, 2].min() < zone[0] or centers[:, 2].max() > zone[1]:
            raise ValueError(f"Contact outside join {key}")
    if {tuple(sorted(k.split("/"))) for k in pairs} != zones.keys():
        raise ValueError("Detached part")
    samples = check_motion(pts, faces, zones)
    scene = bpy.context.scene
    frames, fps = scene.frame_end + 1, scene.render.fps
    from pipeline.export.motion import export_skinned

    export_skinned(
        filepath=str(glb),
        export_format="GLB",
        export_animations=True,
        export_animation_mode="SCENE",
        export_force_sampling=True,
        export_anim_scene_split_object=False,
        export_frame_range=True,
        export_armature_object_remove=True,
        export_def_bones=True,
        export_optimize_animation_size=False,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = fps
    bpy.ops.import_scene.gltf(filepath=str(glb), disable_bone_shape=True)
    imported = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    if imported.keys() != pts.keys():
        raise ValueError("Standing GLB lost parts")
    corners = {}
    for name, obj in imported.items():
        obj.data.calc_loop_triangles()
        triangles = values(obj.data.loop_triangles, "vertices", 3)
        np.testing.assert_allclose(
            positions(obj)[triangles] * 1000,
            pts[name][faces[name]],
            atol=0.0001,
            rtol=0,
        )
        corners[name] = triangles[::83]
    for frame, expected in samples.items():
        for name, xyz in posed(frame).items():
            np.testing.assert_allclose(
                xyz[corners[name]],
                expected[name],
                atol=0.005,
                rtol=0,
                err_msg=f"{name} {frame}",
            )
    result = {
        "armFrames": frames,
        "armFps": fps,
        "armSamples": list(samples),
        "standing": digest(blend),
        "standingGlb": digest(glb),
        "standingTriangles": sum(len(f) for f in faces.values()),
        "standingContacts": {k: len(v) for k, v in pairs.items()},
    }
    blend.replace(out / "standing.blend")
    glb.replace(out / "standing.glb")
    return result
