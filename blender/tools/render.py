"""Render the saved model in isolation. No changes are written to the scene."""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ASSETS, REPORTS

args = sys.argv[sys.argv.index("--") + 1 :]
name = args[0]
study = len(args) == 3 and args[:2] == ["queen", "--study"] and args[2] in ("T", "A")
master = args == ["queen", "--master"]
support = args == ["queen", "--support"]
motion = args == ["queen", "--motion"]
posture = args == ["queen", "--posture"]
if len(args) != 1 and not (study or master or support or motion or posture):
    raise ValueError(
        "Expected queen [--study T|A | --master | --support | --motion | --posture]"
    )
folder = (
    REPORTS / "queen-bind"
    if study
    else REPORTS / "queen-rig"
    if master or support
    else REPORTS
)
asset = "seated.blend" if support else "rig.blend" if master else "model.blend"
path = folder / (args[2] + ".blend") if study else ASSETS / "characters" / name / asset
if args == ["throne"]:
    path = ASSETS / "props/throne/model.blend"
    folder = REPORTS / "throne"
if motion or posture:
    folder = REPORTS / ("queen-posture" if posture else "queen-motion")
    path = folder / "motion.blend"
bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 12
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 720
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "PNG"
scene.world = bpy.data.worlds.new("Studio")
scene.world.color = (0.055, 0.075, 0.09)
camera = bpy.data.objects.new("CAM_Review", bpy.data.cameras.new("Review"))
scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.clip_start = 0.001
points = [
    obj.matrix_world @ Vector(p)
    for obj in scene.objects
    if obj.type == "MESH"
    for p in obj.bound_box
]
lo = Vector(tuple(map(min, zip(*points))))
hi = Vector(tuple(map(max, zip(*points))))
target = (lo + hi) / 2
camera.data.ortho_scale = 1.24 * max(hi - lo)
for pos, energy in [
    ((-0.18, -0.23, 0.25), 5),
    ((0.15, -0.14, 0.08), 1.4),
    ((0.06, 0.09, 0.18), 3),
]:
    light = bpy.data.lights.new("Softbox", "AREA")
    light.energy = energy * 0.18
    light.size = 0.12
    obj = bpy.data.objects.new("Softbox", light)
    scene.collection.objects.link(obj)
    obj.location = pos
    obj.rotation_euler = (target - obj.location).to_track_quat("-Z", "Y").to_euler()
folder.mkdir(parents=True, exist_ok=True)
if posture:
    shots = [
        (0, 45),
        (20, -65),
        (35, 90),
        (47, 0),
        (55, 45),
        (66, 180),
        (72, -90),
        (92, 90),
        (116, 45),
        (136, -90),
        (160, -45),
        (181, 75),
    ]
elif motion:
    shots = [
        (0, 0),
        (0, 45),
        (0, 90),
        (0, -90),
        (0, 180),
        (266, 0),
        (403, 45),
        (483, 90),
        (643, -90),
        (711, 90),
        (730, 45),
        (845, -90),
    ]
elif support:
    shots = [
        ("throne", 0),
        ("contact", 0),
        ("contact", 75),
        ("contact", -75),
        ("contact", 135),
        ("tilt", 0),
        ("turn", -25),
    ]
elif study or master:
    # Fixed view for both binds, including the hand at maximum reach.
    target = Vector((0, 0, 0.050))
    camera.data.ortho_scale = 0.121
    shots = [("stand", 0), ("raise", 135), ("seat", 90), ("seat", -90), ("seat", 180)]
    if master:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        from rig_queen import apply_pose

        rig = scene.objects["ARM_Queen"]
        shots.extend(
            [
                ("stand", 40),
                ("stand", 180),
                ("seat", 0),
                ("reach", 25),
                ("grip", 25),
                ("closed", 110),
                ("neck", 0),
                ("head", 0),
            ]
        )
elif args == ["throne"]:
    shots = [(None, 0), (None, 45), (None, 90), (None, 180)]
