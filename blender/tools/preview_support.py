"""Bake a QA-only snapshot of the evaluated seat for browser inspection."""
import json
from pathlib import Path
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.export.preview import export_preview
from pipeline.sources import ASSETS, REPORTS, digest

queen = ASSETS / "characters/queen"
source = queen / "seated.blend"
spec = json.loads((queen / "character.json").read_text(encoding="utf-8"))
prop = json.loads((ASSETS / "props/throne/prop.json").read_text(encoding="utf-8"))
directory = REPORTS / "queen-rig"
directory.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
if bpy.context.mode != "OBJECT":
    bpy.ops.object.mode_set(mode="OBJECT")
scene = bpy.context.scene
root = scene.objects[spec["root"]]
graph = bpy.context.evaluated_depsgraph_get()
parts = {scene.objects[part["name"]]: part for part in spec["parts"].values()}
meshes = {obj: bpy.data.meshes.new_from_object(obj.evaluated_get(graph), depsgraph=graph,
                                             preserve_all_data_layers=True) for obj in parts}
for obj, mesh in meshes.items():
    obj.modifiers.clear()
    obj.vertex_groups.clear()
    obj.data = mesh
    obj.parent = root
parts[scene.objects[prop["name"]]] = prop
bpy.context.view_layer.update()
pose = dict(label="Hậu trên ngai", triangles=sum(len(obj.data.polygons) for obj in parts))
result = export_preview(directory, "seated", pose, root, parts, scene.objects[prop["root"]])
result["source"] = digest(source)
(directory / "seated.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
