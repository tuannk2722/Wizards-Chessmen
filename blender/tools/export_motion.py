"""Bake only deformation bones and verify every imported QA frame."""
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motion_queen import OUT, PARTS, SOURCE, digest, evaluate, open_scene


def export_motion(scene, rows):
    scene.frame_set(0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    # In glTF the skin follows its joints, not the mesh node's parent.
    # Keep QueenRoot above the skeleton only. Work on the unsaved export copy.
    for name in ("QueenRoot", "ARM_Queen", *PARTS):
        obj = scene.objects[name]
        if name in PARTS:
            armature, = (m for m in obj.modifiers if m.type == "ARMATURE")
            if armature.object != scene.objects["ARM_Queen"] or obj.parent != armature.object:
                raise ValueError(f"Unexpected skin binding: {name}")
            obj.parent = None
            obj.shape_key_clear()
        obj.select_set(True)
    path = OUT / "motion.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_yup=True, export_tangents=True, export_animations=True,
                              export_animation_mode="SCENE", export_force_sampling=True,
                              export_frame_range=True, export_armature_object_remove=True,
                              export_def_bones=True, export_optimize_animation_size=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path))
    for frame, bounds in enumerate(rows):
        scene.frame_set(frame)
        for name, xyz in evaluate(scene).items():
            np.testing.assert_allclose([xyz.min(0), xyz.max(0)], bounds[name], atol=.005,
                                       err_msg=f"GLB {name} frame {frame}")
    return digest(path)


report = json.loads((OUT / "motion.json").read_text(encoding="utf-8"))
path = OUT / "motion.blend"
if report["failures"] or report["source"] != digest(SOURCE) or report["blend"] != digest(path):
    raise ValueError("Run the mobility check first")
report["glb"] = export_motion(open_scene(path), report["frames"])
(OUT / "export.json").write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
