"""Build the 6C humanoid library from production inputs in an empty take."""

import json
import re
import sys
from math import degrees, radians
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import motion_king
import work_6b
from characters.queen import gait, grip, lift, posture
from pipeline.animation.library import check_root, clip, walk
from pipeline.export.motion import bake_selected
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import ASSETS, ROOT, digest, verify

trial = work_6b.trial
qa = trial.qa
CARRY = 811
HOLD = CARRY + 482


def queen_clips():
    seated, stand = "Seated", "Stand"
    clips = {
        "SeatedCheek": clip(
            "Interaction",
            "Chống má phải",
            0,
            180,
            seated,
            seated,
            [(48, "Raise"), (82, "Contact"), (105, "Unload"), (120, "Clear")],
        ),
        "Sit": clip("Posture", "Ngồi", 180, 210, seated, seated, loop=True),
        "StandUp": clip(
            "Posture", "Đứng lên", 210, 302, seated, stand, [(29, "Rise"), (48, "Step")]
        ),
        "Walk": walk(302),
        "SitDown": clip(
            "Posture",
            "Ngồi xuống",
            423,
            527,
            stand,
            seated,
            [(10, "Back"), (50, "Lower"), (73, "Support")],
        ),
        "Stand": clip("Posture", "Đứng", 528, 558, stand, stand, loop=True),
        "Look": clip(
            "Posture",
            "Nhìn trái",
            558,
            630,
            stand,
            stand,
            [(24, "Look"), (42, "Return")],
        ),
        "TurnLeft": clip(
            "Locomotion",
            "Xoay trái",
            631,
            720,
            stand,
            stand,
            [(13, "Step_L"), (45, "Pivot"), (61, "Step_R")],
        ),
        "TurnRight": clip(
            "Locomotion",
            "Xoay phải",
            721,
            810,
            stand,
            stand,
            [(13, "Step_R"), (45, "Pivot"), (61, "Step_L")],
        ),
        "Reach": clip(
            "Hands", "Nâng tay", CARRY, CARRY + 39, "AtRail", "Touch", [(26, "Align")]
        ),
        "Grip": clip(
            "Hands",
            "Nắm mép ngai",
            CARRY + 39,
            CARRY + 58,
            "Touch",
            "Grip",
            [(13, "IndexClosed")],
        ),
        "Hold": clip("Hands", "Giữ ngai", HOLD, HOLD + 30, "Grip", "Grip", loop=True),
    }
    for name, (a, b) in lift.CLIPS.items():
        side = name[4:]
        label = "trái" if side == "Left" else "phải"
        base = CARRY + a
        clips[name] = clip(
            "Interaction",
            "Nâng, xoay " + label + " và đặt ngai",
            base + 58,
            base + 182,
            "Grip",
            "Landed",
            [(t - 58, n) for t, n in lift.PHASES.items() if 58 < t < 182],
        )
        clips["Release" + side] = clip(
            "Hands",
            "Thả sau xoay " + label,
            base + 182,
            CARRY + b,
            "Landed",
            "AtRail",
            [(18, "Open"), (32, "Clear")],
        )
    return clips


def curves(rig):
    data = rig.animation_data
    return data.action.layers[0].strips[0].channelbag(data.action_slot).fcurves


def capture(rig):
    return {
        (c.data_path, c.array_index): [tuple(k.co) for k in c.keyframe_points]
        for c in curves(rig)
    }


def assemble(rig, sections):
    # Extend sparse channels only within their own section. Never let IK,
    # pronation, pressure or a finger key leak into a neighbouring exercise.
    channels = curves(rig)
    for path, index in sorted(set().union(*(s for _, _, _, s in sections))):
        c = channels.find(path, index=index)
        if c is None:
            c = channels.new(path, index=index)
        keys = {}
        neutral = float(path.endswith("rotation_quaternion") and index == 0)
        for start, end, offset, source in sections:
            points = source.get((path, index), [(start - offset, neutral)])
            keys[start] = points[0][1]
            for t, value in points:
                if not start <= t + offset <= end:
                    raise ValueError((path, start, t + offset, end))
                keys[t + offset] = value
            keys[end] = points[-1][1]
        c.keyframe_points.clear()
        for frame, value in sorted(keys.items()):
            k = c.keyframe_points.insert(frame, value, options={"FAST"})
            k.interpolation = "BEZIER"
            k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
        c.update()


