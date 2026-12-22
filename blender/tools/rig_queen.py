"""Publish the locked mesh and editable standing and supported rigs as one set."""

import json
import shutil
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen import master, posture
from characters.queen.binding import SIDES
from motion_queen import APPROVED, evaluate, geometry, open_scene, standing
from pipeline.character import load_character
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import ASSETS, REPORTS, digest
from posture_queen import bind, check_contacts
from props.throne import THRONE, attach_throne

DIRECTORY = ASSETS / "characters/queen"


def prepare(spec):
    from pipeline.export.authoring import publish_model, save_model, save_prop
    from preview_support import catalog
    from props import throne
    from props.throne import ensure_approved

    if set(spec["parts"]) != set(standing.PARTS):
        raise ValueError("Invalid Queen layers")
    if not THRONE.exists():
        save_prop(
            THRONE.parent, spec["referencePoses"]["seat"]["source"], throne.finish
        )
        # save_prop reopens the pending file. Library checks need a different scene.
        bpy.ops.wm.read_factory_settings(use_empty=True)
        ensure_approved(THRONE.parent / "model.pending.blend")
        publish_model(THRONE.parent)
    ensure_approved()
    scene = standing.build(spec["source"])
    for layer, names in spec["collections"].items():
        if set(scene.collection.children[layer].objects.keys()) != set(names):
            raise ValueError("Wrong Queen hierarchy: " + layer)
    scene.name = "Queen_Model"
    if geometry(scene) != APPROVED:
        raise ValueError("Unapproved sculpt")
    save_model(DIRECTORY / "model.pending.blend")
    build(publish_model=True)
    catalog(spec)


def verify(scene, seated=False):
    if geometry(scene) != APPROVED:
        raise ValueError("Changed rest geometry")
    parts = standing.PARTS + (("ThroneMesh",) if seated else ())
    rest = {n: positions(scene.objects[n]) * 1000 for n in parts}
    faces = {}
    for name in parts:
        mesh = scene.objects[name].data
        mesh.calc_loop_triangles()
        faces[name] = values(mesh.loop_triangles, "vertices", 3)
    standing.verify_body(rest, faces)
    pts = evaluate(scene, parts)
    if not seated:
        for name in parts:
            np.testing.assert_allclose(
                pts[name], rest[name], atol=0.001, rtol=0, err_msg=name
            )
    errors, supports = check_contacts(pts, rest, faces, 0 if seated else 92)
    if errors:
        raise ValueError(errors)
    return pts, supports


def apply_pose(scene, seated):
    rig = scene.objects["ARM_Queen"]
    arms = {s: posture.arm(sign) for s, sign in SIDES.items()}
    posture.pose(scene, 0 if seated else 92, arms)
    action = rig.animation_data.action
    rig.animation_data.action = None
    bpy.data.actions.remove(action)
    if not seated:
        for key in ("Pelvis", "SkirtHem"):
            rig.pose.bones["CTRL_" + key].location = (0, 0, 0)
    rig.update_tag()
    bpy.context.view_layer.update()


