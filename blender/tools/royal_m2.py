"""Isolated VIS-03 review. Bake each Front/4A layer with the approved Knight tools."""

import json
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import motion_king
import runtime_king
import runtime_knight
import runtime_queen
from characters.king import drape, garments, motion
from characters.knight import atlas
from characters.queen import master, posture
from pipeline.export.motion import export_skinned
from pipeline.geometry.inspect_mesh import positions, triangle_indices, values
from pipeline.geometry.reduction import check_closed, collapse
from pipeline.rigging.skin import check_weights
from pipeline.sources import ASSETS, ROOT, digest, verify
from pipeline.sources import master as scan
from rig_king import open_scene as open_king

# Original 6C scenes. The King study authors its own actions on 4B.
LIBRARY = {
    "queen": "ae5d3344bd95e2930d3dd3a1d78b58751369ef433a24c8f94846f3887bdfa21c",
    "king": "08343689b39bb8d83c594a56eda908fba9c32ba191e8c7768ac93c9fa6b679b7",
}


def reduce_queen(scene):
    rig = runtime_queen.bind(scene)
    bpy.ops.object.mode_set(mode="OBJECT")
    runtime_queen.replace(scene, 40)
    for name, budget in {"Body": 21000, "Crown": 5400, "Veil": 4000}.items():
        runtime_queen.reduce_mesh(scene.objects[name], budget)
    master.extend(rig)


def tailor(scene, source):
    spec = json.loads(source.with_name("character.json").read_text(encoding="utf8"))
    with bpy.data.libraries.load(str(scan(spec["source"]))) as (_, data):
        data.objects = ["king_body.sleeveL", "king_body.sleeveR"]
    for obj in data.objects:
        scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    for (side, sign), obj in zip(motion.SIDES.items(), data.objects, strict=True):
        xyz, _ = garments.sleeve(obj, sign, m2=True)
        mesh = scene.objects["Sleeve_" + side].data
        mesh.vertices.foreach_set("co", (xyz * 0.001).astype(np.float32).ravel())
        mesh.update()
        bpy.data.objects.remove(obj, do_unlink=True)


def reduce_king(scene):
    rig = scene.objects["ARM_King"]
    bpy.ops.object.mode_set(mode="OBJECT")
    for name in ("Robe", "Sleeve_L", "Sleeve_R"):
        runtime_king.garment(
            scene.objects[name], rig, (24, 68) if name == "Robe" else (32, 36)
        )
    for name, budget in {
        "Body": 14500,
        "Crown": 4900,
        "HairBeard": 7500,
        "Cloak": 9000,
        "Tunic": 2000,
        "Belt": 800,
    }.items():
        collapse(scene.objects[name], budget, sole=0.00035 if name == "Body" else None)
        scene.objects[name].data.set_sharp_from_angle(angle=1.22)


