"""Disposable Queen studies. Run from repo root, separate folder per take."""

import json
import math
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import cheek_queen as qa
from characters.queen import cheek, gait, posture
from pipeline.animation.phases import envelope
from review_camera import review_camera

OUT = qa.ROOT / "artifacts/6a"


TAKES = {"A1": "final", "A2": "r5", "A3": "final", "B1": "final", "B2": "r3"}


def library():
    path = OUT / "walk.bvh"
    if (
        qa.digest(path)
        != "f8d82ea6ed1aab0cb7d9ee680f476b65471e2322e1da84add8a8527a2cb0b9a2"
    ):
        raise ValueError("CMU 07_01")
    data = np.loadtxt(path.read_text().split("Frame Time:")[1].splitlines()[1:])
    # Two steps between left thigh flexion peaks. Close the cycle.
    x = data[59:186, [11, 26, 3, 5]]
    x = x - np.linspace(x[0], x[-1], len(x))
    x = x - x.mean(0)
    x = (
        np.vstack([np.roll(x, i, axis=0) for i in range(-4, 5)])
        .reshape(9, len(x), 4)
        .mean(0)
    )
    return x / np.max(abs(x), axis=0)


def act_at_source_time(rig):
    # Re-solve the two arms at fractional times before converting to Euler.
    # Independent channel interpolation can disturb the wrist near the face.
    arms = {s: posture.arm(sign) for s, sign in posture.SIDES.items()}
    pelvis = rig.pose.bones["CTRL_Pelvis"]
    for frame in range(181):
        t = frame
        for _ in range(9):
            t = (
                frame
                + 3 * envelope(t, 0, 19, 30, 76)
                - 1.5 * envelope(t, 106, 128, 134, 170)
            )
        controls, locations, pressure = cheek.gesture(t, arms, "Lewis_R")
        for name, q in controls.items():
            ctrl = rig.pose.bones["CTRL_" + name]
            ctrl.rotation_euler = q.to_euler("XYZ", ctrl.rotation_euler)
            ctrl.keyframe_insert(data_path="rotation_euler", frame=frame)
        for name, pos in locations.items():
            ctrl = rig.pose.bones["CTRL_" + name]
            ctrl.location = pos * 0.001
            ctrl.keyframe_insert(data_path="location", frame=frame)
        for key, value in pressure.items():
            pelvis["Pressure" + key] = value
            pelvis.keyframe_insert(data_path=f'["Pressure{key}"]', frame=frame)


