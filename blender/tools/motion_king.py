"""Build, reopen and bake the 4C study from the approved 4B scene."""

import json
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.king import drape, motion
from pipeline.sources import ASSETS, REPORTS, digest
from rig_king import KING, open_scene

OUT = REPORTS / "king-4c"
LOCKS = {
    "characters/king": "a83e9e13a6fd4d58ecee9c6235e777db91e15690a8ede1ccef0292c330637664",
    "props/king_throne": "b4b43239f238bb4dcefc9039d868e358b10ee8e132d2987fa66c2a337b1d35bd",
    "props/sword": "9dfc33bb8f6803eab74ada164b2d9c2f83db95a401df45eb44423f25a04bd62d",
    "props/scabbard": "7ac38bad6f3a52ea33fea474b17bbafbfa289e6c672d5175cb21c29bd2f6416f",
}
PROPS = ("KingThroneMesh", "SwordMesh", "ScabbardMesh")


def prepare(simplify=None):
    for name, sha in LOCKS.items():
        if (
            digest(
                ASSETS
                / name
                / ("rig.blend" if name.startswith("characters") else "model.blend")
            )
            != sha
        ):
            raise ValueError("Review changed input " + name)
    scene = open_scene(KING / "rig.blend")
    bpy.ops.object.mode_set(mode="OBJECT")
    rig = scene.objects["ARM_King"]
    scene.render.fps = 30
    scene.frame_start = 0
    scene.frame_end = max(e for _, e in motion.CLIPS.values())
    if simplify:
        simplify(scene)
    drape.setup(scene)
    group = bpy.data.collections.new("COL_Props")
    scene.collection.children.link(group)
    for key in ("king_throne", "sword", "scabbard"):
        path = ASSETS / "props" / key
        spec = json.loads((path / "prop.json").read_text(encoding="utf8"))
        with bpy.data.libraries.load(str(path / "model.blend")) as (_, data):
            data.objects = [spec["name"]]
        (obj,) = data.objects
        obj.parent = None
        group.objects.link(obj)
        obj.matrix_world = Matrix.Identity(4)
        if key == "king_throne":
            obj.location.y = motion.THRONE_Y * 0.001
            continue
        origin = Vector(spec["centeredOriginMm"])
        if key == "sword":
            hilt = origin
        # Axis along the knuckle row. Keep the 4A sword/scabbard assembly.
        turn = Matrix.Rotation(1.5707963267948966, 4, "X")
        socket = scene.objects["Socket_Palm_R"]
        center = Vector(motion.HANDLE_CENTER) * 0.001
        obj.parent = socket
        obj.matrix_basis = (
            socket.matrix_world.inverted()
            @ Matrix.Translation(center)
            @ turn
            @ Matrix.Translation((origin - hilt) * 0.001)
            @ Matrix.Rotation(spec["centeredRotationX"], 4, "X")
        )
    bpy.context.view_layer.update()
    return scene, rig


def animate(scene, rig):
    poses = list(motion.samples(rig))
    keys = sorted(set().union(*(p.channels for _, _, p in poses)))
    for name, (start, end) in motion.CLIPS.items():
        scene.timeline_markers.new(name, frame=start)
    for name in PROPS:
        obj = scene.objects[name]
        start, end = motion.CLIPS["Posture" if name == PROPS[0] else "Handle"]
        for frame, hide in [(0, True), (start, False), (end + 1, True)]:
            for path in ("hide_render", "hide_viewport"):
                setattr(obj, path, hide)
                obj.keyframe_insert(data_path=path, frame=frame)
    for frame, name, p in poses:
        motion.apply(rig, p, keys, frame)
    rig.animation_data.action.name = "AN_King_Motion"
    scene.name = "King_4C"
    scene.frame_set(0)
    scene.frame_preview_start, scene.frame_preview_end = motion.CLIPS["Idle"]
    scene.use_preview_range = True
    return poses


# Full range sampled at 30 fps. Include both sides of every cut in the
# round-trip check, plus weight transfers and joint extremes.
def checkpoints():
    frames = {f for pair in motion.CLIPS.values() for f in pair}
    return sorted(
        frames
        | {
            45,
            107,
            133,
            183,
            259,
            285,
            342,
            377,
            413,
            463,
            470,
            475,
            480,
            484,
            488,
            496,
            504,
            529,
            580,
            585,
            592,
            601,
            676,
            808,
            900,
            970,
            1000,
            1020,
        }
        | set(range(642, 935, 8))
    )