def open_queen_runtime():
    character = ASSETS / "characters/queen"
    lock = json.loads((character / "runtime.json").read_text())
    verify(character / "animation.blend", lock["author"])
    verify(character / "model.blend", lock["source"])
    sc = qa.open_scene(
        verify(character / "runtime.blend", lock["sha256"]["runtime.blend"])
    )
    bpy.ops.object.mode_set(mode="OBJECT")
    sc.frame_set(0)
    for name, count in lock["triangles"].items():
        obj = sc.objects[name]
        if (
            len(triangle_indices(obj.data)) != count
            or obj.active_material.name != "Ivory"
        ):
            raise ValueError(name)
    return sc


def queen(out, level):
    sc, rig = qa.prepare_rig(level, out / "base")
    qa.attach_throne(sc)
    base = out / "base/clean.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(base))
    trial.build(sc, rig, "B", "2", False)
    cheek = capture(rig)
    sc = qa.open_scene(base)
    rig = sc.objects["ARM_Queen"]
    trial.build(sc, rig, "A", "1", False)
    rise = capture(rig)
    root = rig.pose.bones["CTRL_Root"]
    rig.animation_data.action = None
    arms = {s: posture.arm(sign) for s, sign in posture.SIDES.items()}
    for f in range(92, posture.LAST + 1):
        posture.pose(sc, f, arms)
        _, _, advance, _, _, steps, _ = posture.timing(f)
        root.location.y = (posture.ANKLE_Y * advance - sum(steps) / 2) * 0.001
        root.keyframe_insert(data_path="location", frame=f)
        for part in ("Pelvis", "SkirtHem"):
            ctrl = rig.pose.bones["CTRL_" + part]
            ctrl.location.y -= root.location.y
            ctrl.keyframe_insert(data_path="location", frame=f)
    down = capture(rig)
    rig.animation_data.action = None
    for f in (528, 558, 630):
        gait.pose(rig, "Walk", 0, f)
        root.location.y = -0.023
        root.keyframe_insert(data_path="location", frame=f)
    # Head leads, neck follows. Leave the shoulders and feet at rest.
    for part, delay, angle in (("Head", 0, 8), ("Neck", 4, 4)):
        ctrl = rig.pose.bones["CTRL_" + part]
        for t, weight in ((0, 0), (24, 1), (42, 1), (66, 0)):
            ctrl.rotation_euler.z = radians(angle * weight)
            ctrl.keyframe_insert(data_path="rotation_euler", frame=558 + t + delay)
    for name, start in (("TurnLeft", 631), ("TurnRight", 721)):
        for t in range(90):
            gait.pose(rig, name, t, start + t)
            root.location.y = -0.083
            root.keyframe_insert(data_path="location", frame=start + t)
    free = capture(rig)
    rig.animation_data.action = None
    grip.share_twist(rig)
    throne = sc.objects["ThroneRoot"]
    throne.rotation_mode = "QUATERNION"
    for f in (0, CARRY - 1):
        for path in ("location", "rotation_quaternion"):
            throne.keyframe_insert(data_path=path, frame=f)
    sockets = {s: sc.objects["Grip_" + s].location * 1000 for s in grip.SIDES}
    for name, (a, b) in lift.CLIPS.items():
        for t in range(b - a + 1):
            lift.pose(rig, throne, sockets, name, t, CARRY + a + t)
    for f in (HOLD, HOLD + 30):
        lift.pose(rig, throne, sockets, "LiftLeft", lift.LOCK[0], f)
    for s in grip.SIDES:
        roll = rig.pose.bones["Forearm_" + s].constraints["Pronation"]
        roll.keyframe_insert(data_path="influence", frame=CARRY)
    assemble(
        rig,
        [
            (0, 180, 0, cheek),
            (210, 422, 210, rise),
            (423, 527, 331, down),
            (528, 810, 0, free),
            (CARRY, HOLD + 30, 0, capture(rig)),
        ],
    )
    throne.animation_data.action.name = "AN_Throne_Library"
    work_6b.stage(sc, rig, "A1")
    for frame, label in [
        (0, "Seat_R"),
        (90, "Cheek_R"),
        (348, "Walk_R"),
        (HOLD, "Grip_R"),
    ]:
        work_6b.asset(sc, rig, frame, label)
    # The 6B FK switch is Euler-only. 3E drives the wrist in quaternion mode.
    bpy.data.texts.remove(bpy.data.texts["6B.py"])
    del sc["6B"]
    return sc, rig, queen_clips()


