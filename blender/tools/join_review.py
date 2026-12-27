"""5D. Compare saved Blender motion against approved poses at the same framing."""

import json
import sys
from math import cos, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from join_motion import OUT, STAND, TURN_END, WALK_END
from pipeline.sources import ASSETS, REPORTS, verify
from review_camera import review_camera

VIEWS = {
    0: [0, 45],
    37: [-90, 90],
    69: [45],
    90: [90],
    92: [0, -90, 90, 45, 180],
    94: [90],
    138: [-90, 45],
    210: [90],
    212: [0, -90, 90, 45, 180],
    214: [90],
    250: [0, 45, 180],
    299: [0],
    301: [0, 45, -90, 90, 180],
    303: [0],
    316: [45],
}
CLOSE = {37, 69, 90, 92, 94, 138, 210, 212, 214, 250, 299, 301, 303}


def reference(name, f):
    if name == "king":
        source = (
            437 + f
            if f <= STAND
            else (
                634 + f - STAND if f <= WALK_END else 755 + min(f, TURN_END) - WALK_END
            )
        )
        return "king-4d/20/motion.glb", source
    if f <= STAND:
        return "queen-runtime/20-seat.glb", f
    return "queen-gait/20-gait.glb", f - STAND if f <= WALK_END else 121 + min(
        f, TURN_END
    ) - WALK_END


def review(name):
    dst = OUT / ("blender-" + name)
    dst.mkdir(exist_ok=True)
    spec = json.loads((OUT / (name + ".json")).read_text())
    locks = json.loads(
        (
            ASSETS
            / "characters"
            / name
            / ("runtime-3b5.json" if name == "queen" else "runtime-4d.json")
        ).read_text()
    )["sha256"]
    if name == "queen":
        locks.update(json.loads((ASSETS / "characters/queen/studies.json").read_text()))
    for before in (False, True):
        loaded = None
        for f, angles in VIEWS.items():
            if before:
                ref, t = reference(name, f)
                path = REPORTS / ref
            else:
                path, t = OUT / (name + ".blend"), f
            if loaded != path:
                if before:
                    verify(path, locks[path.name])
                    bpy.ops.wm.read_factory_settings(use_empty=True)
                    scene = bpy.context.scene
                    scene.render.fps = 30
                    bpy.ops.import_scene.gltf(
                        filepath=str(path), disable_bone_shape=True
                    )
                else:
                    verify(path, spec["blend"])
                    bpy.ops.wm.open_mainfile(
                        filepath=str(path), load_ui=False, use_scripts=False
                    )
                    scene = bpy.context.scene
                rig = next(o for o in scene.objects if o.type == "ARMATURE")
                camera = review_camera(scene, 320, (0.85, 0.64, 0.4))
                scene.display.render_aa = "5"
                loaded = path
            scene.frame_set(t)
            pelvis = rig.matrix_world @ rig.pose.bones["Pelvis"].head

            for a in [*angles, *([None] if f in CLOSE else [])]:
                close = a is None
                if close:
                    a = 90 if f <= 250 else 0
                for obj in scene.objects:
                    if obj.type == "MESH":
                        obj.hide_render = (
                            obj.name in ("ScabbardMesh", "SwordMesh")
                            or ("ThroneMesh" in obj.name and f > STAND)
                            or (
                                close and obj.name != "Body" and obj.data.name != "Body"
                            )
                        )
                center = Vector((0, pelvis.y, 0.009 if close else 0.05))
                angle = radians(a)
                camera.location = (
                    center
                    + Vector((sin(angle), -cos(angle), -0.3 if close else 0.12)) * 0.3
                )
                camera.rotation_euler = (
                    (center - camera.location).to_track_quat("-Z", "Y").to_euler()
                )
                camera.data.ortho_scale = 0.048 if close else 0.125
                tag = "before" if before else "after"
                suffix = "foot" if close else str(a)
                scene.render.filepath = str(dst / f"{tag}-{f}-{suffix}.png")
                bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    review(sys.argv[-1])
