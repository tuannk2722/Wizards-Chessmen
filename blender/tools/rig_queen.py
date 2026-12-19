"""Build and reopen the approved T master, without using validation files as inputs."""
import json
from pathlib import Path
import shutil
import sys

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.queen import binding, master as queen, prepare, shoulder, support
from pipeline.sources import ASSETS, REPORTS, digest, master
from pipeline.validation.queen_rig import verify, verify_support
from pipeline.validation.static import corners
from props import throne

DIRECTORY = ASSETS / "characters/queen"
MODEL = DIRECTORY / "model.blend"
PENDING = DIRECTORY / "rig.pending.blend"
OUTPUT = DIRECTORY / "rig.blend"
SEATED = DIRECTORY / "seated.blend"
CHAIR = ASSETS / "props/throne/model.blend"


def open_file(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    return bpy.context.scene


def build():
    spec = json.loads((DIRECTORY / "character.json").read_text(encoding="utf-8"))
    rest = master(spec["poses"]["rest"]["source"])
    scene = open_file(rest)
    source = {part["name"]: corners(scene.objects[key]) for key, part in spec["parts"].items()}
    seat = master(spec["poses"]["seat"]["source"])
    scene = open_file(seat)
    reference = {}
    for key in ("figure", "fabric"):
        name = spec["parts"][key]["name"]
        reference[name], triangles, _ = corners(scene.objects[key])
        np.testing.assert_array_equal(triangles, source[name][1])
    prop = json.loads(CHAIR.with_name("prop.json").read_text(encoding="utf-8"))
    throne.finish(scene.objects[prop["sourceObject"]], prop)
    chair = corners(scene.objects[prop["sourceObject"]])
    guides = prepare.anatomy(spec)
    scene = open_file(MODEL)
    prepare.verify_saved(scene, guides)
    for name, xyz in guides.items():
        np.testing.assert_allclose(scene.objects[name].location, xyz, atol=1e-8)
    for name, ref in source.items():
        obj = scene.objects[name]
        if obj.modifiers or obj.vertex_groups or obj.data.shape_keys:
            raise ValueError(name)
        for before, after in zip(ref, corners(obj)):
            np.testing.assert_array_equal(before, after)
    shoulder.tailor(scene)
    scene.name = "Queen_Master"
    rig = queen.create(scene, guides)
    dims = binding.skeleton(guides)
    support.install(scene, rig, dims, reference)
    rig["bind"] = "T"
    rig["seat_sha256"] = digest(seat)
    rig["source_sha256"] = digest(MODEL)
    bpy.ops.object.mode_set(mode="POSE")
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.overlay.show_relationship_lines = False
                space.overlay.show_bones = True
                space.region_3d.view_perspective = "ORTHO"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(PENDING), compress=True)
    saved = open_file(PENDING)
    report = verify(saved, dims)
    if report["failures"]:
        raise ValueError(report["failures"])
    saved = open_file(PENDING)
    support.supported(saved, saved.objects["ARM_Queen"], dims)
    with bpy.data.libraries.load(str(CHAIR)) as (_, data):
        data.objects = ["ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R"]
    collection = bpy.data.collections.new("COL_Throne")
    saved.collection.children.link(collection)
    for obj in data.objects:
        collection.objects.link(obj)
    bpy.context.view_layer.update()
    for original, actual in zip(chair, corners(saved.objects["ThroneMesh"])):
        np.testing.assert_array_equal(original, actual)
    seated = SEATED.with_suffix(".pending.blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(seated), compress=True)
    report["support"] = verify_support(open_file(seated))
    report.update(seated=digest(seated), seatSource=digest(seat), throne=digest(CHAIR))
    report.update(source=digest(MODEL), sha256=digest(PENDING), blender=bpy.app.version_string)
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / "queen-rig.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    for pending, target in ((seated, SEATED), (PENDING, OUTPUT)):
        if target.exists():
            shutil.copy2(target, target.with_suffix(".blend1"))
        pending.replace(target)
    print("Verified", OUTPUT, report["controls"], "controls", report["deformation"], "deform bones")


if __name__ == "__main__":
    build()
