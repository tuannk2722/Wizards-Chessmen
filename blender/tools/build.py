"""Create the authoring model and export static review poses from pinned inputs."""

import json
import shutil
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from pipeline.interaction.attachments import attach_prop
from pipeline.materials.normal_map import normalize_material
from pipeline.sources import ASSETS, digest, master
from props import throne

PROP_FINISHERS = {"throne": throne.finish}


def finish_prop(key, mesh, spec):
    if key in PROP_FINISHERS:
        PROP_FINISHERS[key](mesh, spec)


def save_model(path):
    scene = bpy.context.scene
    corners = [
        obj.matrix_world @ Vector(p)
        for obj in scene.objects
        if obj.type == "MESH"
        for p in obj.bound_box
    ]
    low, high = (
        Vector(tuple(map(min, zip(*corners)))),
        Vector(tuple(map(max, zip(*corners)))),
    )
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = 0.0001
                space.overlay.show_extras = False
                space.region_3d.view_location = (low + high) / 2
                space.region_3d.view_distance = max(high - low) * 2.25
                space.region_3d.view_rotation = Vector((-0.4, 1, -0.16)).to_track_quat(
                    "-Z", "Y"
                )
    bpy.context.preferences.filepaths.save_version = 0
    for image in bpy.data.images:
        if image.type == "IMAGE":
            image.filepath_raw = bpy.path.relpath(
                bpy.path.abspath(image.filepath), start=str(path.parent)
            )
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    for image in bpy.data.images:
        if image.type != "IMAGE":
            continue
        local = Path(bpy.path.abspath(image.filepath)).resolve()
        if (
            not image.packed_file
            or not image.filepath.startswith("//")
            or local.parent != path.parent / "textures"
            or not local.is_file()
            or local.read_bytes() != image.packed_file.data
        ):
            raise ValueError(f"External image: {image.filepath}")


def publish_model(directory):
    model = directory / "model.blend"
    if model.exists():
        shutil.copy2(model, directory / "model.blend1")
    (directory / "model.pending.blend").replace(model)
    return digest(model)


def save_prop(folder, source):
    spec = json.loads((folder / "prop.json").read_text(encoding="utf-8"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = spec["root"]
    scene.unit_settings.length_unit = "MILLIMETERS"
    with bpy.data.libraries.load(str(master(source))) as (_, target):
        target.objects = [spec["sourceObject"]]
    (mesh,) = target.objects
    mesh.parent = None
    mesh.name = mesh.data.name = spec["name"]
    scene.collection.objects.link(mesh)
    normalize_material(mesh, folder / "textures")
    finish_prop(folder.name, mesh, spec)
    attach_prop(scene.collection, mesh, None, spec)
    bpy.context.view_layer.update()
    save_model(folder / "model.pending.blend")
    expected = {spec["root"], spec["name"], *spec["socketsMm"]}
    if set(bpy.context.scene.objects.keys()) != expected:
        raise ValueError(f"Prop hierarchy changed: {folder}")


def build(character):
    import rig_queen
    from motion_queen import APPROVED, geometry, standing
    from posture_queen import THRONE, ensure_approved

    if character != "queen":
        raise ValueError(character)
    directory = ASSETS / "characters" / character
    spec = json.loads((directory / "character.json").read_text(encoding="utf8"))
    if (
        spec["id"] != character
        or spec["schemaVersion"] != 1
        or set(spec["parts"]) != set(standing.PARTS)
    ):
        raise ValueError("Invalid Queen configuration")
    if not THRONE.exists():
        save_prop(THRONE.parent, spec["referencePoses"]["seat"]["source"])
        ensure_approved(THRONE.parent / "model.pending.blend")
        publish_model(THRONE.parent)
    ensure_approved()
    scene = standing.build()
    scene.name = "Queen_Model"
    if geometry(scene) != APPROVED:
        raise ValueError("Unapproved sculpt")
    save_model(directory / "model.pending.blend")
    rig_queen.build(publish_model=True)
    from preview_support import catalog

    catalog(spec)


if __name__ == "__main__":
    build(sys.argv[sys.argv.index("--") + 1])
