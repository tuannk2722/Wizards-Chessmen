"""Render the saved model in isolation. No changes are written to the scene."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ASSETS, REPORTS

name = sys.argv[sys.argv.index("--") + 1]
path = ASSETS / "characters" / name / "model.blend"
bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (.055, .075, .09)
camera = bpy.data.objects.new("CAM_Review", bpy.data.cameras.new("Review"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.clip_start = .001
points = [obj.matrix_world @ Vector(p) for obj in scene.objects if obj.type == "MESH" for p in obj.bound_box]
lo = Vector(tuple(map(min, zip(*points))))
hi = Vector(tuple(map(max, zip(*points))))
target = (lo + hi) / 2
camera.data.ortho_scale = 1.24 * max(hi - lo)
for pos, energy in [((-.18, -.23, .25), 5), ((.15, -.14, .08), 1.4), ((.06, .09, .18), 3)]:
    light = bpy.data.lights.new("Softbox", "AREA")
    light.energy = energy * .18
    light.size = .12
    obj = bpy.data.objects.new("Softbox", light)
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
REPORTS.mkdir(parents=True, exist_ok=True)
for angle in (0, 135):
    a = math.radians(angle)
    camera.location = target + Vector((math.sin(a), -math.cos(a), .10)) * .3
    camera.rotation_euler = (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = str(REPORTS / f"{name}-{angle}.png")
    bpy.ops.render.render(write_still=True)