def build(scene, rig, task, mode, raw):
    if task == "B":
        cheek.CLIPS = {"Lewis_R": (0, 180)}
        cheek.animate(scene)
        if mode == "2" and not raw:
            act_at_source_time(rig)
    else:
        posture.setup(scene)
        arms = {s: posture.arm(sign) for s, sign in posture.SIDES.items()}
        root = rig.pose.bones["CTRL_Root"]
        for frame in range(93):
            f = frame
            if mode == "2" and not raw:
                for _ in range(9):
                    f = frame + 2 * envelope(f, 0, 22, 27, 63)
            posture.pose(scene, f, arms)
            _, _, advance, _, _, steps, _ = posture.timing(f)
            root.location.y = (posture.ANKLE_Y * advance - sum(steps) / 2) * 0.001
            root.keyframe_insert(data_path="location", frame=f)
            for n in ("CTRL_Pelvis", "CTRL_SkirtHem"):
                b = rig.pose.bones[n]
                b.location.y -= root.location.y
                b.keyframe_insert(data_path="location", frame=f)
        offset = root.location.copy()
        lib = library() if mode == "3" else None
        rate = 4 if mode == "2" and not raw else 1
        for tick in range(92 * rate, 212 * rate + 1):
            f = tick / rate
            gait.pose(rig, "Walk", f - 92, f)
            root.location += offset
            root.keyframe_insert(data_path="location", frame=f)
            if lib is not None:
                u = (f - 103) / 14
                if not raw:
                    # Left foot starts behind. Lead the opposite arm by half a cycle.
                    u += 1
                l, r, roll, pitch = [
                    np.interp(u % 2, np.linspace(0, 2, len(lib)), a) for a in lib.T
                ]
                w = envelope(f, 94, 116, 188, 211) * (1 if raw else 0.55)
                for name, axis, val in (
                    ("UpperArm_L", 0, -l * 9),
                    ("UpperArm_R", 0, -r * 9),
                    ("Chest", 1, -roll * 1.5),
                    ("Spine", 0, pitch * 1.3),
                ):
                    b = rig.pose.bones["CTRL_" + name]
                    b.rotation_euler[axis] += math.radians(val) * w
                    b.keyframe_insert(data_path="rotation_euler", frame=f)
        scene.frame_end = 212
        for frame, label in [(0, "Seat"), (92, "Walk"), (212, "Stop")]:
            scene.timeline_markers.new(label, frame=frame)
    scene.use_preview_range = False
    action = rig.animation_data.action
    action.name = f"AN_Queen_6A_{task}{mode}"
    curves = (
        action.layers[0].strips[0].channelbag(rig.animation_data.action_slot).fcurves
    )
    if mode == "2":
        # Lead with a glance, let the head recover after the torso.
        beats = (
            [
                (0, 0),
                (9, 0),
                (24, 5),
                (38, 3),
                (54, -3),
                (73, -2),
                (86, 0),
                (92, 0),
                (107, -1),
                (140, 1),
                (190, -1),
                (212, 0),
            ]
            if task == "A"
            else [
                (0, 0),
                (7, 0),
                (22, 5),
                (36, 4),
                (54, 0),
                (82, 0),
                (105, 0),
                (128, 0),
                (146, -3),
                (165, 0),
                (180, 0),
            ]
        )
        for c in curves:
            if task == "A" and not raw:
                # The standing solver keys at source time. Move the solved
                # poses back onto display frames, preserving planted feet.
                for k in c.keyframe_points:
                    t = k.co.x
                    if t <= 92:
                        k.co.x = round(t - 2 * envelope(t, 0, 22, 27, 63))
                c.update()
            if 'CTRL_Head"].rotation_euler' in c.data_path:
                samples = [
                    (f, c.evaluate(f) + math.radians(v if c.array_index == 0 else 0))
                    for f, v in beats
                ]
                if not raw:
                    samples = [
                        (
                            f,
                            c.evaluate(f)
                            + math.radians(
                                np.interp(f, *zip(*beats)) if c.array_index == 0 else 0
                            ),
                        )
                        for f in sorted(
                            set(range(0, scene.frame_end, 3)) | {f for f, v in beats}
                        )
                    ]
                c.keyframe_points.clear()
                for f, v in samples:
                    k = c.keyframe_points.insert(f, v)
                    k.interpolation = "CONSTANT" if raw else "BEZIER"
                    k.handle_left_type = k.handle_right_type = "AUTO_CLAMPED"
                c.update()
            if raw:
                for k in c.keyframe_points:
                    k.interpolation = "CONSTANT"
    scene.frame_set(0)


def shots(sc, rig, task, dst):
    cam = review_camera(sc, 320, (0.88, 0.71, 0.46))
    sc.display.render_aa = "5"
    poses = (
        [
            (0, 0),
            (33, 45),
            (37, 90),
            (53, -90),
            (69, 180),
            (92, 45),
            (138, 45),
            (138, 90),
            (212, 0),
        ]
        if task == "A"
        else [
            (48, 0),
            (65, -90),
            (78.5, -45),
            (90, 0),
            (90, 90),
            (90, 180),
            (111.5, 0),
            (120, -45),
            (135, 0),
        ]
    )
    for i, (f, a) in enumerate(
        poses + ([(37, 90), (138, 90)] if task == "A" else [(90, -30), (90, 0)])
    ):
        sc.frame_set(int(f), subframe=f % 1)
        close = i >= len(poses)
        for n in qa.PARTS:
            sc.objects[n].hide_render = close and (
                n != "Body" if task == "A" else n == "Veil" and a == 0
            )
        p = rig.pose.bones["Pelvis"].head
        center = Vector((0, p.y, 0.05))
        if close:
            center = (
                Vector((0, p.y, 0.012)) if task == "A" else Vector((0, -0.005, 0.070))
            )
        cam.data.ortho_scale = 0.05 if close else 0.118
        angle = math.radians(a)
        cam.location = center + Vector((math.sin(angle), -math.cos(angle), 0.13)) * 0.25
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        sc.render.filepath = str(dst / f"{i:02}-{f}-{a}.png")
        bpy.ops.render.render(write_still=True)