def bake(piece, dest, source):
    dest.mkdir(parents=True)
    if piece == "queen":
        scene = runtime_queen.open_scene(source)
    else:
        rig = verify(
            source.with_name("rig.blend"), motion_king.LOCKS["characters/king"]
        )
        scene = open_king(rig)
        verify(source, scene.objects["ARM_King"]["source_sha256"])
        tailor(scene, source)
        source = dest / "tailored.blend"
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
    names = sorted(o.name for o in scene.objects if o.type == "MESH")
    samples = {}
    for name in names:
        xyz = positions(scene.objects[name]) * 1000
        samples[name] = xyz[:: max(1, len(xyz) // 60000)]
    if piece == "queen":
        reduce_queen(scene)
    else:
        reduce_king(scene)
    parts = [scene.objects[n] for n in names]
    for obj in parts:
        check_closed(obj)
        check_weights(obj)
        for uv in list(obj.data.uv_layers):
            obj.data.uv_layers.remove(uv)
    bpy.ops.object.select_all(action="DESELECT")
    # Blender cannot link the high-resolution meshes from the open file.
    bpy.ops.wm.save_as_mainfile(filepath=str(dest / "reduced.blend"), compress=True)
    report = atlas.bake(parts, source, dest, {n: n for n in names})
    uv = []
    for obj in parts:
        mesh = obj.data
        check_weights(obj)
        check_closed(obj)
        uv.append(
            values(mesh.uv_layers.active.data, "uv", 2, np.float32).reshape(-1, 3, 2)
        )
        faces = triangle_indices(mesh)
        tree = BVHTree.FromPolygons(
            (positions(obj) * 1000).tolist(), faces.tolist(), all_triangles=True
        )
        distances = [tree.find_nearest(v)[3] for v in samples[obj.name]]
        report[obj.name].update(
            triangles=len(faces), p99mm=float(np.percentile(distances, 99))
        )
        if not report[obj.name]["samples"]:
            raise ValueError(obj.name)
    if atlas.folded(np.concatenate(uv).astype(float)):
        raise ValueError("Cross-layer UV overlap")
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = scene.objects["ARM_" + piece.title()]
    (posture if piece == "queen" else drape).setup(scene)
    path = dest / "surface.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    info = {"layers": report, "source": digest(source), "surface": digest(path)}
    (dest / "uv.json").write_text(json.dumps(info, indent=2))


def transfer(obj, mesh, rig):
    # The approved rig and its actions stay in place. Reconnect the same
    # shape channels to the reduced meshes (drivers on Queen, actions on King).
    old = obj.data
    keys = mesh.shape_keys
    if old.shape_keys or keys:
        if old.shape_keys.key_blocks.keys() != keys.key_blocks.keys():
            raise ValueError("Corrective mismatch: " + obj.name)
        anim = old.shape_keys.animation_data
        if anim and anim.action:
            data = keys.animation_data_create()
            data.action = anim.action
            data.action_slot = anim.action_slot
        if anim and anim.drivers:
            if len(keys.animation_data.drivers) != len(anim.drivers):
                raise ValueError(obj.name)
            for curve in keys.animation_data.drivers:
                for variable in curve.driver.variables:
                    variable.targets[0].id = rig
    obj.data = mesh
    bpy.data.meshes.remove(old)
    mesh.name = obj.name
    check_weights(obj)
    if any(g.name not in rig.data.bones for g in obj.vertex_groups):
        raise ValueError("Unknown bone: " + obj.name)


def king_actions(dest):
    scene, rig = motion_king.prepare()
    groups = {
        name: []
        for name in ("Walk", "TurnLeft", "TurnRight", "Posture", "Handle", "Idle")
    }
    for _, name, pose in motion.samples(rig, m2=True):
        if name in groups:
            groups[name].append(pose)
    channels = sorted(
        set().union(*(p.channels for poses in groups.values() for p in poses))
    )
    ranges = {}
    frame = 0
    for name, poses in groups.items():
        scene.timeline_markers.new(name, frame=frame)
        ranges[name] = [frame, frame + len(poses) - 1]
        for pose in poses:
            motion.apply(rig, pose, channels, frame)
            frame += 1
    for name in motion_king.PROPS:
        obj = scene.objects[name]
        start, end = ranges["Posture" if name == motion_king.PROPS[0] else "Handle"]
        for f, hide in [(0, True), (start, False), (end + 1, True)]:
            for prop in ("hide_render", "hide_viewport"):
                setattr(obj, prop, hide)
                obj.keyframe_insert(data_path=prop, frame=f)
    scene.frame_end = frame - 1
    scene.render.fps = 30
    scene.frame_set(0)
    scene.name = "King_M2"
    bpy.ops.wm.save_as_mainfile(filepath=str(dest / "actions.blend"), compress=True)
    return ranges


def apply_standing_pose(glb, stage):
    """Use the first Walk sample as glTF defaults, preserving inverse binds and BIN."""
    import struct

    def read(path):
        data = path.read_bytes()
        end = 20 + int.from_bytes(data[12:16], "little")
        return json.loads(data[20:end]), data[end:]

    doc, binary = read(glb)
    source, samples = read(stage)
    nodes = {n["name"]: n for n in doc["nodes"]}
    (animation,) = source["animations"]
    for channel in animation["channels"]:
        target = channel["target"]
        name = source["nodes"][target["node"]]["name"]
        path = target["path"]
        sampler = animation["samplers"][channel["sampler"]]
        acc = source["accessors"][sampler["output"]]
        view = source["bufferViews"][acc["bufferView"]]
        if acc["componentType"] != 5126 or "sparse" in acc or "byteStride" in view:
            raise ValueError(name)
        node = nodes[name]
        if path == "weights":
            node = doc["meshes"][node["mesh"]]
            width = len(node["weights"])
        else:
            width = 4 if path == "rotation" else 3
        offset = 8 + view.get("byteOffset", 0) + acc.get("byteOffset", 0)
        node[path] = struct.unpack_from(f"<{width}f", samples, offset)
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    glb.write_bytes(
        b"glTF"
        + struct.pack("<III", 2, 20 + len(header) + len(binary), len(header))
        + b"JSON"
        + header
        + binary
    )


def package(piece, dest, author):
    info = json.loads((dest / "uv.json").read_text())
    surface = verify(dest / "surface.blend", info["surface"])
    path = dest / "preview.blend"
    glb = dest / "model.glb"
    if path.exists() or glb.exists():
        raise FileExistsError(dest)
    if piece == "king":
        info["ranges"] = king_actions(dest)
        author = dest / "actions.blend"
    scene = runtime_queen.open_scene(author)
    bpy.ops.object.mode_set(mode="OBJECT")
    rig = scene.objects["ARM_" + piece.title()]
    names = list(info["layers"])
    with bpy.data.libraries.load(str(surface)) as (_, data):
        data.meshes = names.copy()
    for name, mesh in zip(names, data.meshes, strict=True):
        transfer(scene.objects[name], mesh, rig)
    bpy.data.orphans_purge(do_recursive=True)
    if piece == "king":
        # Keep props and sampled motion out of the standalone character GLB.
        stage = dest / "stage.glb"
        bpy.ops.wm.save_as_mainfile(filepath=str(dest / "stage.blend"), compress=True)
        motion_king.bake(scene, ["Robe", "Cloak"], stage)
        info["stage"] = digest(stage)
        scene = runtime_queen.open_scene(dest / "stage.blend")
        rig = scene.objects["ARM_King"]
    # The Knight shader builder assigns all meshes in the current scene.
    # Restore the original props on this copy, and exclude them from the GLB.
    other = {
        o: list(o.data.materials)
        for o in scene.objects
        if o.type == "MESH" and o.name not in names
    }
    for name in ("Ivory", "Crimson"):
        if name in bpy.data.materials:
            bpy.data.materials[name].name = "Original_" + name
    runtime_knight.finish(dest)
    for obj, materials in other.items():
        obj.data.materials.clear()
        for mat in materials:
            obj.data.materials.append(mat)
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    scene.frame_set(90 if piece == "queen" else 0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    scene = runtime_queen.open_scene(path)
    bpy.ops.object.select_all(action="DESELECT")
    rig = scene.objects["ARM_" + piece.title()]
    rig.data.pose_position = "REST"
    for name in names:
        obj = scene.objects[name]
        keys = obj.data.shape_keys
        if keys:
            keys.animation_data_clear()
            for key in keys.key_blocks:
                key.value = 0
        obj.select_set(True)
    rig.select_set(True)
    scene.objects[piece.title() + "Root"].select_set(True)
    if piece == "queen":
        for name in ("ThroneRoot", "Grip_L", "Grip_R"):
            scene.objects[name].select_set(True)
    export_skinned(
        filepath=str(glb),
        export_format="GLB",
        use_selection=True,
        export_def_bones=True,
        export_animations=False,
        export_morph=True,
        export_armature_object_remove=True,
        export_tangents=True,
    )
    runtime_knight.variants(glb)
    if piece == "king":
        apply_standing_pose(glb, stage)
    info.update(
        author=digest(author),
        glb=digest(glb),
        blend=digest(path),
        textures={p.name: digest(p) for p in (dest / "textures").glob("*.png")},
    )
    (dest / "preview.json").write_text(json.dumps(info, indent=2))


def review(piece, dest, author):
    from math import cos, radians, sin

    from mathutils import Vector
    from review_camera import review_camera

    folder = dest / "blender"
    folder.mkdir(exist_ok=True)
    meta = json.loads((dest / "preview.json").read_text())
    path = verify(dest / "preview.blend", meta["blend"])
    queen = piece == "queen"
    if not queen:
        author = verify(dest / "actions.blend", meta["author"])
    frames = (
        [0, 48, 82, 90, 105, 120, 210, 302, 348, 528, 850, 869, 932, 993, 1025, 1323]
        if queen
        else [0, 18, 46, 74, 88, 120, 166, 256, 301, 338, 399, 460, 497, 498, 558, 618]
    )

    def poses(scene):
        rig = scene.objects["ARM_" + piece.title()]
        rows = []
        for f in frames:
            scene.frame_set(f)
            matrices = [
                np.asarray(b.matrix).ravel()
                for b in rig.pose.bones
                if b.bone.use_deform
            ]
            shapes = [
                k.value
                for name in meta["layers"]
                if (keys := scene.objects[name].data.shape_keys)
                for k in list(keys.key_blocks)[1:]
            ]
            rows.append(np.r_[np.concatenate(matrices), shapes])
        return np.array(rows)

    def render(scene, before):
        cam = review_camera(scene, 384)
        scene.render.engine = "CYCLES"
        scene.cycles.samples = 5
        scene.cycles.max_bounces = 2
        scene.cycles.use_denoising = True
        scene.render.film_transparent = False
        scene.world = bpy.data.worlds.new("Studio")
        scene.world.color = (0.09, 0.125, 0.14)
        if "Floor" in scene.objects:
            scene.objects["Floor"].hide_render = True
        for loc, power in [((-0.11, -0.16, 0.2), 1.5), ((0.16, 0.08, 0.16), 1.15)]:
            light = bpy.data.lights.new("Softbox", "AREA")
            light.size = 0.14
            light.energy = power
            lamp = bpy.data.objects.new("Softbox", light)
            scene.collection.objects.link(lamp)
            lamp.location = loc
            lamp.rotation_euler = (
                (Vector((0, 0, 0.046)) - lamp.location)
                .to_track_quat("-Z", "Y")
                .to_euler()
            )
        rig = scene.objects["ARM_" + piece.title()]
        angles = [0, "face"] if before else [0, "face", 45, 90, 180, 270, "red", "step"]
        details = {
            "cuff": (0, 315),
            "swing": (25, 300),
            "turn-l": (166, 30),
            "turn-r": (256, 255),
            "rest": (301, 315),
            "release": (319, 315),
            "return": (479, 315),
            "grip": (498, 315),
            "lift": (558, 315),
            "lower": (602, 315),
            "lining": (0, 270),
        }
        if not queen and not before:
            angles.extend(details)
        for angle in angles:
            frame = 90 if queen else 0
            if angle == "step":
                frame = 348 if queen else 46
                if queen:
                    scene.objects["ThroneMesh"].hide_render = True
            if angle in details:
                frame, angle_deg = details[angle]
            scene.frame_set(frame)
            face = angle in ("face", "red")
            target = (
                rig.matrix_world @ rig.pose.bones["Head" if face else "Pelvis"].head
            )
            if face:
                target.z += 0.009
            else:
                target.z = 0.051
            if angle in details:
                target = rig.matrix_world @ rig.pose.bones["Forearm_R"].tail
                target.z += 0.004
            else:
                angle_deg = -20 if face else 315 if angle == "step" else angle
            yaw = radians(angle_deg)
            axis = Vector((sin(yaw), -cos(yaw), 0.105))
            if angle == "lining":
                axis.z = -1.65
            cam.location = target + axis * 0.25
            cam.rotation_euler = (-axis).to_track_quat("-Z", "Y").to_euler()
            cam.data.ortho_scale = 0.048 if face or angle in details else 0.122
            if not before:
                for name in meta["layers"]:
                    scene.objects[name].data.materials[0] = bpy.data.materials[
                        "Crimson" if angle == "red" else "Ivory"
                    ]
            scene.render.filepath = str(
                folder / (("base-" if before else "") + str(angle) + ".png")
            )
            bpy.ops.render.render(write_still=True)

    scene = runtime_queen.open_scene(author)
    reference = poses(scene)
    render(scene, True)
    scene = runtime_queen.open_scene(path)
    delta = float(np.abs(reference - poses(scene)).max())
    print("Pose delta", delta, flush=True)
    if not delta < 1e-6:
        raise ValueError("Pose changed")
    render(scene, False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(
        filepath=str(verify(dest / "model.glb", meta["glb"])), disable_bone_shape=True
    )
    restored = {
        o.data.name: len(triangle_indices(o.data))
        for o in bpy.context.scene.objects
        if o.type == "MESH"
    }
    if restored != {n: v["triangles"] for n, v in meta["layers"].items()}:
        raise ValueError(restored)
    (folder / "checks.json").write_text(
        json.dumps({"frames": frames, "maxDelta": delta, "import": restored}, indent=2)
    )


if __name__ == "__main__":
    take, piece, mode = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch("[a-z][a-z0-9-]{0,30}", take) or piece not in LIBRARY:
        raise ValueError("Invalid take or piece")
    dest = ROOT / "artifacts/royal-m2" / take / piece
    source = ASSETS / "characters" / piece / "model.blend"
    author = verify(source.with_name("animation.blend"), LIBRARY[piece])
    if mode == "uv":
        bake(piece, dest, source)
    elif mode == "pack":
        package(piece, dest, author)
    elif mode == "throne" and piece == "queen":
        from props.throne import attach_throne

        bpy.ops.wm.read_factory_settings(use_empty=True)
        attach_throne(bpy.context.scene)
        obj = bpy.context.scene.objects["ThroneMesh"]
        obj.parent = None
        obj.select_set(True)
        path = dest / "throne.glb"
        if path.exists():
            raise FileExistsError(path)
        bpy.ops.export_scene.gltf(
            filepath=str(path),
            use_selection=True,
            export_tangents=True,
            export_animations=False,
        )
    elif mode == "review":
        review(piece, dest, author)
    else:
        raise ValueError(mode)
