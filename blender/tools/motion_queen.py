"""Build and verify the editable 3A exercise from the approved Master Rig."""
import json
from pathlib import Path
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.queen.mobility import controls, samples, SIDES
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import ASSETS, REPORTS, digest
from pipeline.validation.bind import contacts

SOURCE = ASSETS / "characters/queen/rig.blend"
OUT = REPORTS / "queen-motion"
PARTS = ("Body", "Skirt", "Sleeve_L", "Sleeve_R")


def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    return bpy.context.scene


def set_controls(rig, q, frame=None):
    for name, channel, value in controls(q):
        bone = rig.pose.bones["CTRL_" + name]
        if channel.startswith("["):
            bone[channel[2:-2]] = value
        else:
            setattr(bone, channel, value)
        if frame is not None:
            bone.keyframe_insert(data_path=channel, frame=frame)


def animate():
    scene = open_scene(SOURCE)
    rig = scene.objects["ARM_Queen"]
    if rig["bind"] != "T" or rig["source_sha256"] != digest(SOURCE.with_name("model.blend")):
        raise ValueError("Rebuild the approved master")
    if rig.animation_data.action or rig.animation_data.nla_tracks:
        raise ValueError("Expected an unanimated master")
    bpy.context.preferences.filepaths.save_version = 0
    scene.render.fps = 30
    scene.frame_start = 0
    sections = []
    for side in SIDES:
        rig.pose.bones["CTRL_IK_Foot_" + side]["IK"] = 1.
    set_controls(rig, next(samples())[2])
    rig.update_tag()
    scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "standing.blend"), compress=True)
    for frame, label, q in samples():
        if not sections or sections[-1]["name"] != label:
            scene.timeline_markers.new(label, frame=frame)
            sections.append(dict(name=label, start=frame))
            print(frame, label, flush=True)
        set_controls(rig, q, frame)
    scene.frame_end = frame
    rig.animation_data.action.name = "AN_Queen_Mobility_QA"
    scene.frame_set(0)
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "motion.blend"), compress=True)
    return sections


def evaluate(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    return {n: positions(scene.objects[n].evaluated_get(graph)) * 1000 for n in PARTS}


def verify(scene, first):
    faces = {}
    for name in PARTS:
        mesh = scene.objects[name].data
        mesh.calc_loop_triangles()
        faces[name] = values(mesh.loop_triangles, "vertices", 3)
    rest = positions(scene.objects["Body"]) * 1000
    rows, failures = [], []
    for frame, label, q in samples():
        scene.frame_set(frame)
        pts = evaluate(scene)
        if frame == 0 or frame == scene.frame_end:
            for n in PARTS:
                np.testing.assert_allclose(pts[n], first[n], atol=.001)
        for n in PARTS:
            keys = scene.objects[n].data.shape_keys
            if any(key.value for key in list(keys.key_blocks)[1:]):
                raise ValueError(f"Active corrective needs morph sampling: {n}, {frame}")
        hits = contacts(pts, faces)
        errors = {k: len(v) for k, v in hits.items()}
        for side, sign in SIDES.items():
            foot = (rest[:, 0] * sign > 0) & (rest[:, 2] < 4)
            sole = pts["Body"][foot]
            if abs(sole[:, 2].min() - q.get("lift" + side, 0)) > .05:
                errors["floor_" + side] = float(sole[:, 2].min())
            if not q.get("lift" + side) and not q.get("heel" + side):
                slip = np.linalg.norm(sole - first["Body"][foot], axis=1).max()
                if slip > .05:
                    errors["slip_" + side] = float(slip)
        if pts["Skirt"][:, 2].min() < -.01:
            errors["hem"] = float(pts["Skirt"][:, 2].min())
        if errors:
            failures.append([frame, label, errors])
        rows.append({n: [xyz.min(0).tolist(), xyz.max(0).tolist()] for n, xyz in pts.items()})
        if frame % 100 == 0:
            print("Checked", frame, failures[-1:], flush=True)
    return rows, failures


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    sections = animate()
    first = evaluate(open_scene(OUT / "standing.blend"))
    scene = open_scene(OUT / "motion.blend")
    rows, failures = verify(scene, first)
    report = dict(source=digest(SOURCE), blend=digest(OUT / "motion.blend"),
                  standing=digest(OUT / "standing.blend"), sections=sections,
                  fps=scene.render.fps, frames=rows, failures=failures)
    (OUT / "motion.json").write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
    if failures:
        raise ValueError(failures[:3])


if __name__ == "__main__":
    run()