def king(out, level, lock):
    if level == "20":
        from runtime_king import build_level

        folder = out / "base/20"
        counts = build_level(20, folder)
        if counts != lock["triangles"] | lock["props"]:
            raise ValueError(counts)
        verify(folder / "motion.glb", lock["sha256"]["motion.glb"])
        sc = qa.open_scene(folder / "motion.blend")
        rig = sc.objects["ARM_King"]
        rig.animation_data_clear()
        for name in ("Robe", "Cloak"):
            sc.objects[name].data.shape_keys.animation_data_clear()
    else:
        sc, rig = motion_king.prepare()
    for name in motion_king.PROPS:
        bpy.data.objects.remove(sc.objects[name], do_unlink=True)
    motion = motion_king.motion
    poses = [p for _, name, p in motion.samples(rig) if name == "Walk"]
    keys = sorted(set().union(*(p.channels for p in poses)))
    for f, p in enumerate(poses):
        motion.apply(rig, p, keys, f)
    from mathutils import Vector
    from review_camera import review_camera

    cam = review_camera(sc, 640, (0.88, 0.71, 0.46))
    center = Vector((0, -0.03, 0.055))
    cam.location = center + Vector((-0.16, -0.24, 0.04))
    cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
    cam.data.ortho_scale = 0.17
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.overlay.show_overlays = False
    return sc, rig, {"Walk": walk(0)}


def create(out, piece, level, lock, path):
    sc, rig, clips = queen(out, level) if piece == "queen" else king(out, level, lock)
    sc.name = piece.title() + "_6C"
    sc.timeline_markers.clear()
    sc.frame_start = 0
    sc.frame_end = max(c["end"] for c in clips.values())
    sc.use_preview_range = True
    sc.frame_preview_start = 0
    sc.frame_preview_end = 180 if piece == "queen" else 120
    for name, c in clips.items():
        sc.timeline_markers.new(name, frame=c["start"])
        for m in c["markers"][1:-1]:
            sc.timeline_markers.new(
                name + "_" + m["name"], frame=c["start"] + m["frame"]
            )
    sc.frame_set(0)
    rig.animation_data.action.name = "AN_" + piece.title() + "_Library"
    bpy.context.preferences.filepaths.save_version = 0
    if path.exists():
        raise FileExistsError(path)
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    return clips


def stance(sc, start):
    x, _, z = (positions(sc.objects["Body"]) * 1000).T
    peak = 0
    for i in range(7):
        mask = (z < 1) & (x * (1 if i % 2 else -1) > 0)
        for tick in range(16, 41):
            f = start + 11 + i * 14 + tick / 4
            sc.frame_set(int(f), subframe=f % 1)
            sole = qa.evaluate(sc, ["Body"])["Body"][mask]
            if tick == 16:
                anchor = sole
            peak = max(peak, float(np.linalg.norm(sole - anchor, axis=1).max()))
    if peak > 1.2:
        raise ValueError(("Sole", peak))
    return peak


