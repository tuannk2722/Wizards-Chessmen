"""Workbench inspection views of the actual saved 4C action."""

import sys
from math import cos, radians, sin
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from motion_king import OUT, PROPS
from pipeline.sources import ROOT
from review_camera import review_camera


def review(run, level=None):
    if not run.replace("-", "").isalnum():
        raise ValueError(run)
    out = OUT
    if level:
        from runtime_king import OUT as runtime

        out = runtime / str(int(level))
    dest = ROOT / "artifacts" / ("king-4d" if level else "king-4c") / run
    dest.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.open_mainfile(
        filepath=str(out / "motion.blend"), load_ui=False, use_scripts=False
    )
    scene = bpy.context.scene
    scene.use_preview_range = False
    rig = scene.objects["ARM_King"]
    camera = review_camera(scene, 400, (0.85, 0.64, 0.4))
    scene.display.render_aa = "5"

    def shot(f, a, tag="full", center=None, size=124, e=0):
        scene.frame_set(f)
        for obj in scene.objects:
            if obj.type == "MESH" and obj.name not in PROPS:
                obj.hide_render = tag.startswith("body") and obj.name != "Body"
        root = rig.pose.bones["Root"].head * 1000
        origin = Vector((0, -17 if 437 <= f <= 633 else root.y, 54))
        if center is not None:
            if isinstance(center, str):
                origin = rig.pose.bones[center].tail * 1000
            else:
                origin = Vector(center)
        c = origin * 0.001
        angle = radians(a)
        camera.location = c + Vector((sin(angle), -cos(angle), e)).normalized() * 0.28
        camera.rotation_euler = (
            (c - camera.location).to_track_quat("-Z", "Y").to_euler()
        )
        camera.data.ortho_scale = size * 0.001
        scene.render.filepath = str(dest / f"{f:04d}-{tag}-{a}.png")
        bpy.ops.render.render(write_still=True)

    for f in (
        0,
        45,
        107,
        133,
        183,
        259,
        285,
        342,
        377,
        437,
        463,
        470,
        480,
        488,
        496,
        504,
        529,
        580,
        592,
        601,
        633,
        648,
        669,
        676,
        683,
        690,
        708,
        754,
        775,
        789,
        818,
        844,
        865,
        879,
        908,
        934,
        935,
        970,
        1000,
        1020,
        1055,
    ):
        for a in (
            [0, 45, 90, 180, 270]
            if f in (0, 183, 377, 437, 480, 683, 789, 879, 1000)
            else [0, 90]
        ):
            shot(f, a)
        if f in (0, 183, 377, 437, 470, 480, 488, 496, 592, 669, 683, 690, 789, 879):
            for a in [0, 90, 180, 270] if f in (0, 437, 683) else [90]:
                shot(f, a, "body")
        if f in (
            183,
            259,
            342,
            377,
            437,
            463,
            470,
            480,
            601,
            935,
            970,
            1000,
            1020,
            1055,
        ):
            for a in (-80, 0, 90):
                shot(f, a, "hand", "Hand_R", 23, 0.12)
        if f in (0, 183, 377):
            for side, a in [("L", 66), ("R", -66)]:
                shot(f, a, "cuff", "Forearm_" + side, 25, -1.5)
        if f in (0, 437, 480, 496, 669, 683):
            y = rig.pose.bones["Root"].head.y * 1000
            shot(f, 20, "hem", (0, y, 12), 50, -1.6)
            shot(f, 0, "bottom", (0, y, 4), 80, -50)


if __name__ == "__main__":
    review(*sys.argv[sys.argv.index("--") + 1 :])
