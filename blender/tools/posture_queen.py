"""Build the editable 3B scene from the approved seated Queen and fixed throne."""
import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motion_queen import PARTS, SOURCE, evaluate, open_scene, set_controls
from characters.queen.mobility import REST, SIDES
from characters.queen.posture import LAST, SECTIONS, STRIDE, seated_controls, stance, timing
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import ASSETS, REPORTS, digest
from pipeline.validation.bind import contacts
from pipeline.validation.queen_rig import verify_support
from pipeline.validation.static import corners

OUT = REPORTS / "queen-posture"
SEATED = SOURCE.with_name("seated.blend")
THRONE = ASSETS / "props/throne/model.blend"


def animate():
    chair = corners(open_scene(THRONE).objects["ThroneMesh"])
    scene = open_scene(SOURCE)
    rig = scene.objects["ARM_Queen"]
    set_controls(rig, REST)
    rig.update_tag()
    scene.frame_set(0)
    standing = evaluate(scene)
    scene = open_scene(SEATED)
    rig = scene.objects["ARM_Queen"]
    if rig["source_sha256"] != digest(SOURCE.with_name("model.blend")):
        raise ValueError("Stale seated model")
    if rig["bind"] != "T" or rig.animation_data.action or rig.animation_data.nla_tracks:
        raise ValueError("Expected unanimated T master")
    for expected, actual in zip(chair, corners(scene.objects["ThroneMesh"])):
        np.testing.assert_array_equal(expected, actual)
    verify_support(scene)
    first = evaluate(scene)
    seat = seated_controls(rig.pose.bones)
    sole = standing["Body"][:, 2] < .1
    travel = float(np.median((first["Body"] - standing["Body"])[sole, 1]))
    scene.frame_start, scene.frame_end = 0, LAST
    scene.render.fps = 30
    for frame, label in SECTIONS:
        scene.timeline_markers.new(label, frame=frame)
    for frame in range(LAST + 1):
        for (name, key), value in stance(rig.pose.bones, seat, travel, frame).items():
            bone = rig.pose.bones["CTRL_" + name]
            if key.startswith("["):
                bone[key[2:-2]] = float(value)
            else:
                setattr(bone, key, value)
            bone.keyframe_insert(data_path=key, frame=frame)
    rig.animation_data.action.name = "AN_Queen_SitStand_QA"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "motion.blend"), compress=True)
    return first, {n: xyz + (0, travel - STRIDE, 0) for n, xyz in standing.items()}


def verify(scene, first, standing):
    faces = {}
    for name in (*PARTS, "ThroneMesh"):
        mesh = scene.objects[name].data
        mesh.calc_loop_triangles()
        faces[name] = values(mesh.loop_triangles, "vertices", 3)
    chair = positions(scene.objects["ThroneMesh"]) * 1000
    rest = positions(scene.objects["Body"]) * 1000
    rows, failures, morphs = [], [], []
    for frame in range(LAST + 1):
        scene.frame_set(frame)
        pts = evaluate(scene)
        pts["ThroneMesh"] = positions(scene.objects["ThroneMesh"]) * 1000
        np.testing.assert_array_equal(pts["ThroneMesh"], chair)
        if frame in (0, 92, LAST):
            reference = standing if frame == 92 else first
            for name in PARTS:
                np.testing.assert_allclose(pts[name], reference[name], atol=.001)
        errors = {k: len(v) for k, v in contacts(pts, faces).items()}
        _, _, _, _, steps, heights = timing(frame)
        for side, step, height in zip(SIDES, steps, heights):
            sole = (rest[:, 0] * SIDES[side] > 0) & (rest[:, 2] < .1)
            floor = float(pts["Body"][sole, 2].min())
            delta = pts["Body"][sole, 1] - first["Body"][sole, 1]
            if (abs(floor - height) > .01 or abs(float(np.median(delta)) + step) > .02
                    or abs(float(pts["Body"][:, 2].min())) > .01):
                errors[side] = [floor, float(np.median(delta))]
        if pts["Skirt"][:, 2].min() < -.01:
            errors["hem"] = float(pts["Skirt"][:, 2].min())
        if errors:
            failures.append([frame, errors])
        if frame % 25 == 0:
            print("Verified", frame, failures[-1:], flush=True)
        rows.append({n: [xyz.min(0).tolist(), xyz.max(0).tolist()] for n, xyz in pts.items()})
        morphs.append({n: scene.objects[n].data.shape_keys.key_blocks[1].value for n in PARTS})
    return rows, failures, morphs


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    references = animate()
    path = OUT / "motion.blend"
    scene = open_scene(path)
    rows, failures, morphs = verify(scene, *references)
    report = dict(source=digest(SEATED), master=digest(SOURCE), throne=digest(THRONE),
                  blend=digest(path), fps=scene.render.fps, frames=rows, morphs=morphs,
                  sections=[dict(name=n, start=f) for f, n in SECTIONS], failures=failures)
    (OUT / "motion.json").write_text(json.dumps(report, ensure_ascii=False), encoding="utf-8")
    if failures:
        raise ValueError(failures[:5])


if __name__ == "__main__":
    run()
