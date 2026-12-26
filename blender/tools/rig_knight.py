"""Rebuild the approved form from M3B and exercise a mounted rig."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.form import assemble, inspect
from characters.knight.rig import bind, skeleton, trial
from knight_review import folder
from pipeline.character import load_character
from pipeline.export.authoring import save_model
from pipeline.export.motion import bake_selected
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import ASSETS, digest, master


def build(out, preview):
    spec = load_character(ASSETS / "characters/knight/character.json", "knight")
    src = master(spec["source"])
    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)
    inspect(spec, original=True)
    rest_points = assemble(spec, preview=preview, bind=True)
    data = inspect(spec, preview=preview)
    if data["triangles"] != (1137261 if preview else 5751649):
        raise ValueError("Unexpected mounted topology")
    rig = skeleton()
    for name in data["meshes"]:
        print("Binding", name, flush=True)
        bind(bpy.data.objects[name], rig, rest_points)
    trial(rig)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path = out / ("preview.blend" if preview else "master.blend")
    save_model(path)
    scene = bpy.context.scene
    scene.frame_set(1)
    deps = bpy.context.evaluated_depsgraph_get()
    rest = {}
    for name in data["meshes"]:
        obj = scene.objects[name]
        diff = positions(obj.evaluated_get(deps)) - positions(obj)
        rest[name] = float(np.linalg.norm(diff, axis=1).max() * 1000)
        if not rest[name] < 0.001:
            raise ValueError((name, rest[name]))
    report = {
        "source": spec["source"],
        "sourceSha256": digest(src),
        "blendSha256": digest(path),
        "triangles": data["triangles"],
        "sizeMm": data["sizeMm"],
        "restErrorMm": rest,
    }
    if preview:
        glb = out / "mounted.glb"
        bpy.ops.object.select_all(action="SELECT")
        bake_selected(glb, tangents=False, optimize=False)
        report["glbSha256"] = digest(glb)
    path.with_suffix(".json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    take, level = sys.argv[sys.argv.index("--") + 1 :]
    if level not in ("preview", "master"):
        raise ValueError(level)
    target = folder(take).parents[1] / "knight-rig" / take
    target.mkdir(parents=True, exist_ok=True)
    if any(target.glob(level + ".*")) or (
        level == "preview" and (target / "mounted.glb").exists()
    ):
        raise FileExistsError(target)
    build(target, level == "preview")
