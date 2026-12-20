"""Build and verify the editable 3D locomotion study from approved inputs."""

import json
import sys
from pathlib import Path

import bpy

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen import gait
from export_motion import export_motion
from queen_checks import measure
from runtime_queen import REPORTS, prepare_rig, study_output

OUT = REPORTS / "queen-gait"


def build(tag, out):
    scene, rig = prepare_rig(tag, out)
    scene.frame_end = max(end for _, end in gait.CLIPS.values())
    targets = []
    for name, (start, end) in gait.CLIPS.items():
        scene.timeline_markers.new(name, frame=start)
        for f in range(start, end + 1):
            targets.append(gait.pose(rig, name, f - start, f))
    rig.animation_data.action.name = "AN_Queen_Locomotion"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (tag + "-gait.blend")))
    return scene, targets


def run(tag):
    with study_output(OUT, tag, "gait") as out:
        rebuild(tag, out)


def rebuild(tag, out):
    scene, targets = build(tag, out)
    rows, report = measure(scene, tag, targets, gait.CLIPS)
    stem = tag + "-gait"
    report["sha"] = export_motion(scene, rows, None, out, stem)
    (out / (stem + ".json")).write_text(json.dumps(report), encoding="utf8")


if __name__ == "__main__":
    tag = sys.argv[-1]
    if tag not in ("20", "Master"):
        raise ValueError("Expected 20 or Master")
    run(tag)
