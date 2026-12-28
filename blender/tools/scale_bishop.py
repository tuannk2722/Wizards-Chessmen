"""Build the static bishop alongside the pinned b7 in a new review room."""

import json
import re
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.bishop.form import put, ramp, relax, sculpt
from m31_pieces import BUDGETS, source, weather
from pipeline.export.authoring import save_model
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.geometry.reduction import collapse
from pipeline.sources import ROOT, digest, verify

# Keep the relief and knuckles for close inspection. No runtime budget is set in C.
DETAIL = {
    "bishop_body.figure": 132000,
    "bishop_book": 44000,
    "bishop_cope": 108000,
    "bishop_body.fabric": 22000,
    "bishop_crozier": 24000,
}
DISPLAY = {
    "bishop_body.figure": 48000,
    "bishop_body.sleeveL": 5200,
    "bishop_body.sleeveR": 5200,
    "bishop_body.fabric": 11500,
    "bishop_book": 34000,
    "bishop_crozier": 9500,
    "bishop_cope": 56000,
}


def meshes():
    objects = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    if objects.keys() != BUDGETS["bishop"].keys():
        raise ValueError(list(objects))
    return objects


def prepare():
    sha = source("bishop")
    bpy.ops.object.select_all(action="DESELECT")
    for name, o in meshes().items():
        o.vertex_groups.clear()
        o.data.materials.clear()
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        if name in DETAIL:
            collapse(o, DETAIL[name], bound=False)
        o.select_set(False)
    return sha


def measure():
    objects = meshes()
    p = np.vstack([positions(o) for o in objects.values()]) * 1000
    return {
        "low": p.min(0).tolist(),
        "high": p.max(0).tolist(),
        "radius": float(np.linalg.norm(p[:, :2], axis=1).max()),
        "triangles": {
            name: len(triangle_indices(o.data)) for name, o in objects.items()
        },
    }


def build(out, sha):
    objects = meshes()
    center = sculpt(objects)
    for o in objects.values():
        o.data.polygons.foreach_set("use_smooth", np.ones(len(o.data.polygons), bool))
        o.data.set_sharp_from_angle(angle=0.90 if o.name.endswith("book") else 1.22)
    scene = out / "bishop.blend"
    save_model(scene)
    model = measure()
    material = bpy.data.materials.new("Ivory")
    bsdf = material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Roughness"].default_value = 0.72
    objects = meshes()
    for name, o in objects.items():
        collapse(o, DISPLAY[name], bound=False)
        o.data.set_sharp_from_angle(angle=0.90 if o.name.endswith("book") else 1.22)
        p = positions(o) * 1000
        if name in ("bishop_body.figure", "bishop_crozier"):
            p[:, 2] -= p[:, 2].min()
            put(o, p)
        weather(o)
        if name == "bishop_cope":
            # Spread the patina along the broad band. Single narrow triangles
            # at a return otherwise cast long dark streaks over flat cloth.
            _x, y, z = p.T
            mask = ramp(-y, 1, 5) * ramp(z, 46, 51) * ramp(z, 66, 60)
            colors = o.data.color_attributes.active_color.data
            rgba = np.empty((len(p), 4), np.float32)
            colors.foreach_get("color", rgba.ravel())
            relax(o, rgba, 0.64 * mask, 8)
            colors.foreach_set("color", rgba.ravel())
        o.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    for o in objects.values():
        o.select_set(True)
    glb = out / "bishop.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(glb),
        use_selection=True,
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_texcoords=False,
        export_skins=False,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(glb))
    bpy.context.view_layer.update()
    preview = measure()
    if preview["radius"] >= 35 or any(
        np.max(np.abs(np.subtract(model[k], preview[k]))) > 0.15
        for k in ("low", "high")
    ):
        raise ValueError(preview)
    report = {
        "source": sha,
        "blend": digest(scene),
        "glb": digest(glb),
        "centerMm": center.tolist(),
        "model": model,
        "preview": preview,
    }
    (out / "bishop.json").write_text(json.dumps(report, indent=2))
    print(report)


def room(take):
    characters = ROOT / "assets/characters"
    lock = json.loads((characters / "knight/scale.json").read_bytes())
    bishop = json.loads((characters / "bishop/scale.json").read_bytes())
    rook = json.loads((characters / "rook/scale.json").read_bytes())
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,30}", take) or take in (
        lock["take"],
        bishop["take"],
        rook["take"],
    ):
        raise ValueError("Use a new take")
    out = ROOT / "artifacts/scale-review" / take
    verify(out / "knight.glb", lock["sha256"]["knight.glb"])
    return out


if __name__ == "__main__":
    (take,) = sys.argv[sys.argv.index("--") + 1 :]
    out = room(take)
    if any(
        (out / name).exists() for name in ("bishop.blend", "bishop.glb", "bishop.json")
    ):
        raise FileExistsError(out)
    build(out, prepare())