def run(tag, case, take):
    task, mode = case
    dst = OUT / case / take / tag
    dst.mkdir(parents=True, exist_ok=False)
    start = time.perf_counter()
    sc = qa.open_scene(OUT / (tag + ".blend"))
    rig = sc.objects["ARM_Queen"]
    build(sc, rig, task, mode, take == "raw")
    if take == "probe":
        sc.frame_end = 3
    path = dst / "motion.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    keyed = time.perf_counter()
    sc = qa.open_scene(path)
    rig = sc.objects["ARM_Queen"]
    if take == "raw":
        shots(sc, rig, task, dst)
        print(case, tag, take, time.perf_counter() - start, flush=True)
        return
    verify_export(sc, rig, task, mode, dst, start, keyed)
    if take != "probe":
        before = time.perf_counter()
        sc = qa.open_scene(path)
        shots(sc, sc.objects["ARM_Queen"], task, dst)
        print("shots", time.perf_counter() - before, flush=True)


def verify_export(sc, rig, task, mode, dst, start, keyed):
    path = dst / "motion.blend"
    tracks = []
    for f in range(sc.frame_end + 1):
        sc.frame_set(f)
        tracks.append(
            {
                n: list(rig.pose.bones[n].head * 1000)
                for n in ("Root", "Pelvis", "Foot_L", "Foot_R", "Hand_R", "Head")
            }
        )
    if task == "B":
        rows, morphs, contacts = qa.measure(sc)
    else:
        rows, morphs, contacts = [], [], {}
        if mode == "2":
            # Export copy only. Preserve 30 Hz markers in the editable BLEND.
            anim = rig.animation_data
            curves = (
                anim.action.layers[0].strips[0].channelbag(anim.action_slot).fcurves
            )
            for c in curves:
                for k in c.keyframe_points:
                    k.co.x *= 4
                c.update()
            sc.frame_end *= 4
            sc.render.fps *= 4
        for f in range(sc.frame_end + 1):
            sc.frame_set(f)
            xyz = qa.evaluate(sc, qa.PARTS)
            rows.append(
                {n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in xyz.items()}
            )
            morphs.append(
                {
                    n: [k.value for k in list(keys.key_blocks)[1:]]
                    for n in qa.PARTS
                    if (keys := sc.objects[n].data.shape_keys)
                }
            )
        if len(rows) > 212:
            np.testing.assert_allclose(
                np.subtract(tracks[212]["Root"], tracks[92]["Root"]),
                [0, -60, 0],
                atol=0.001,
            )
    checked = time.perf_counter()
    sha = qa.export_motion(sc, rows, morphs, dst)
    baked = time.perf_counter()
    report = {
        "blend": qa.digest(path),
        "glb": sha,
        "tracks": tracks,
        "contacts": contacts,
        "seconds": [keyed - start, checked - keyed, baked - checked],
    }
    (dst / "result.json").write_text(json.dumps(report))
    print(task + mode, dst.name, report["seconds"], flush=True)


def prepare(out=OUT):
    if any((out / name).exists() for name in ("Master.blend", "20.blend", "base")):
        raise FileExistsError("Use a fresh trial folder")
    for tag in ("Master", "20"):
        start = time.perf_counter()
        sc, _ = qa.prepare_rig(tag, out / "base")
        qa.attach_throne(sc)
        path = out / (tag + ".blend")
        bpy.ops.wm.save_as_mainfile(filepath=str(path))
        print(
            tag,
            time.perf_counter() - start,
            qa.digest(path),
            qa.digest(qa.SOURCE),
            qa.digest(qa.THRONE),
            flush=True,
        )


