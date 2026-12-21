"""Save and reopen authoring scenes with verified local textures."""

import json
import shutil
from pathlib import Path

import bpy
from mathutils import Vector
from pipeline.interaction.attachments import attach_prop
from pipeline.materials.normal_map import normalize_material
from pipeline.sources import master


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


def save_prop(folder, source, finish):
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
    finish(mesh, spec)
    attach_prop(scene.collection, mesh, None, spec)
    bpy.context.view_layer.update()
    save_model(folder / "model.pending.blend")
    expected = {spec["root"], spec["name"], *spec["socketsMm"]}
    if set(bpy.context.scene.objects.keys()) != expected:
        raise ValueError(f"Prop hierarchy changed: {folder}")
