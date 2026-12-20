"""Inspect saved Blender poses, close-ups and subframes on both turns."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lift_queen import OUT, grip, lift
from runtime_queen import open_scene, standing


def review(tag):
    scene = open_scene(OUT / (tag + "-lift.blend"))
    scene.render.engine = "BLENDER_WORKBENCH"
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "OBJECT"
    shading.show_cavity = True
    shading.cavity_type = "WORLD"
    scene.display.render_aa = "8"
    scene.render.resolution_x = scene.render.resolution_y = 440
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    cam = bpy.data.objects.new("Review", bpy.data.cameras.new("Review"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    cam.data.clip_start = 0.001
    bones = scene.objects["ARM_Queen"].pose.bones
    chair = scene.objects["ThroneRoot"]
    for name in standing.PARTS:
        scene.objects[name].color = (0.86, 0.67, 0.41, 1)
    scene.objects["ThroneMesh"].color = (0.19, 0.5, 0.53, 1)

    def shot(f, deg, mode="full"):
        scene.frame_set(int(f), subframe=f % 1)
        scene.objects["ThroneMesh"].hide_render = mode in ("cuff", "bare", "arms")
        for n in standing.PARTS:
            scene.objects[n].hide_render = n not in ("Body", "Crown") and mode in (
                "bare",
                "arms",
            )
        a = math.radians(deg)
        size, elev = {
            "full": (115, 0.18),
            "bare": (115, 0.18),
            "hands": (38, 0.06),
            "L": (17, 0.52),
            "R": (17, 0.52),
            "cuff": (40, -0.65),
            "cheek": (34, 0.06),
            "arms": (47, -0.32),
            "bottom": (58, -8),
            "hem": (64, -0.18),
        }[mode]
        c = chair.location.copy() * 0.4
        c.z = 0.047
        if mode in ("hands", "cuff"):
            c = (bones["Hand_L"].head + bones["Hand_R"].head) / 2
        if mode in grip.SIDES:
            c = bones["Thumb_02_" + mode].head.copy()
        if mode == "cheek":
            c = bones["Head"].head.copy()
            c.z += 0.005
        if mode == "arms":
            c = bones["Chest"].head.copy()
            c.z = 0.061
        if mode in ("bottom", "hem"):
            c = Vector((0, 0, 0.005 if mode == "bottom" else 0.018))
        cam.location = c + Vector((math.sin(a), -math.cos(a), elev)) * 0.23
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(OUT / f"b-{tag}-{f}-{deg}-{mode}.png")
        bpy.ops.render.render(write_still=True)

    for start, end in lift.CLIPS.values():
        for t in (0, 39, 60, 86, 120, 154, 178, 212, 240):
            f = start + t
            for a in (0, 45, 90, -90, 180):
                shot(f, a)
            shot(f, 45, "bare")
        for t in (
            38.75,
            47,
            60,
            62.25,
            74,
            86,
            101,
            120,
            143,
            158,
            168,
            177.75,
            178,
            186,
            200,
            212.25,
            218,
        ):
            f = start + t
            scene.frame_set(int(f), subframe=f % 1)
            front = round(math.degrees(chair.rotation_quaternion.to_euler().z))
            shot(f, front, "hands")
            if t in (74, 86, 120, 158, 168):
                shot(f, front, "arms")
            if t in (47, 60, 86, 120, 158, 178, 186, 200):
                shot(f, front, "cuff")
                shot(f, front - 90, "cheek")
                for side, sign in grip.SIDES.items():
                    shot(f, front - 98 * sign, side)
            if t in (60, 86, 120, 158, 177.75):
                shot(f, front, "bottom")
                shot(f, front + 90, "hem")


review(sys.argv[-1])
