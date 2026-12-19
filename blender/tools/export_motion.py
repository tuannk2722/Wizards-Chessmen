"""Bake only deformation bones and verify every imported QA frame."""
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motion_queen import OUT, PARTS, SOURCE, digest, evaluate, open_scene
from pipeline.geometry.inspect_mesh import positions


def export_motion(scene, rows, morphs):
    scene.frame_set(0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    # In glTF the skin follows its joints, not the mesh node's parent.
    # Keep QueenRoot above the skeleton only. Work on the unsaved export copy.
    extra = ("ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R") if morphs else ()
    for name in ("QueenRoot", "ARM_Queen", *PARTS, *extra):
        obj = scene.objects[name]
        if name in PARTS:
            armature, = (m for m in obj.modifiers if m.type == "ARMATURE")
            if armature.object != scene.objects["ARM_Queen"] or obj.parent != armature.object:
                raise ValueError(f"Unexpected skin binding: {name}")
            obj.parent = None
            if morphs:
                # Replace rig-local drivers on this copy with sampled weights.
                keys = obj.data.shape_keys
                base, corrective = keys.key_blocks
                keys.animation_data_clear()
                for frame, weights in enumerate(morphs):
                    corrective.value = weights[name]
                    corrective.keyframe_insert(data_path="value", frame=frame)
            else:
                obj.shape_key_clear()
        obj.select_set(True)
    path = OUT / "motion.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_yup=True, export_tangents=True, export_animations=True,
                              export_morph=True, export_morph_animation=True,
                              export_animation_mode="SCENE", export_force_sampling=True,
                              export_anim_scene_split_object=False,
                              export_frame_range=True, export_armature_object_remove=True,
                              export_def_bones=True, export_optimize_animation_size=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path))
    # The importer can create an Empty sharing the name of a morph mesh.
    if morphs:
        for name in PARTS:
            mesh, = (o for o in scene.objects if o.type == "MESH" and o.data.name == name)
            if mesh != scene.objects[name]:
                scene.objects[name].name = name + "_parent"
                mesh.name = name
    for frame, bounds in enumerate(rows):
        scene.frame_set(frame)
        pts = evaluate(scene)
        if morphs:
            pts["ThroneMesh"] = positions(scene.objects["ThroneMesh"]) * 1000
            for name in PARTS:
                key = scene.objects[name].data.shape_keys.key_blocks[1]
                np.testing.assert_allclose(key.value, morphs[frame][name], atol=.0001)
        for name, xyz in pts.items():
            np.testing.assert_allclose([xyz.min(0), xyz.max(0)], bounds[name], atol=.005,
                                       err_msg=f"GLB {name} frame {frame}")
    return digest(path)


posture = "--" in sys.argv and sys.argv[sys.argv.index("--") + 1:] == ["--posture"]
if posture:
    from posture_queen import OUT, SEATED, THRONE
report = json.loads((OUT / "motion.json").read_text(encoding="utf-8"))
path = OUT / "motion.blend"
if posture and (report["throne"] != digest(THRONE) or report["master"] != digest(SOURCE)
                or len(report["morphs"]) != len(report["frames"])):
    raise ValueError("Run the posture check first")
if report["failures"] or report["source"] != digest(SEATED if posture else SOURCE) or report["blend"] != digest(path):
    raise ValueError("Run the mobility check first")
report["glb"] = export_motion(open_scene(path), report["frames"], report.get("morphs"))
(OUT / "export.json").write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
