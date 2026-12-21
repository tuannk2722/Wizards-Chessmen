"""Matched workbench pictures of the source and three runtime studies."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from review_camera import review_camera
from runtime_queen import OUT, SOURCE, bind, exercise, open_scene


def render(tag, clip):
    if tag == "master":
        scene = open_scene(SOURCE)
        bind(scene)
    else:
        scene = open_scene(OUT / f"{tag}.blend")
    exercise(scene, clip)
    cam = review_camera(scene, 400, (0.86, 0.67, 0.41))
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


args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
if args not in ([], ["--approved"]):
    raise ValueError("Expected --approved or no arguments")
for tag in (("master", 20) if args else ("master", 10, 20, 40)):
    for clip in ("arm", "seat"):
        render(tag, clip)
