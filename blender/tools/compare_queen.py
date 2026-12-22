"""5A–B. Read-only sampling and Workbench review of independent studies."""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [str(path) for path in Path(__file__).resolve().parents[:2]]
from pipeline.sources import ASSETS, QUEEN, REPORTS, ROOT, verify
from review_camera import review_camera

OUT = ROOT / "artifacts/stage5/compare"
JOINTS = ("Root", "Pelvis", "Head", "Foot_L", "Foot_R", "Hand_L", "Hand_R")


def inspect(path, label, frames):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    old = label == "rig05"
    rig = scene.objects["Armature" if old else "ARM_Queen"]
    bones = rig.pose.bones
    start, end, fps = scene.frame_start, scene.frame_end, scene.render.fps
    if (start, end, fps) != (
        (1, 297, 24) if old else (0, 300 if "gait" in label else 481, 30)
    ):
        raise ValueError((path, start, end, fps))

    def pos(name):
        return rig.matrix_world @ bones[name].head

    def millimetres(name):
        x, y, z = pos(name) * 1000
        return [round(v, 5) for v in (x, z, -y)]

    samples = {}
    for f in range(start, end + 1):
        scene.frame_set(f)
        samples[f] = {n: millimetres(n) for n in JOINTS}
    camera = review_camera(scene, 420, (0.86, 0.67, 0.41))
    for f, angles, focus in frames:
        scene.frame_set(f)
        center = pos("Root")
        center.z = 0.047
        if focus == "hands":
            center = (pos("Hand_L") + pos("Hand_R")) / 2
        # Align the camera to the actor without changing the actor or prop.
        rest = rig.data.bones["Root"].matrix_local.to_3x3()
        heading = (rig.matrix_world @ bones["Root"].matrix).to_3x3() @ rest.inverted()
        forward = heading @ Vector((0, -1, 0))
        for angle in angles:
            a = math.atan2(forward.x, -forward.y) + math.radians(angle)
            camera.location = center + Vector((math.sin(a), -math.cos(a), 0.14)) * 0.23
            camera.rotation_euler = (
                (center - camera.location).to_track_quat("-Z", "Y").to_euler()
            )
            camera.data.ortho_scale = 0.054 if focus == "hands" else 0.118
            scene.render.filepath = str(OUT / f"{label}-{f}-{focus}-{angle}.png")
            bpy.ops.render.render(write_still=True)
    record = {"first": start, "fps": fps, "samples": samples}
    if old or "gait" in label:
        a, b = (33, 73) if old else (39, 95)
        path_mm = sum(
            math.dist(samples[i]["Root"], samples[i + 1]["Root"]) for i in range(a, b)
        )
        ankle_range = {}
        for name in ("Foot_L", "Foot_R"):
            heights = [samples[i][name][1] for i in range(a, b + 1)]
            ankle_range[name] = max(heights) - min(heights)
        record["walk"] = {
            "frames": [a, b],
            "seconds": (b - a) / fps,
            "rootTravelMm": path_mm,
            "ankleRangeMm": ankle_range,
        }
    return record


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    old = verify(ASSETS / "originals/rig05/queen.blend", QUEEN["rig05"]["queen.blend"])
    views = (0, 45, 90, -90, 180)
    records = {
        "rig05": inspect(
            old,
            "rig05",
            [
                (1, (0,), "full"),
                (81, views, "full"),
                (228, (45,), "hands"),
                (240, views, "hands"),
                (255, (90,), "full"),
            ],
        )
    }
    for level in ("20", "Master"):
        for kind, frames in (
            ("gait", [(0, (0,), "full"), (60, views, "full")]),
            ("lift", [(38, (45,), "hands"), (60, views, "hands"), (86, (90,), "full")]),
        ):
            label = level + "-" + kind
            path = REPORTS / ("queen-" + kind) / (label + ".blend")
            records[label] = inspect(path, label, frames)
    (OUT / "blender.json").write_text(json.dumps(records), encoding="utf8")


if __name__ == "__main__":
    main()