def inspect(out, piece, level, lock, clips, path):
    sc = qa.open_scene(path)
    sc.use_preview_range = False
    rig = sc.objects["ARM_" + piece.title()]
    if sc.render.fps != 30 or not rig.animation_data.action_slot:
        raise ValueError("Expected keyed rig at 30 Hz")
    parts = list(lock["triangles"])
    queen_rig = piece == "queen"
    report = {
        "blend": digest(path),
        "author": path.parent == ASSETS / "characters" / piece,
        "clips": clips,
        "stanceMm": stance(sc, clips["Walk"]["start"]),
        "seamMm": {},
    }
    if queen_rig:
        from lift_queen import CarryAudit
        from pipeline.validation.bind import contacts

        qa.cheek.CLIPS = {"Lewis_R": (0, 180)}
        report["cheek"] = qa.measure(sc)[2]
        audit = CarryAudit(sc)
        faces = {n: triangle_indices(sc.objects[n].data) for n in parts}
    rows, morphs, tracks, roots = [], [], [], []
    states = {}
    for f in range(sc.frame_end + 1):
        sc.frame_set(f)
        bones = rig.pose.bones
        root = bones["Root"].matrix @ bones["Root"].bone.matrix_local.inverted()
        roots.append([*(root.translation * 1000), degrees(root.to_euler().z)])
        track = {
            n: list(bones[n].head * 1000)
            for n in ("Root", "Pelvis", "Hand_L", "Hand_R", "Foot_L", "Foot_R", "Head")
        }
        xyz = qa.evaluate(sc, parts)
        if queen_rig:
            if 558 <= f <= 630 and contacts({"Veil": xyz["Veil"]}, faces):
                raise ValueError(("Veil", f))
            if f >= CARRY:
                t = f - CARRY if f < HOLD else 58
                audit.sample(t, xyz, faces, {})
                if t in audit.full_checks:
                    audit.check_layers(t, contacts(xyz, faces), faces)
            for side in grip.SIDES:
                name = "Grip_" + side
                track[name] = list(sc.objects[name].matrix_world.translation * 1000)
            xyz["ThroneMesh"] = positions(sc.objects["ThroneMesh"]) * 1000
        tracks.append(track)
        rows.append({n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in xyz.items()})
        morphs.append(
            {
                n: [k.value for k in list(keys.key_blocks)[1:]]
                for n in parts
                if (keys := sc.objects[n].data.shape_keys)
            }
        )
        for name, c in clips.items():
            if f not in (c["start"], c["end"]):
                continue
            state = c["entry" if f == c["start"] else "exit"]
            if queen_rig:
                throne = root.inverted() @ sc.objects["ThroneRoot"].matrix_world
                c["throneInRootStart" if f == c["start"] else "throneInRootEnd"] = [
                    list(v) for v in throne
                ]
            local = {
                n: (p - roots[-1][:3]) @ np.asarray(root.to_3x3())
                for n, p in xyz.items()
                if n != "ThroneMesh" or state != "Stand"
            }
            ref = states.setdefault(state, local)
            delta = max(
                float(np.linalg.norm(p - ref[n], axis=1).max())
                for n, p in local.items()
            )
            report["seamMm"][state] = max(delta, report["seamMm"].get(state, 0))
            if delta > 0.01:
                raise ValueError(("Seam", name, f, state, delta))
    for name, c in clips.items():
        a, b = c["start"], c["end"]
        check_root(name, roots[a], roots[b])
        c["rootMmDeg"] = [roots[a], roots[b]]
    if queen_rig:
        if audit.errors:
            raise ValueError(audit.errors[:4])
        report.update(
            wristMm=audit.slip, clearanceMm=max(audit.clearance), contacts=audit.contact
        )
    print("Seams", report["seamMm"], "stance", report["stanceMm"], flush=True)
    sc.frame_set(0)
    if queen_rig:
        qa.export_motion(sc, rows, morphs, out)
    else:
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.ops.object.select_all(action="DESELECT")
        for n in ("KingRoot", "ARM_King", *parts):
            sc.objects[n].select_set(True)
        bake_selected(out / "motion.glb", tangents=False, optimize=True)
        motion_king.check_import(out / "motion.glb", parts, dict(enumerate(rows)))
    report.update(glb=digest(out / "motion.glb"), tracks=tracks)
    (out / "result.json").write_text(
        json.dumps(report, ensure_ascii=False), encoding="utf8"
    )


def main():
    take, piece, level, *flags = sys.argv[sys.argv.index("--") + 1 :]
    if flags and (flags != ["--author"] or level != "Master"):
        raise ValueError(flags)
    if (
        not re.fullmatch("[a-zA-Z0-9_-]+", take)
        or piece not in ("queen", "king")
        or level not in ("20", "Master")
    ):
        raise ValueError((take, piece, level))
    out = ROOT / "artifacts/6c" / take / piece / level
    out.mkdir(parents=True)
    lock = json.loads(
        (
            ASSETS
            / "characters"
            / piece
            / ("runtime-3b5.json" if piece == "queen" else "runtime-4d.json")
        ).read_text()
    )
    path = (ASSETS / "characters" / piece if flags else out) / "animation.blend"
    clips = create(out, piece, level, lock, path)
    print("Created", piece, level, flush=True)
    inspect(out, piece, level, lock, clips, path)


if __name__ == "__main__":
    main()
