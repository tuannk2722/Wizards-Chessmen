"""Build self-contained Queen work scenes from the two ADR-033 recipes."""

import hashlib
import json
import re
import sys
import time
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import queen_pose as pose
import trial_6a as trial
from characters.queen.rig_checks import skin_digest
from review_camera import review_camera

qa = trial.qa
CASES = {"A1": (37, 92, 138, 212), "B2": (48, 78.5, 82, 90, 105, 111.5, 120)}
VIEWS = {
    "Front": (0, -1, 0.13),
    "Left": (1, 0, 0.13),
    "Right": (-1, 0, 0.13),
    "Back": (0, 1, 0.13),
    "Review": (-0.6, -0.8, 0.13),
    "Play": (-0.55, -0.85, 1.15),
}


def stage(sc, rig, case):
    sc["6B"] = case
    # Keep the floor separate from the export selection.
    mesh = bpy.data.meshes.new("Floor")
    mesh.from_pydata(
        [(x * 0.03, y * 0.03, 0) for y in range(-7, 6, 2) for x in range(-5, 6, 2)],
        [],
        [(i, i + 1, i + 7, i + 6) for i in range(36) if i % 6 != 5],
    )
    floor = bpy.data.objects.new("Floor", mesh)
    sc.collection.objects.link(floor)
    floor.color = (0.085, 0.125, 0.14, 1)
    floor.hide_select = True
    floor.show_wire = True
    for name in qa.PARTS:
        sc.objects[name].color = (
            (0.22, 0.51, 0.5, 1) if name == "ThroneMesh" else (0.88, 0.71, 0.46, 1)
        )
    center = Vector((0, -0.034 if case == "A1" else 0, 0.049))
    for name, offset in VIEWS.items():
        cam = review_camera(sc, 640)
        cam.name = "6B_" + name
        cam.data.ortho_scale = 0.195 if case == "A1" else 0.132
        cam.location = center + Vector(offset) * 0.26
        cam.rotation_euler = (center - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.hide_select = True
    sc.camera = sc.objects["6B_Review"]
    groups = rig.data.collections
    for name in ("Root", "Pelvis", "Spine", "Chest", "Neck", "Head"):
        bone = rig.data.bones["CTRL_" + name]
        groups["Body"].assign(bone)
        groups["FK"].unassign(bone)
    groups["IK"].is_visible = False
    text = bpy.data.texts.new("6B.py")
    text.write(Path(pose.__file__).read_text(encoding="utf8"))
    for screen in bpy.data.screens:
        for area in screen.areas:
            view = area.spaces.active
            if area.type == "TEXT_EDITOR":
                view.text = text
            if area.type == "VIEW_3D":
                view.clip_start = 0.001
                view.region_3d.view_distance = 0.17
                view.region_3d.view_location = center
                view.region_3d.view_rotation = sc.camera.rotation_euler.to_quaternion()
                view.region_3d.view_perspective = "CAMERA"
                view.shading.color_type = "OBJECT"
                view.overlay.show_overlays = False
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.pose.select_all(action="DESELECT")


def asset(sc, rig, frame, label):
    sc.frame_set(frame)
    anim = rig.animation_data
    original, slot = anim.action, anim.action_slot
    action = bpy.data.actions.new(label)
    anim.action = action
    for bone in pose.fingers(rig, "R"):
        bone.keyframe_insert(data_path="rotation_euler", frame=1)
    hand = rig.pose.bones["CTRL_Hand_R"]
    for key in pose.CHANNELS:
        hand.keyframe_insert(data_path=f'["{key}"]', frame=1)
    action.asset_mark()
    action.asset_data.description = f"Ngón phải · {sc['6B']} · {frame}"
    anim.action = original
    anim.action_slot = slot


def create(root, case, level):
    dst = root / case / trial.TAKES[case] / level
    dst.mkdir(parents=True)
    start = time.perf_counter()
    sc = qa.open_scene(root / (level + ".blend"))
    rig = sc.objects["ARM_Queen"]
    skin = skin_digest(sc)
    trial.build(sc, rig, *case, False)
    stage(sc, rig, case)
    asset(sc, rig, 0, "Seat_R")
    asset(
        sc,
        rig,
        CASES[case][2 if case == "A1" else 3],
        "Walk_R" if case == "A1" else "Cheek_R",
    )
    sc.frame_set(0)
    path = dst / "motion.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    keyed = time.perf_counter()
    sc = qa.open_scene(path)
    rig = sc.objects["ARM_Queen"]
    if (
        skin_digest(sc) != skin
        or sc.render.fps != 30
        or not rig.animation_data.action_slot
    ):
        raise ValueError("Rig or Action changed")
    if any(i.source == "FILE" and not i.packed_file for i in bpy.data.images):
        raise ValueError("Unpacked image")
    trial.verify_export(sc, rig, *case, dst, start, keyed)


def check_pose(sc, rig, case, dst):
    # Test the actual embedded script without executing arbitrary file contents.
    if (
        bpy.data.texts["6B.py"].as_string().strip()
        != Path(pose.__file__).read_text(encoding="utf8").strip()
    ):
        raise ValueError("Rebuild after editing queen_pose.py")
    import runpy

    runpy.run_path(pose.__file__, run_name="__main__")
    if not pose.QUEEN_PT_pose.poll(bpy.context):
        raise ValueError("Expected Queen in Pose Mode")
    groups = rig.data.collections
    sizes = {
        key: len(groups[key].bones) for key in ("Body", "FK", "IK", "Fingers", "Cloth")
    }
    if list(sizes.values()) != [6, 14, 12, 30, 10]:
        raise ValueError(sizes)
    results = {"groups": sizes, "switches": []}

    def difference(before):
        after = qa.evaluate(sc, qa.PARTS)
        return max(
            float(np.linalg.norm(after[n] - points, axis=1).max())
            for n, points in before.items()
        )

    for f in (0, *CASES[case]):
        sc.frame_set(int(f), subframe=f % 1)
        before = qa.evaluate(sc, qa.PARTS)
        for limb in ("Hand_L", "Hand_R", "Foot_L", "Foot_R"):
            for mode in ("IK", "FK"):
                mm, axis = pose.switch(rig, limb)
                error = difference(before)
                if not error < 0.01:
                    raise ValueError((case, f, limb, mode, error))
                results["switches"].append(
                    {
                        "frame": f,
                        "limb": limb,
                        "mode": mode,
                        "jointMm": mm,
                        "axis": axis,
                        "meshMm": error,
                    }
                )

    # Pose editing in memory only. Check the mirrored channels, then restore from the asset.
    sc.frame_set(138 if case == "A1" else 90)
    p = rig.pose.bones

    def rotations(side):
        return np.array([b.rotation_euler[:] for b in pose.fingers(rig, side)])

    original = rotations("R")
    saved = p["Pelvis"].matrix.copy()
    before = qa.evaluate(sc, qa.PARTS)
    p["CTRL_Index_02_R"].rotation_euler.y += 0.12
    p["CTRL_Hand_R"]["Grip"] = 0.08
    pose.update(rig)
    results["editMm"] = difference(before)
    if results["editMm"] < 0.01:
        raise ValueError("No finger response")
    for side in ("R", "L"):
        if bpy.ops.pose.queen_work(part=side) != {"FINISHED"}:
            raise ValueError("Mirror failed")
        np.testing.assert_allclose(
            rotations("L"), rotations("R") * [1, -1, -1], atol=1e-6
        )
        np.testing.assert_allclose(p["Pelvis"].matrix, saved, atol=1e-6)
        np.testing.assert_allclose(p["CTRL_Hand_L"]["Grip"], 0.08)
    for name in ("Seat_R", "Walk_R" if case == "A1" else "Cheek_R"):
        action = bpy.data.actions[name]
        if not action.asset_data or len(action.slots) != 1:
            raise ValueError(name)
        rig.pose.apply_pose_from_action(action, evaluation_time=1)
        pose.update(rig)
    np.testing.assert_allclose(rotations("R"), original, atol=1e-6)
    sleeve = qa.evaluate(sc, ["Sleeve_R"])
    p["CTRL_Cuff_R"].rotation_euler.x += 0.1
    pose.update(rig)
    results["cuffMm"] = difference(sleeve)
    if results["cuffMm"] < 0.01:
        raise ValueError("No cuff response")
    (dst / "pose.json").write_text(json.dumps(results, indent=2))


def check_edit(root, case, level):
    """Recover an edited IK pose as FK, then save and reapply an isolated finger edit."""
    folder = root / case / trial.TAKES[case] / level
    dst = folder / "edit"
    dst.mkdir()
    sc = qa.open_scene(folder / "motion.blend")
    rig = sc.objects["ARM_Queen"]
    frame = 138 if case == "A1" else 90
    sc.frame_set(frame)
    results = {}
    for end in ("Hand_L", "Hand_R", "Foot_L", "Foot_R"):
        pose.switch(rig, end)
        target = rig.pose.bones["CTRL_IK_" + end]
        start = rig.pose.bones[end].head.copy()
        target.location.z += 0.0003
        pose.update(rig)
        moved = (rig.pose.bones[end].head - start).length * 1000
        if moved < 0.1:
            raise ValueError((end, moved))
        if end.startswith("Hand"):
            pose.switch(rig, end, sync_only=True)
        before = qa.evaluate(sc, qa.PARTS)
        joint, axis = pose.switch(rig, end)
        after = qa.evaluate(sc, qa.PARTS)
        delta = max(
            float(np.linalg.norm(after[n] - xyz, axis=1).max())
            for n, xyz in before.items()
        )
        if not delta < 0.01:
            raise ValueError((end, delta))
        results[end] = {
            "movedMm": moved,
            "jointMm": joint,
            "axis": axis,
            "meshMm": delta,
        }

    # Keep the contact pose and the original clip untouched. Test only on a copy.
    sc = qa.open_scene(folder / "motion.blend")
    rig = sc.objects["ARM_Queen"]
    sc.frame_set(frame)
    bone = rig.pose.bones["CTRL_Index_02_R"]
    expected = bone.rotation_euler.y + 0.12
    bone.rotation_euler.y = expected
    bone.keyframe_insert(data_path="rotation_euler", index=1, frame=frame)
    asset(sc, rig, frame, "Test_R")
    path = dst / "pose.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    sc = qa.open_scene(path)
    rig = sc.objects["ARM_Queen"]
    sc.frame_set(0)
    stable = {
        b.name: b.matrix.copy()
        for b in rig.pose.bones
        if b.name in ("Pelvis", "Foot_L", "Foot_R", "Hand_L", "Hand_R")
    }
    throne = sc.objects["ThroneMesh"].matrix_world.copy()
    rig.pose.apply_pose_from_action(bpy.data.actions["Test_R"], evaluation_time=1)
    pose.mirror(rig, "R")
    for side, sign in (("R", 1), ("L", -1)):
        np.testing.assert_allclose(
            rig.pose.bones["CTRL_Index_02_" + side].rotation_euler.y,
            expected * sign,
            atol=1e-6,
        )
    for name, matrix in stable.items():
        np.testing.assert_allclose(rig.pose.bones[name].matrix, matrix, atol=1e-6)
    np.testing.assert_allclose(sc.objects["ThroneMesh"].matrix_world, throne, atol=1e-6)
    (dst / "result.json").write_text(json.dumps(results, indent=2))


def review(root, case, level):
    folder = root / case / trial.TAKES[case] / level
    path = folder / "motion.blend"
    if qa.digest(path) != json.loads((folder / "result.json").read_text())["blend"]:
        raise ValueError("Work file changed")
    dst = folder / "review"
    dst.mkdir()
    sc = qa.open_scene(path)
    check_pose(sc, sc.objects["ARM_Queen"], case, dst)
    sc = qa.open_scene(path)
    sc.frame_set(138 if case == "A1" else 90)
    sc.render.resolution_percentage = 60
    for name in VIEWS:
        sc.camera = sc.objects["6B_" + name]
        sc.render.filepath = str(dst / (name + ".png"))
        bpy.ops.render.render(write_still=True)
    sc.objects["Floor"].hide_render = True
    trial.shots(sc, sc.objects["ARM_Queen"], case[0], dst)
    # Each planned view differs. Workbench can repeat the preceding image
    # even though the output path and frame metadata have advanced.
    seen = {}
    for image in sorted(dst.glob("*.png")):
        data = bpy.data.images.load(str(image), check_existing=False)
        try:
            pixels = np.empty(len(data.pixels), dtype=np.float32)
            data.pixels.foreach_get(pixels)
            digest = hashlib.sha256(pixels).digest()
            if digest in seen:
                raise ValueError(f"Duplicate views: {seen[digest]} and {image}")
            seen[digest] = image
        finally:
            bpy.data.images.remove(data)
    if len(seen) != len(VIEWS) + 11:
        raise ValueError(f"Missing views in {dst}")


if __name__ == "__main__":
    take, op, *args = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch(r"[a-zA-Z0-9_-]+", take):
        raise ValueError(take)
    root = qa.ROOT / "artifacts/6b" / take
    if op == "base":
        root.mkdir(parents=True)
        trial.prepare(root)
    elif op == "contacts":
        trial.check(CASES, root)
    elif op in ("build", "review", "edit"):
        operation = {"build": create, "review": review, "edit": check_edit}[op]
        if set(args) - {case + level for case in CASES for level in ("20", "Master")}:
            raise ValueError(args)
        for case in CASES:
            for level in ("20", "Master"):
                if not args or case + level in args:
                    operation(root, case, level)
    else:
        raise ValueError(op)