def measurements(scene, parts, frame):
    from pipeline.geometry.inspect_mesh import positions

    scene.frame_set(frame)
    graph = bpy.context.evaluated_depsgraph_get()
    row = {}
    for name in parts:
        obj = scene.objects[name].evaluated_get(graph)
        points = positions(obj) * 1000
        row[name] = [points.min(0).tolist(), points.max(0).tolist()]
    for name in PROPS:
        if (name == PROPS[0] and 437 <= frame <= 633) or (
            name != PROPS[0] and frame >= 935
        ):
            row[name] = [list(v) for v in scene.objects[name].matrix_world]
    return row


def bake(scene, parts, path):
    scene.use_preview_range = False
    scene.frame_set(0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    for name in PROPS:
        obj = scene.objects[name]
        obj.animation_data_clear()
        obj.hide_viewport = obj.hide_render = False
    bpy.context.view_layer.update()
    for name in ("KingRoot", "ARM_King", "Socket_Palm_R", *parts, *PROPS):
        obj = scene.objects[name]
        if name in parts:
            obj.parent = None
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_skins=True,
        export_def_bones=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_force_sampling=True,
        export_frame_range=True,
        export_morph=True,
        export_morph_animation=True,
        export_armature_object_remove=True,
        export_optimize_animation_size=True,
    )


def check_import(path, parts, rows):
    import numpy as np

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path), disable_bone_shape=True)
    for name in parts:
        if scene.objects[name].type != "MESH":
            (obj,) = (
                o for o in scene.objects if o.type == "MESH" and o.data.name == name
            )
            scene.objects[name].name = name + "_parent"
            obj.name = name
    maximum = 0.0
    for frame, expected in rows.items():
        row = measurements(scene, parts, frame)
        for key, val in expected.items():
            limit = 0.005 if key in parts else 0.00001
            np.testing.assert_allclose(
                row[key], val, rtol=0, atol=limit, err_msg=f"{frame} {key}"
            )
            if key in parts:
                maximum = max(
                    maximum, float(np.max(np.abs(np.subtract(row[key], val))))
                )
    return maximum


def build(out=OUT, simplify=None, props=None):
    out.mkdir(parents=True, exist_ok=True)
    scene, rig = prepare(simplify)
    if props:
        props(scene)
    parts = sorted(
        o.name for o in scene.objects if o.type == "MESH" and o.name not in PROPS
    )
    poses = animate(scene, rig)
    if simplify:
        scene.name = f"King_4D_{out.name}"
    print("Keyed", len(poses), flush=True)
    blend = out / "motion.pending.blend"
    bpy.context.preferences.filepaths.save_version = 0
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.overlay.show_overlays = False
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rows = {f: measurements(scene, parts, f) for f in checkpoints()}
    rig = scene.objects["ARM_King"]
    errors = []
    for f, _, p in poses:
        if p.feet and f in rows:
            scene.frame_set(f)
            for side, (target, _, _) in p.feet.items():
                errors.append(
                    (rig.pose.bones["Foot_" + side].head * 1000 - target).length
                )
    if max(errors) > 0.002:
        raise ValueError(max(errors))
    print("Verified", len(rows), max(errors), flush=True)
    path = out / "motion.pending.glb"
    report = {
        "clips": motion.CLIPS,
        "frames": rows,
        "inputs": LOCKS,
        "blender": bpy.app.version_string,
        "feetMm": max(errors),
        "parts": parts,
    }
    draft = out / "motion.pending.json"
    draft.write_text(json.dumps(report), encoding="utf8")
    bake(scene, parts, path)
    report.update(
        importMm=check_import(path, parts, rows),
        sha256=digest(path),
        blend=digest(blend),
    )
    draft.write_text(json.dumps(report), encoding="utf8")
    for asset in [blend, path, draft]:
        asset.replace(out / ("motion" + asset.suffix))
    print("Verified import", report["importMm"], flush=True)


if __name__ == "__main__":
    build()