else:
    shots = [(None, 0), (None, 135)]
for pose, angle in shots:
    elevation = 0.10
    if posture:
        scene.frame_set(pose)
        name = f"frame-{pose}"
        target = Vector((0, -0.009, 0.05))
        camera.data.ortho_scale = 0.114
        if pose in (20, 181):
            target = Vector((0, -0.005, 0.037))
            camera.data.ortho_scale = 0.061
    if motion:
        name = f"frame-{pose}"
        scene.frame_set(pose)
        scene.collection.children["COL_Clothing"].hide_render = pose >= 711
        target = Vector((0, 0, 0.052))
        camera.data.ortho_scale = 0.116
        if pose >= 711:
            target = Vector((0, -0.005, 0.025))
            camera.data.ortho_scale = 0.058
    if support:
        name = pose
        target = Vector((0, -0.003, 0.037))
        camera.data.ortho_scale = 0.059
        elevation = 0.46 if angle == 0 else 0.14
        if pose == "throne":
            target = Vector((0, 0, 0.042))
            camera.data.ortho_scale = 0.099
            elevation = 0.19
        elif pose in ("tilt", "turn"):
            target = Vector((0, 0, 0.062))
            camera.data.ortho_scale = 0.049
            head = scene.objects["ARM_Queen"].pose.bones["CTRL_Head"]
            head.rotation_euler = (0, -0.42, 0) if pose == "tilt" else (0, 0, -0.38)
            elevation = 0.04
    if study:
        scene.frame_set(scene.timeline_markers[pose].frame)
        name = args[2] + "-" + pose
    if master:
        name = pose
        apply_pose(scene, pose == "seat")
        for key in ("Neck", "Head"):
            rig.pose.bones["CTRL_" + key].rotation_euler = (0, 0, 0)
        hand = rig.pose.bones["CTRL_Hand_L"]
        hand["Grip"] = hand["Oppose"] = 0.0
        goal = rig.pose.bones["CTRL_IK_Hand_L"]
        goal["IK"] = 0.0
        goal.location = (0, 0, 0)
        if pose == "raise":
            for side, sign in (("L", 1), ("R", -1)):
                rig.pose.bones["CTRL_UpperArm_" + side].rotation_euler.y = -sign * 0.7
        rig.update_tag()
        if pose in ("neck", "head"):
            rig.pose.bones["CTRL_Neck"].rotation_euler.y = (
                math.radians(-30) if pose == "neck" else 0
            )
            rig.pose.bones["CTRL_Head"].rotation_euler.y = (
                math.radians(30) if pose == "head" else 0
            )
            target = Vector((0, -0.003, 0.078))
            elevation = 0
            camera.data.ortho_scale = 0.059
        elif pose == "reach":
            goal["IK"] = 1.0
            goal.location = (-0.004, -0.005, 0.001)
            rig.update_tag()
            target = Vector((0.016, -0.006, 0.046))
            camera.data.ortho_scale = 0.055
        elif pose in ("grip", "closed"):
            hand = rig.pose.bones["CTRL_Hand_L"]
            hand["Grip"] = hand["Oppose"] = 0.45 if pose == "grip" else 1.0
            rig.update_tag()
            target = Vector((0.020, -0.006, 0.042))
            camera.data.ortho_scale = 0.019
        elif pose == "seat" and angle == 0:
            target = Vector((0, 0, 0.043))
            camera.data.ortho_scale = 0.065
        else:
            target = Vector((0, 0, 0.050))
            camera.data.ortho_scale = 0.121
    if study or master:
        scene.collection.children["COL_Clothing"].hide_render = pose == "raise"
    a = math.radians(angle)
    camera.location = target + Vector((math.sin(a), -math.cos(a), elevation)) * 0.3
    camera.rotation_euler = (
        (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    scene.render.filepath = str(folder / f"{name}-{angle}.png")
    bpy.ops.render.render(write_still=True)
