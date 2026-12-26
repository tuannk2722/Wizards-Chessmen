"""Build a standalone review take without touching production or prior takes."""

import json
import sys
from pathlib import Path

import bpy

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.form import contacts, inspect, prepare, reduce_for_review
from characters.knight.greaves import sculpt
from knight_review import folder
from pipeline.character import load_character
from pipeline.export.authoring import save_model
from pipeline.sources import ASSETS, digest, master
from pipeline.validation.static import check_export, corners


def build(take):
    if take == "source":
        raise ValueError("Reserved for reference views")
    out = folder(take)
    config = ASSETS / "characters/knight/character.json"
    spec = load_character(config, "knight")
    source = master(spec["source"])
    out.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    original = inspect(spec, original=True)
    prepare(spec)
    sculpt(bpy.context.scene.objects["knight_rider.figure"])
    model = out / "knight.blend"
    save_model(model)
    full = inspect(spec)
    for name, info in original["meshes"].items():
        if (
            name
            not in {"knight_rider.fabric", "knight_rider.figure", "frameL", "frameR"}
            and info["triangles"] != full["meshes"][name]["triangles"]
        ):
            raise ValueError(f"Changed reference topology: {name}")
    for group, names in spec["collections"].items():
        if set(bpy.context.scene.collection.children[group].objects.keys()) != set(
            names
        ):
            raise ValueError(group)
    full["contacts"] = contacts()
    print("Full", full["contacts"], flush=True)
    # Keep the previous upper-body reduction.
    # Carve both resolutions from the same pattern after reducing the source.
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    prepare(spec)
    reduce_for_review()
    sculpt(bpy.context.scene.objects["knight_rider.figure"])
    report = inspect(spec, preview=True)
    report["contacts"] = contacts()
    before = {}
    for name in report["meshes"]:
        xyz, faces, uv = corners(bpy.context.scene.objects[name])
        before[name] = (xyz[faces], uv)
    glb = out / "knight.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb),
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_tangents=False,
        export_texcoords=False,
    )
    report.update(
        source=spec["source"],
        sourceSha256=digest(source),
        configSha256=digest(config),
        original=original,
        full=full,
        blendSha256=digest(model),
        glbSha256=digest(glb),
        maxCornerErrorMm=check_export(glb, before),
    )
    (out / "audit.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


if __name__ == "__main__":
    build(sys.argv[sys.argv.index("--") + 1])
