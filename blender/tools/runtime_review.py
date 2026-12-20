"""Matched workbench pictures of the source and three runtime studies."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from runtime_queen import OUT, SOURCE, bind, exercise, open_scene


def render(tag, clip):
    if tag == "master":
        scene = open_scene(SOURCE)
        bind(scene)
    else:
        scene = open_scene(OUT / f"{tag}.blend")
    exercise(scene, clip)
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "SINGLE"
    scene.display.shading.single_color = (0.86, 0.67, 0.41)
    scene.display.shading.show_cavity = True
    scene.display.shading.cavity_type = "WORLD"
    scene.display.render_aa = "8"
    scene.render.resolution_x = scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.data.clip_start = 0.001
    shots = (
        [
            (0, 0),
            (0, 45),
            (25, -90),
            (52, 90),
            (92, 180),
            (146, 90),
            (177, -90),
            (196, 45),
        ]
        if clip == "seat"
        else [
            (0, 0),
            (32, 45),
            (72, 90),
            (107, 0),
            (107, -90),
            (107, 90),
            (107, 180),
            (130, 45),
            (150, 0),
        ]
    )
    for frame, degrees in shots:
        scene.frame_set(frame)
        angle = math.radians(degrees)
        close = frame == 107
        target = Vector((0, -0.009, 0.054 if close else 0.047))
        cam.location = target + Vector((math.sin(angle), -math.cos(angle), 0.09)) * 0.23
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = 0.059 if close else 0.109
        scene.render.filepath = str(OUT / f"b-{tag}-{clip}-{frame}-{degrees}.png")
        bpy.ops.render.render(write_still=True)


for tag in ("master", 10, 20, 40):
    for clip in ("arm", "seat"):
        render(tag, clip)
