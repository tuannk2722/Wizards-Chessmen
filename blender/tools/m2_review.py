"""Render the return in Blender before comparing with the browser."""

import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector

take = sys.argv[-1]
assert re.fullmatch(r"[\w-]+", take)
out = Path(__file__).resolve().parents[2] / "artifacts/m2" / take / "recovery"
bpy.ops.wm.open_mainfile(filepath=str(out / "return.blend"))
sc = bpy.context.scene
cam = sc.camera
sc.render.resolution_x = sc.render.resolution_y = 420
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = "JPEG"
sc.display.render_aa = "5"
folder = out / "views"
folder.mkdir()
for name, off in {
    "right": (1, 0, 0.12),
    "diag": (0.8, -1, 0.62),
    "front": (0, -1, 0.12),
    "back": (0, 1, 0.12),
    "left": (-1, 0, 0.12),
    "hands": (-0.5, 1, 0.4),
    "feet": (-0.15, -1, 0.22),
}.items():
    for part in ("Skirt", "Fold", "Drape", "ThroneMesh"):
        sc.objects[part].hide_render = name == "feet"
    for f in [114, 127, 138, 148, 154]:
        sc.frame_set(f)
        center = Vector((0, -0.021, 0.046))
        cam.data.ortho_scale = 0.19
        if name == "feet":
            center.z = 0.022
            cam.data.ortho_scale = 0.064
        if name == "hands":
            bones = sc.objects["ARM_Queen"].pose.bones
            center = (bones["Hand_L"].head + bones["Hand_R"].head) * 0.5
            cam.data.ortho_scale = 0.072
        v = Vector(off)
        cam.location = center + v.normalized() * 0.35
        cam.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(folder / f"{name}{f}.jpg")
        bpy.ops.render.render(write_still=True)
