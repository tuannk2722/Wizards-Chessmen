"""Static previews from the approved editable Queen, with pose-aware contact checks."""

import json
import sys
from pathlib import Path

import bpy

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from motion_queen import APPROVED, geometry, open_scene, standing
from pipeline.character import load_character
from pipeline.export.preview import export_preview
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import ASSETS, REPORTS, ROOT, digest, master
from posture_queen import check_contacts
from props.throne import THRONE, ensure_approved

QUEEN = ASSETS / "characters/queen"
CONFIG = QUEEN / "character.json"


def snapshot(directory, key, spec, output=None):
    seated = key == "seat"
    path = QUEEN / ("seated.blend" if seated else "model.blend")
    scene = open_scene(path)
    if geometry(scene) != APPROVED:
        raise ValueError("Rebuild Queen first")
    if key == "flex":
        standing.bind_arms(scene)
        scene.frame_set(107)
    root = scene.objects[spec["root"]]
    names = standing.PARTS
    rest = {n: positions(scene.objects[n]) * 1000 for n in names}
    parts = {
        scene.objects[n]: {"label": spec["parts"][n], "boundary": 0, "sculpt": True}
        for n in names
    }
    if key != "rest":
        graph = bpy.context.evaluated_depsgraph_get()
        meshes = {
            obj: bpy.data.meshes.new_from_object(
                obj.evaluated_get(graph), depsgraph=graph, preserve_all_data_layers=True
            )
            for obj in parts
        }
        for obj, mesh in meshes.items():
            obj.modifiers.clear()
            obj.vertex_groups.clear()
            obj.data = mesh
            obj.parent = root
    textures = {}
    prop = None
    if seated:
        ensure_approved()
        config = json.loads(THRONE.with_name("prop.json").read_text(encoding="utf8"))
        prop = scene.objects[config["root"]]
        chair = scene.objects[config["name"]]
        parts[chair] = config
        textures[chair.name] = digest(THRONE.parent / "textures/T_ThroneMesh_N.png")
        rest[chair.name] = positions(chair) * 1000
    bpy.context.view_layer.update()

    def verify():
        pts, faces = {}, {}
        for obj in parts:
            obj.data.calc_loop_triangles()
            pts[obj.name] = positions(obj) * 1000
            faces[obj.name] = values(obj.data.loop_triangles, "vertices", 3)
        failures, _ = check_contacts(pts, rest, faces, 0 if seated else 92)
        if failures:
            raise ValueError(failures)

    result = export_preview(
        directory,
        output or key,
        spec["poses"][key],
        root,
        parts,
        prop,
        contact_check=verify,
    )
    result.update(source=digest(path), textures=textures, geometry=APPROVED)
    return result


def catalog(spec):
    drafts = ROOT / "web-preview/.draft/queen"
    drafts.mkdir(exist_ok=True, parents=True)
    poses = [snapshot(drafts, k, spec) for k in spec["poses"]]
    data = {
        "schemaVersion": 1,
        "assetId": "queen",
        "label": spec["label"],
        "assetVersion": spec["version"],
        "status": "draft",
        "defaultPose": spec["defaultPose"],
        "unit": "m",
        "upAxis": "Y",
        "forwardAxis": "+Z",
        "clips": [],
        "poses": poses,
        "sources": {spec["source"]: digest(master(spec["source"]))},
        "props": {"throne": digest(THRONE.with_name("prop.json"))},
        "propModels": {"throne": digest(THRONE)},
        "configSha256": digest(CONFIG),
        "modelSha256": digest(QUEEN / "model.blend"),
        "geometry": APPROVED,
        "sculpt": standing.source_hashes(),
        "blender": bpy.app.version_string,
        "credits": 0,
    }
    text = json.dumps(data, ensure_ascii=False, indent=2)
    (REPORTS / "queen.json").write_text(text, encoding="utf8")
    (drafts / "manifest.json").write_text(text, encoding="utf8")


if __name__ == "__main__":
    spec = load_character(CONFIG, "queen")
    directory = REPORTS / "queen-rig"
    directory.mkdir(parents=True, exist_ok=True)
    result = snapshot(directory, "seat", spec, "seated")
    (directory / "seated.json").write_text(
        json.dumps(result, indent=2), encoding="utf8"
    )
