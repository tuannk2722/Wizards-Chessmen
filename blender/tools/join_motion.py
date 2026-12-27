"""5D. Compose approved control-space poses on a fresh 20k rig, never QA data."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.queen import gait, posture
from motion_king import motion
from pipeline.export.motion import bake_selected
from pipeline.rigging.skin import check_binding
from pipeline.sources import ASSETS, ROOT, digest, verify
from runtime_queen import SIDES, attach_throne, evaluate, export_motion, prepare_rig

OUT = ROOT / "artifacts/stage5/join"
STAND, WALK_END, TURN_END, LAST = 92, 212, 301, 316
STEPS = (("Walk", STAND, WALK_END), ("TurnLeft", WALK_END, TURN_END))


def queen():
    scene, rig = prepare_rig("20", OUT)
    attach_throne(scene)
    posture.setup(scene)
    arms = {side: posture.arm(sign) for side, sign in SIDES.items()}
    root = rig.pose.bones["CTRL_Root"]
    # Split travel out of the pelvis and hem. Both controls are children
    # of Root. Their world-space trajectories must remain identical to 3B.
    for f in range(STAND + 1):
        posture.pose(scene, f, arms)
        _, _, advance, _, _, steps, _ = posture.timing(f)
        root.location.y = (posture.ANKLE_Y * advance - sum(steps) / 2) * 0.001
        root.keyframe_insert(data_path="location", frame=f)
        for name in ("CTRL_Pelvis", "CTRL_SkirtHem"):
            child = rig.pose.bones[name]
            child.location.y -= root.location.y
            child.keyframe_insert(data_path="location", frame=f)
    for clip, start, end in STEPS:
        offset = root.location.copy()
        for f in range(start, end + 1):
            gait.pose(rig, clip, f - start, f)
            root.location += offset
            root.keyframe_insert(data_path="location", frame=f)
    return scene, rig, "ThroneMesh"


def king(lock):
    from runtime_king import build_level

    # Rebuild with 4D settings, including its scene name. The saved scene
    # belongs to this run and is checked before replacing its lab action.
    folder = OUT / "base/20"
    counts = build_level(20, folder)
    if counts != lock["triangles"] | lock["props"]:
        raise ValueError(counts)
    verify(folder / "motion.glb", lock["sha256"]["motion.glb"])
    bpy.ops.wm.open_mainfile(
        filepath=str(folder / "motion.blend"), load_ui=False, use_scripts=False
    )
    scene = bpy.context.scene
    rig = scene.objects["ARM_King"]
    rig.animation_data_clear()
    for name in ("Robe", "Cloak"):
        scene.objects[name].data.shape_keys.animation_data_clear()
    for name in ("SwordMesh", "ScabbardMesh"):
        bpy.data.objects.remove(scene.objects[name], do_unlink=True)
    throne = scene.objects["KingThroneMesh"]
    throne.animation_data_clear()
    throne.hide_viewport = throne.hide_render = False
    samples = {f: p for f, _, p in motion.samples(rig)}
    poses = [samples[motion.CLIPS["Posture"][0] + f] for f in range(STAND + 1)]
    root = ("Root", "location")
    for clip, start, end in STEPS:
        offset = Vector(poses[-1].channels[root])
        first = motion.CLIPS[clip][0]
        for t in range(1, end - start + 1):
            p = samples[first + t]
            p.channels[root] = offset + Vector(p.channels[root])
            poses.append(p)
    keys = sorted(set().union(*(p.channels for p in poses)))
    for f, p in enumerate(poses):
        motion.apply(rig, p, keys, f)
    return scene, rig, throne.name


def check_seams(scene, rig, throne):
    from pipeline.geometry.inspect_mesh import positions

    feet = positions(scene.objects["Body"])[:, 2] < 0.001
    anchor = scene.objects[throne].matrix_world.copy()
    errors = {}
    for seam in (STAND, WALK_END, TURN_END):
        scene.frame_set(seam)
        rest = evaluate(scene, ["Body"])["Body"][feet]
        peak = 0
        for tick in range(-8, 9):
            frame, frac = divmod(4 * seam + tick, 4)
            scene.frame_set(frame, subframe=frac / 4)
            xyz = evaluate(scene, ["Body"])["Body"][feet]
            peak = max(peak, np.linalg.norm(xyz - rest, axis=1).max())
            np.testing.assert_allclose(
                scene.objects[throne].matrix_world, anchor, atol=1e-7
            )
        if peak > 0.01:
            raise ValueError(("Slide at transition", seam, peak))
        errors[seam] = float(peak)
    return errors


def run(name):
    from motion_king import check_import

    out = OUT
    out.mkdir(parents=True, exist_ok=True)
    lock = json.loads(
        (
            ASSETS
            / "characters"
            / name
            / ("runtime-3b5.json" if name == "queen" else "runtime-4d.json")
        ).read_text()
    )
    scene, rig, throne = queen() if name == "queen" else king(lock)
    parts = list(lock["triangles"])
    scene.timeline_markers.clear()
    for label, f in (
        ("Stand", 0),
        ("Walk", STAND),
        ("Turn", WALK_END),
        ("Stop", TURN_END),
    ):
        scene.timeline_markers.new(label, frame=f)
    scene.frame_start, scene.frame_end = 0, LAST
    scene.use_preview_range = False
    rig.animation_data.action.name = "AN_" + name.title() + "_Join"
    scene.name = name.title() + "_5D"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    blend = out / (name + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_" + name.title()]
    errors = check_seams(scene, rig, throne)
    print("Seam errors", errors, flush=True)
    rows, morphs = [], []
    chair = scene.objects[throne].matrix_world.copy()
    roots = []
    for f in range(LAST + 1):
        scene.frame_set(f)
        roots.append(list(rig.pose.bones["Root"].head * 1000))
        np.testing.assert_allclose(scene.objects[throne].matrix_world, chair, atol=1e-7)
        xyz = evaluate(scene, parts)
        rows.append({n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in xyz.items()})
        if name == "queen":
            p = evaluate(scene, [throne])[throne]
            rows[-1][throne] = [p.min(0).tolist(), p.max(0).tolist()]
            morphs.append(
                {
                    n: [k.value for k in list(keys.key_blocks)[1:]]
                    for n in parts
                    if (keys := scene.objects[n].data.shape_keys)
                }
            )
    np.testing.assert_allclose(
        np.subtract(roots[WALK_END], roots[STAND]), (0, -60, 0), atol=0.001
    )
    np.testing.assert_allclose(roots[WALK_END], roots[LAST], atol=0.001)
    path = out / (name + ".glb")
    if name == "queen":
        export_motion(scene, rows, morphs, out, name)
    else:
        scene.frame_set(0)
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT")
        for part in ("KingRoot", "ARM_King", throne, *parts):
            obj = scene.objects[part]
            if part in parts:
                check_binding(obj, rig)
            obj.select_set(True)
        bake_selected(path, tangents=False, optimize=True)
        check_import(path, parts, dict(enumerate(rows)))
    report = {
        "sha256": digest(path),
        "blend": digest(blend),
        "roots": roots,
        "frames": rows,
        "parts": parts,
        "throne": throne,
        "seamSlipMm": errors,
    }
    (out / (name + ".json")).write_text(json.dumps(report))
    print("Verified", name, digest(path), flush=True)


if __name__ == "__main__":
    character = sys.argv[-1]
    if character not in ("queen", "king"):
        raise ValueError("Expected queen or king")
    run(character)