def build(publish_model=False):
    names = ["rig", "seated"]
    if publish_model:
        names.insert(0, "model")
    pending = {n: DIRECTORY / (n + ".pending.blend") for n in names}
    source = pending.get("model", DIRECTORY / "model.blend")
    scene = open_scene(source)
    verify(scene)
    rig = bind(scene)
    posture.setup(scene)
    apply_pose(scene, False)
    bpy.data.orphans_purge(do_recursive=True)
    master.extend(rig)
    rig["bind"] = "Front"
    rig["source_sha256"] = digest(source)
    scene.frame_end = scene.frame_start = 1
    scene.frame_set(1)
    scene.name = "Queen_Master"
    standing.preview_settings()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_overlays = True
                space.overlay.show_relationship_lines = False
                space.overlay.show_extras = False
                space.overlay.show_bones = True
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.wm.save_as_mainfile(filepath=str(pending["rig"]), compress=True)
    scene = open_scene(pending["rig"])
    verify(scene)
    rig = scene.objects["ARM_Queen"]
    report = {
        "geometry": APPROVED,
        "source": digest(source),
        "sha256": digest(pending["rig"]),
        "controls": sum(b.name.startswith("CTRL_") for b in rig.data.bones),
        "deformation": sum(b.use_deform for b in rig.data.bones),
    }
    from characters.queen.rig_checks import verify as check_rig

    report["ikMm"] = check_rig(scene)
    bpy.ops.object.mode_set(mode="OBJECT")
    scene.name = "Queen_Seated"
    attach_throne(scene)
    apply_pose(scene, True)
    standing.preview_settings()
    before, _ = verify(scene, True)
    bpy.ops.wm.save_as_mainfile(filepath=str(pending["seated"]), compress=True)
    after, supports = verify(open_scene(pending["seated"]), True)
    for name in after:
        np.testing.assert_allclose(
            before[name], after[name], atol=0.001, rtol=0, err_msg=name
        )
    report.update(
        seated=digest(pending["seated"]),
        throne=digest(THRONE),
        supports=supports,
        blender=bpy.app.version_string,
    )
    for name in names:
        target = DIRECTORY / (name + ".blend")
        if target.exists():
            shutil.copy2(target, target.with_suffix(".blend1"))
    for name, path in pending.items():
        path.replace(DIRECTORY / (name + ".blend"))
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / "queen-rig.json").write_text(
        json.dumps(report, indent=2), encoding="utf8"
    )
    print(report)


def check_sync():
    from characters.queen.rig_checks import check_bind

    # Only compare saved outputs. No production step reads these QA files.
    rest, _ = verify(open_scene(DIRECTORY / "model.blend"))
    seated, _ = verify(open_scene(DIRECTORY / "seated.blend"), True)
    for path, frames in [
        (DIRECTORY / "rig.blend", [0]),
        (DIRECTORY / "seated.blend", [0]),
        (REPORTS / "queen-motion/motion.blend", [0, 907]),
        (REPORTS / "queen-motion/standing.blend", [0, 72, 150]),
        (REPORTS / "queen-posture/motion.blend", [0, 92, 196]),
    ]:
        scene = open_scene(path)
        if geometry(scene) != APPROVED:
            raise ValueError(path)
        check_bind(scene)
        for frame in frames:
            scene.frame_set(frame)
            seat = "ThroneMesh" in scene.objects and frame != 92
            actual = evaluate(scene, standing.PARTS)
            for n, xyz in actual.items():
                target = seated[n] if seat else rest[n]
                if frame == 92:
                    target = target + (0, -23, 0)
                np.testing.assert_allclose(
                    xyz, target, atol=0.001, rtol=0, err_msg=f"{path} {frame} {n}"
                )
        print("Synchronized", path, frames, flush=True)


def check_studies():
    from characters.queen.rig_checks import check_bind, skin_digest
    from pipeline.validation.runtime import verify_trial

    lock = json.loads((DIRECTORY / "studies.json").read_text())
    reference = open_scene(REPORTS / "queen-runtime/20.blend")
    reduced = geometry(reference), skin_digest(reference)
    for name, end in (("grip", 1111), ("gait", 300), ("lift", 481)):
        for level in ("20", "Master"):
            folder = REPORTS / ("queen-" + name)
            stem = level + "-" + name
            payload = stem + ".glb"
            verify_trial(folder / payload, lock[payload], f"queen-{name}/{payload}")
            scene = open_scene(folder / (stem + ".blend"))
            if (scene.frame_start, scene.frame_end, scene.render.fps) != (0, end, 30):
                raise ValueError(f"Timeline mismatch: {stem}")
            if level == "Master":
                check_bind(scene)
                if geometry(scene) != APPROVED:
                    raise ValueError(f"Changed Front mesh: {stem}")
            elif (geometry(scene), skin_digest(scene)) != reduced:
                raise ValueError(f"Changed 20k mesh or weights: {stem}")
            print("Synchronized", stem, flush=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if args == ["--check-sync"]:
        check_sync()
    elif args == ["--check-studies"]:
        check_studies()
    elif args in ([], ["--catalog"]):
        if not args:
            build()
        from preview_support import CONFIG, catalog

        catalog(load_character(CONFIG, "queen"))
    else:
        raise ValueError(args)