def check(cases, out=OUT):
    from cheek_review import intersections

    cheek.CLIPS = {"Lewis_R": (0, 180)}
    for case in cases or ["B2", "B1", "A1", "A2", "A3"]:
        for tag in ["20", "Master"]:
            folder = out / case / TAKES[case] / tag
            if not (folder / "motion.blend").exists():
                raise FileNotFoundError(folder)
            sc = qa.open_scene(folder / "motion.blend")
            start = time.perf_counter()
            if case[0] == "B":
                intersections(sc, tag, folder)
            else:
                rest = qa.positions(sc.objects["Body"]) * 1000
                x, y, z = rest.T
                result = {}
                for side, s in [("L", 1), ("R", -1)]:
                    sole = (z < 1) & (x * s > 0)
                    for i in range(7):
                        if (i % 2 == 0) == (side == "L"):
                            continue
                        for region, mask in [
                            ("toe", y < np.quantile(y[sole], 0.25)),
                            ("heel", y > np.quantile(y[sole], 0.75)),
                        ]:
                            frames = []
                            for tick in range(16, 41):
                                t = 103 + i * 14 + tick / 4
                                sc.frame_set(int(t), subframe=t % 1)
                                frames.append(
                                    qa.evaluate(sc, ["Body"])["Body"][sole & mask]
                                )
                            result[side + str(i) + region] = float(
                                np.max(
                                    np.linalg.norm(np.array(frames) - frames[0], axis=2)
                                )
                            )
                print(case, tag, result, flush=True)
                (folder / "stance.json").write_text(json.dumps(result))
            print(case, tag, time.perf_counter() - start, flush=True)


def summary():
    root = OUT
    summary = {}
    for case, take in TAKES.items():
        for level in ["20", "Master"]:
            d = root / case / take / level
            r = json.loads((d / "result.json").read_text())
            tracks = r["tracks"]
            for ext in ("blend", "glb"):
                if qa.digest(d / ("motion." + ext)) != r[ext]:
                    raise ValueError(d)
            m = summary[f"{case}/{take}/{level}"] = {
                k: r[k] for k in ["glb", "blend", "seconds"]
            }
            m["bytes"] = (d / "motion.glb").stat().st_size
            for n in ("Pelvis", "Head", "Hand_R", "Foot_R", "Foot_L", "Root"):
                x = np.array([t[n] for t in tracks])
                a = np.linalg.norm(np.diff(x, n=2, axis=0), axis=1)
                m[n] = {
                    "peakSpeed": np.linalg.norm(np.diff(x, axis=0), axis=1).max(),
                    "rmsAccel": np.sqrt(np.mean(a * a)),
                    "peakAccel": a.max(),
                    "frame": int(a.argmax() + 1),
                }
            if case.startswith("A"):
                m["slide"] = max(json.loads((d / "stance.json").read_text()).values())
                m["travel"] = np.subtract(
                    tracks[212]["Root"], tracks[92]["Root"]
                ).tolist()
            else:
                c = json.loads((d / (level + "-contacts.json")).read_text())["Lewis_R"]
                m["chinMin"] = min(t["chinHeightMm"] for t in c.values())
                m["veil"] = [c[f]["veil"] for f in ["90", "111.5", "120"]]
                m["gap125"] = r["contacts"]["Lewis_R"]["125"]["handGap"]
            print(
                case,
                level,
                [round(x, 2) for x in m["seconds"]],
                round(m["Hand_R"]["peakAccel"], 5),
                m.get("slide"),
                m.get("chinMin"),
                m.get("veil"),
                m.get("gap125"),
            )
    (root / "manifest.json").write_text(json.dumps(summary, indent=2))


if __name__ == "__main__":
    take, *cases = sys.argv[sys.argv.index("--") + 1 :]
    if not set(cases) <= TAKES.keys():
        raise ValueError(cases)
    if take == "base":
        prepare()
    elif take == "check":
        check(cases)
    elif take == "summary":
        summary()
    elif (
        (take == "raw" and cases and set(cases) <= {"A2", "B2", "A3"})
        or (take == "probe" and cases == ["A1"])
        or (cases and all(TAKES[c] == take for c in cases))
    ):
        for case in cases:
            for tag in ("20", "Master"):
                run(tag, case, take)
    else:
        raise ValueError("See docs/validation/stage-6a.md for the take and case IDs")
