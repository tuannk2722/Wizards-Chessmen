"""Inspect the saved, evaluated Blender action, including occluded joins."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from grip_queen import OUT, grip
from review_camera import review_camera
from runtime_queen import open_scene


def review(tag):
    scene = open_scene(OUT / (tag + "-grip.blend"))
    cam = review_camera(scene, 400)
    for obj in scene.objects:
        obj.color = (
            (0.19, 0.5, 0.53, 1)
            if obj.name in (*grip.PROPS, "ThroneMesh")
            else (0.86, 0.67, 0.41, 1)
        )

    def shot(f, deg, scale, center, elev=0.18, bare=False):
        scene.frame_set(int(f), subframe=f % 1)
        for obj in scene.objects:
            if obj.name in (*grip.PROPS, "ThroneMesh"):
                obj.hide_render = obj.matrix_world.translation.z < -0.1
        for n in ("Veil", "Sleeve_L", "Sleeve_R", "Drape", "Skirt", "Fold", "Crown"):
            scene.objects[n].hide_render = bare
        a = math.radians(deg)
        c = Vector(center) * 0.001
        cam.location = c + Vector((math.sin(a), -math.cos(a), elev)) * 0.23
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale * 0.001
        scene.render.filepath = str(OUT / f"b-{tag}-{f}-{deg}-{scale}.png")
        bpy.ops.render.render(write_still=True)

    for f in (48, 72, 96, 120, 144, 168, 192, 216, 240):
        shot(f, 25, 17, (13, -20, 55))
    for i in range(7):
        start = grip.STUDY + 1 + i * (grip.LENGTH + 1)
        for deg in (55, -65):
            shot(start + 60, deg, 18, (10 if i == 6 else 13, -20, 54))
        if i < 3:
            # Look along the rod and across the thumb and index pads.
            for t in (35, 39, 48, 60, 68, 88, 95):
                center = grip.placement(list(grip.PROPS)[i], t)
                shot(start + t, -58, 13, center, 0.12)
                shot(start + t, 180, 13, center, 3.27)
            for deg in (0, 45, 90, -90, 180):
                shot(start + 60, deg, 115, (0, -16, 47))
    for i in (1, 2, 3, 5, 6):
        start = grip.STUDY + 1 + i * (grip.LENGTH + 1)
        for t in (25, 32, 39, 47, 88, 96, 101):
            shot(start + t, 55, 25, (11 if i == 6 else 14, -17, 54))
    for t in (38.75, 39.25, 57.75, 58.25, 78.75, 79.25, 92.75, 93.25):
        shot(grip.STUDY + 1 + 6 * (grip.LENGTH + 1) + t, -90, 28, (0, -17, 54))
    for f in (0, 1004, 1030, 1051, 1078, 1110):
        for deg in (0, 45, 90, -90, 180):
            shot(f, deg, 115, (0, -16, 47))
        shot(f, 90, 60, (0, -10, 55), 0.15, True)
    shot(0, 0, 65, (0, 0, 30), -6)
    shot(1051, 45, 40, (10, -13, 53), -1)
    for t in (25, 39, 50, 60, 79, 88, 98):
        f = scene.timeline_markers["Throne"].frame + t
        shot(f, 0, 34, (0, -19, 53), 0)
        for side, sign in grip.SIDES.items():
            thumb = scene.objects["ARM_Queen"].pose.bones["Thumb_02_" + side]
            shot(f, -98 * sign, 16, thumb.head * 1000, 0.57)


review(sys.argv[-1])
