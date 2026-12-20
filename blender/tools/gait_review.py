"""Inspect the saved QA actions with a fixed world heading and a moving target."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gait_queen import OUT, open_scene, standing


def review(tag):
    scene = open_scene(OUT / (tag + "-gait.blend"))
    scene.render.engine = "BLENDER_WORKBENCH"
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "SINGLE"
    shading.single_color = (0.86, 0.67, 0.41)
    shading.show_cavity = True
    shading.cavity_type = "WORLD"
    scene.display.render_aa = "8"
    scene.render.resolution_x = scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.data.clip_start = 0.001
    bones = scene.objects["ARM_Queen"].pose.bones

    def shot(f, deg, mode="full"):
        scene.frame_set(int(f), subframe=f % 1)
        for n in standing.PARTS:
            scene.objects[n].hide_render = n != "Body" and mode in ("legs", "bare")
        a = math.radians(deg)
        size, z, elev = {
            "full": (116, 47, 0.12),
            "bare": (116, 47, 0.12),
            "legs": (62, 24, 0.08),
            "hem": (52, 13, -0.26),
            "bottom": (55, 5, -9),
            "cuff": (38, 48, -1.9),
            "veil": (40, 76, 0.06),
        }[mode]
        c = bones["Pelvis"].head.copy()
        c.z = z * 0.001
        if mode == "cuff":
            c = bones["Hand_L"].head.copy()
        cam.location = c + Vector((math.sin(a), -math.cos(a), elev)) * 0.23
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(OUT / f"b-{tag}-{f}-{deg}-{mode}.png")
        bpy.ops.render.render(write_still=True)

    for f in (0, 39, 60, 120, 158, 210, 248, 300):
        for deg in (0, 45, 90, -90, 180):
            shot(f, deg)
        shot(f, 45, "bare")
        shot(f, 0, "bottom")
        shot(f, 25, "cuff")
    for f in (223, 227, 233, 240, 260, 272):
        shot(f, -90, "veil")
    for f in (18, 33, 60):
        shot(f, 45, "hem")
        shot(f, 45, "legs")
    for start, step, angle in ((39, 3.5, 90), (150, 4, 45), (240, 4, -45)):
        for i in range(-2, 7):
            f = start + step * i
            shot(f, angle, "legs")
            shot(f, angle, "hem")


review(sys.argv[-1])
