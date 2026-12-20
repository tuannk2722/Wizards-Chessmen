"""Build and verify the editable 3D locomotion study from approved inputs."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen import gait, master
from export_motion import export_motion
from pipeline.geometry.inspect_mesh import values
from pipeline.validation.bind import contacts
from runtime_queen import (
    APPROVED,
    REPORTS,
    SOURCE,
    bind,
    digest,
    evaluate,
    geometry,
    open_scene,
    prepare,
    standing,
    verify,
)

OUT = REPORTS / "queen-gait"


def prepare_rig(tag, out):
    out.mkdir(parents=True, exist_ok=True)
    if tag == "20":
        lock = json.loads((SOURCE.parent / "runtime.json").read_text())
        path, report = prepare(20, out)
        if report["triangles"] != lock["triangles"]:
            raise ValueError("Unexpected reduction")
        verify(out / "normal.png", lock["sha256"]["normal.png"])
        scene = open_scene(path)
        rig = scene.objects["ARM_Queen"]
    else:
        scene = open_scene(SOURCE)
        if geometry(scene) != APPROVED:
            raise ValueError("Wrong bind")
        rig = bind(scene)
    bpy.ops.object.mode_set(mode="OBJECT")
    master.extend(rig)
    scene.render.fps = 30
    scene.frame_start = 0
    scene.timeline_markers.clear()
    return scene, rig


def build(tag):
    scene, rig = prepare_rig(tag, OUT)
    scene.frame_end = max(end for _, end in gait.CLIPS.values())
    targets = []
    for name, (start, end) in gait.CLIPS.items():
        scene.timeline_markers.new(name, frame=start)
        for f in range(start, end + 1):
            targets.append(gait.pose(rig, name, f - start, f))
    rig.animation_data.action.name = "AN_Queen_Locomotion"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / (tag + "-gait.blend")))
    return scene, targets


def measure(scene, tag, targets, clips=gait.CLIPS, interaction=None):
    bones = scene.objects["ARM_Queen"].pose.bones
    rows, samples, flags, clashes = [], [], {}, {}
    faces = {}
    for n in standing.PARTS:
        mesh = scene.objects[n].data
        mesh.calc_loop_triangles()
        faces[n] = values(mesh.loop_triangles, "vertices", 3)
    anchors = {}
    drift = 0
    for f, feet in enumerate(targets):
        scene.frame_set(f)
        pts = evaluate(scene, standing.PARTS)
        rows.append({n: [p.min(0), p.max(0)] for n, p in pts.items()})
        if f == 0:
            x, _, z = pts["Body"].T
            soles = {s: (x * sign > 0) & (z < 1) for s, sign in gait.SIDES.items()}
            # Crop only for the expensive Master collision checks. Keep triangles
            # crossing the boundary and use rest membership as the figure turns.
            lower = {}
            for n in ("Body", *standing.CLOTH):
                tri = faces[n]
                ids, idx = np.unique(
                    tri[(pts[n][:, 2][tri] < 43).any(axis=1)], return_inverse=True
                )
                lower[n] = (ids, idx.reshape(-1, 3))
        sample = {"hem": float(pts["Skirt"][:, 2].min())}
        if sample["hem"] < -0.001 or min(v[2] for v in feet.values()) > 1e-5:
            raise ValueError(("Ground", f, sample))
        if any(f == start for start, _ in clips.values()):
            anchors.clear()
        for side, (ankle, shoe, lift) in feet.items():
            bone = bones["Foot_" + side]
            actual = bone.head * 1000
            rot = (
                bone.matrix.to_quaternion()
                @ bone.bone.matrix_local.to_quaternion().inverted()
            )
            aim = Vector((0, -9.09, -5))
            err = max(
                (actual - ankle).length,
                (actual + rot @ aim - ankle - shoe @ aim).length,
            )
            ground = float(pts["Body"][soles[side], 2].min())
            sample[side] = [ground, lift, err]
            # Lock all sole points while the entire foot is supporting weight.
            # The toe and heel rolls intentionally move the other end of the shoe.
            if lift < 1e-5 and abs((shoe @ aim).z - aim.z) < 1e-4:
                sole = pts["Body"][soles[side]]
                delta = np.linalg.norm(sole - anchors.setdefault(side, sole), axis=1)
                drift = max(drift, float(delta.max()))
            else:
                anchors.pop(side, None)
            if (
                err > 0.01
                or abs(ground - lift) > 0.12
                or ground < -0.015
                or drift > 0.005
            ):
                raise ValueError((f, side, sample, actual, ankle))
        samples.append(sample)
        if interaction:
            interaction.sample(f, pts, faces, rows[-1])
        if tag == "Master" and interaction:
            # Check the complete Master on key poses. The prop, planted feet,
            # skin and joint tolerances are still checked on every frame.
            if f not in interaction.full_checks:
                continue
            check, checked_faces = pts, faces
        elif tag == "Master":
            check = {n: pts[n][ids] for n, (ids, _) in lower.items()}
            checked_faces = {n: tri for n, (_, tri) in lower.items()}
        else:
            check, checked_faces = pts, faces
        hits = contacts(check, checked_faces)
        if interaction:
            interaction.check_layers(f, hits, checked_faces)
        if hits:
            flags[f] = {k: len(v) for k, v in hits.items()}
            for pair, pairs in hits.items():
                if not pair.startswith("Body/"):
                    continue
                h = check["Body"][
                    checked_faces["Body"][np.asarray(pairs)[:, 0]], 2
                ].mean(axis=1)
                if h.min() < 38:
                    clashes.setdefault(f, {})[pair] = float(h.min())
        if f % 30 == 0:
            print(tag, f, sample, flush=True)
    if clashes:
        raise ValueError(("Lower body exposed", clashes))
    return rows, {
        "clips": clips,
        "source": digest(SOURCE),
        "flags": flags,
        "feet": samples,
        "clashes": clashes,
        "flatSlipMm": drift,
    }


def run(tag):
    scene, targets = build(tag)
    rows, report = measure(scene, tag, targets)
    stem = tag + "-gait"
    report["sha"] = export_motion(scene, rows, None, OUT, stem)
    (OUT / (stem + ".json")).write_text(json.dumps(report), encoding="utf8")


if __name__ == "__main__":
    tag = sys.argv[-1]
    if tag not in ("20", "Master"):
        raise ValueError("Expected 20 or Master")
    run(tag)
