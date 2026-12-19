"""Create the authoring model and export static review poses from pinned inputs."""
import json
import shutil
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.queen import prepare as queen
from props import throne
from pipeline.export.preview import export_preview
from pipeline.interaction.attachments import attach_prop
from pipeline.materials.normal_map import normalize_material
from pipeline.sources import ASSETS, REPORTS, ROOT, digest, master

PREPARERS = {"queen": queen}
PROP_FINISHERS = {"throne": throne.finish}


def finish_prop(key, mesh, spec):
    if key in PROP_FINISHERS:
        PROP_FINISHERS[key](mesh, spec)


def save_model(path):
    scene = bpy.context.scene
    corners = [obj.matrix_world @ Vector(p) for obj in scene.objects
               if obj.type == "MESH" for p in obj.bound_box]
    low, high = Vector(tuple(map(min, zip(*corners)))), Vector(tuple(map(max, zip(*corners))))
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = .0001
                space.overlay.show_extras = False
                space.region_3d.view_location = (low + high) / 2
                space.region_3d.view_distance = max(high - low) * 2.25
                space.region_3d.view_rotation = Vector((-.4, 1, -.16)).to_track_quat("-Z", "Y")
    bpy.context.preferences.filepaths.save_version = 0
    for image in bpy.data.images:
        if image.type == "IMAGE":
            image.filepath_raw = bpy.path.relpath(bpy.path.abspath(image.filepath), start=str(path.parent))
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, relative_remap=False)
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    for image in bpy.data.images:
        if image.type != "IMAGE":
            continue
        local = Path(bpy.path.abspath(image.filepath)).resolve()
        if (not image.packed_file or not image.filepath.startswith("//")
                or local.parent != path.parent / "textures" or not local.is_file()
                or local.read_bytes() != image.packed_file.data):
            raise ValueError(f"External image: {image.filepath}")


def assemble(directory, spec, key, pose, guides):
    bpy.ops.wm.open_mainfile(filepath=str(master(pose["source"])), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.name = spec["id"] + "_" + key
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.render.fps = 30
    root = scene.objects[spec["root"]]
    root.empty_display_size = .002
    config = spec["parts"].copy()
    prop = None
    if "prop" in pose:
        prop = json.loads((ASSETS / "props" / pose["prop"] / "prop.json").read_text(encoding="utf-8"))
        config[prop["sourceObject"]] = dict(prop, layer="props")
    if {o.name for o in scene.objects if o.type == "MESH"} != config.keys():
        raise ValueError("Unexpected source meshes")
    textures = {}
    layers = {}
    for source, part in config.items():
        layer = part["layer"]
        if layer not in layers:
            layers[layer] = bpy.data.collections.new("COL_" + layer.title())
            scene.collection.children.link(layers[layer])
        obj = scene.objects[source]
        obj.name = obj.data.name = part["name"]
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        layers[layer].objects.link(obj)
        owner = ASSETS / "props" / pose["prop"] if layer == "props" else directory
        textures[obj.name] = normalize_material(obj, owner / "textures")
        if layer == "props":
            finish_prop(pose["prop"], obj, prop)
            attach_prop(layers[layer], obj, root, prop)
    bpy.context.view_layer.update()
    if key == "rest":
        adapter = PREPARERS[spec["id"]]
        adapter.prepare(root, guides, config)
        save_model(directory / "model.pending.blend")
        scene = bpy.context.scene
        adapter.verify_saved(scene, guides)
    parts = {scene.objects[p["name"]]: p for p in config.values()}
    return parts, textures, scene.objects[prop["root"]] if prop else None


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
    mesh, = target.objects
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
    if character not in PREPARERS:
        raise ValueError(f"Unknown character: {character}")
    directory = ASSETS / "characters" / character
    config = directory / "character.json"
    spec = json.loads(config.read_text(encoding="utf-8"))
    if spec["id"] != character or spec["schemaVersion"] != 1:
        raise ValueError(config)
    drafts = ROOT / "web-preview/.draft" / character
    drafts.mkdir(parents=True, exist_ok=True)
    manifest = drafts / "manifest.json"
    manifest.unlink(missing_ok=True)
    guides = PREPARERS[character].anatomy(spec)
    poses, sources, props = [], {}, {}
    for key, pose in spec["poses"].items():
        parts, textures, prop = assemble(directory, spec, key, pose, guides)
        root = bpy.context.scene.objects[spec["root"]]
        result = export_preview(drafts, key, pose, root, parts, prop)
        result["textures"] = textures
        sources[pose["source"]] = digest(master(pose["source"]))
        if "prop" in pose:
            props[pose["prop"]] = digest(ASSETS / "props" / pose["prop"] / "prop.json")
        poses.append(result)
    sources[spec["anatomy"]] = digest(master(spec["anatomy"]))
    for prop in props:
        source = next(p["source"] for p in spec["poses"].values() if p.get("prop") == prop)
        save_prop(ASSETS / "props" / prop, source)
    prop_models = {p: publish_model(ASSETS / "props" / p) for p in props}
    data = dict(schemaVersion=1, assetId=character, label=spec["label"], assetVersion=spec["version"],
                status="draft", defaultPose=spec["defaultPose"],
                unit="m", upAxis="Y", forwardAxis="+Z", clips=[], poses=poses,
                sources=sources, props=props, propModels=prop_models,
                configSha256=digest(config), modelSha256=publish_model(directory),
                blender=bpy.app.version_string, credits=0)
    REPORTS.mkdir(parents=True, exist_ok=True)
    text = json.dumps(data, ensure_ascii=False, indent=2)
    (REPORTS / f"{character}.json").write_text(text, encoding="utf-8")
    manifest.write_text(text, encoding="utf-8")
    print(f"Verified {len(poses)} static poses. {manifest}")


build(sys.argv[sys.argv.index("--") + 1])
