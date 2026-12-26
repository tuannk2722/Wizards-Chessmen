import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector

take = sys.argv[sys.argv.index("--") + 1]
if not re.fullmatch("[a-zA-Z0-9_-]+", take):
    raise ValueError(take)
out = Path.cwd() / "artifacts/6e" / take
bpy.ops.wm.open_mainfile(filepath=str(out / "rough.blend"))
sc = bpy.context.scene
cam = sc.camera
sc.render.resolution_x = sc.render.resolution_y = 480
sc.display.render_aa = "5"
d = out / "blender"
d.mkdir()
for name, off in {
    "side": (1, 0, 0.07),
    "diag": (0.8, -1, 0.62),
    "front": (0, -1, 0.12),
    "back": (0, 1, 0.1),
    "left": (-1, 0, 0.09),
    "top": (0, -0.001, 1),
    "feet": (-0.15, -1, 0.22),
    "wristL": (1, -0.4, 0.35),
    "wristR": (-1, -0.4, 0.35),
    "hands": (1, -0.64, 0.42),
}.items():
    frames = [
        0,
        19,
        24,
        28,
        32,
        36,
        42,
        46,
        50,
        51,
        52,
        54,
        61,
        66,
        72,
        79,
        86,
        89,
        91,
        93,
        94,
        95,
        96,
        97,
        99,
        105,
        110,
        114,
    ]
    for part in ("Skirt", "Fold", "Drape", "ThroneMesh", "Probe55"):
        sc.objects[part].hide_render = name == "feet"
    for f in frames:
        sc.frame_set(f)
        center = Vector((0, -0.021, 0.046))
        cam.data.ortho_scale = 0.196
        v = Vector(off)
        if name == "feet":
            b = sc.objects["ARM_Queen"].pose.bones
            center = (b["Foot_L"].head + b["Foot_R"].head) * 0.5
            center.z = 0.022
            cam.data.ortho_scale = 0.064
        if name.startswith("wrist"):
            b = sc.objects["ARM_Queen"].pose.bones
            center = b["Hand_" + name[-1]].head
            lateral = b["Hand_L"].head - b["Hand_R"].head
            lateral.z = 0
            lateral.normalize()
            v = Vector(
                (
                    lateral.x * off[0] - lateral.y * off[1],
                    lateral.y * off[0] + lateral.x * off[1],
                    off[2],
                )
            )
            cam.data.ortho_scale = 0.026
        if name == "hands":
            b = sc.objects["ARM_Queen"].pose.bones
            center = (b["Hand_L"].head + b["Hand_R"].head) * 0.5
            root = b["Root"]
            v = (root.matrix @ root.bone.matrix_local.inverted()).to_quaternion() @ v
            cam.data.ortho_scale = 0.059
        cam.location = center + v.normalized() * 0.35
        cam.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(d / f"{name}{f:03}.png")
        bpy.ops.render.render(write_still=True)
# Follow each post from outside. Looking from the base needs a slight
# lateral offset to clear the seat and the underside of the armrest.
for obj in sc.objects:
    if obj.type == "MESH" and obj.name not in (
        "Body",
        "Sleeve_R",
        "Sleeve_L",
        "ThroneMesh",
    ):
        obj.hide_render = True
bones = sc.objects["ARM_Queen"].pose.bones
sc.render.resolution_x = sc.render.resolution_y = 720
sc.display.render_aa = "8"
sc.objects["ThroneMesh"].color = (0.62, 0.43, 0.22, 1)
for f in (42, 46, 50, 51, 52, 54, 72, 95, 114):
    sc.frame_set(f)
    seat = sc.objects["ThroneRoot"].matrix_world.to_quaternion()
    for side, sign in (("L", 1), ("R", -1)):
        center = bones["Hand_" + side].head.lerp(bones["Middle_01_" + side].head, 0.5)
        outward = seat @ Vector((-sign, 0, 0))
        if f < 50:
            across = bones["Hand_L"].head - bones["Hand_R"].head
            across.z = 0
            outward = across.normalized() * sign
        for name, v, width in (
            ("above", Vector((0, 0, 1)) + outward * 0.08, 0.022),
            ("below", seat @ Vector((-sign * 0.56, 0.9, -1)), 0.022),
            ("across", outward, 0.023),
            ("thumb", seat @ Vector((-sign * 1.1, -0.4, 0.85)), 0.021),
        ):
            # The backrest occludes the approaching hand from below.
            sc.objects["ThroneMesh"].hide_render = f < 50 and name != "above"
            if f < 50:
                if name == "below":
                    v = outward * 0.65 + Vector((0, 0, -1))
                elif name == "thumb":
                    v = outward + Vector((0, 0, 0.8))
            cam.data.ortho_scale = width
            cam.location = center + v.normalized() * 0.35
            cam.rotation_euler = (-v).to_track_quat("-Z", "Y").to_euler()
            sc.render.filepath = str(d / f"{name}{side}{f:03}.png")
            bpy.ops.render.render(write_still=True)
