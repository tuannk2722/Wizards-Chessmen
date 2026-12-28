"""Stage D. Rebuild the six-layer static rook from the verified M3B master."""

import json
import re
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.rook.form import (
    BLADE,
    FIST,
    SHIELD,
    SHIELD_ROTATION,
    SWORD,
    put,
    sculpt,
    shoulder_normals,
)
from m31_pieces import source, weather
from pipeline.export.authoring import save_model
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.geometry.reduction import collapse
from pipeline.sources import ROOT, digest, verify

# Two inspection levels, not game budgets. Retain the continuous hand, sleeve hems and strap.
BUDGETS = {
    "rook_body.figure": (155000, 86000),
    "rook_sword": (30000, 12400),
    "rook_shield": (75000, 38000),
    "rook_body.sleeveL": (16000, 9400),
    "rook_body.sleeveR": (16000, 9400),
    "rook_body.fabric": (20000, 13000),
}


def room(take):
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,30}", take):
        raise ValueError(take)
    out = ROOT / "artifacts/scale-review" / take
    for name in ("rook", "bishop", "knight"):
        lock = json.loads((ROOT / f"assets/characters/{name}/scale.json").read_bytes())
        if take == lock["take"]:
            raise ValueError("Use a new room")
        if name != "rook":
            file = name + ".glb"
            verify(out / file, lock["sha256"][file])
    return out


def meshes():
    objects = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    if objects.keys() != BUDGETS.keys():
        raise ValueError(list(objects))
    return objects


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


def prepare():
    sha = source("rook")
    bpy.ops.object.select_all(action="DESELECT")
    objects = meshes()
    for name, o in objects.items():
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        o.vertex_groups.clear()
        o.data.materials.clear()
        collapse(o, BUDGETS[name][0], bound=False)
    center = sculpt(objects)
    for o in objects.values():
        o.data.polygons.foreach_set("use_smooth", np.ones(len(o.data.polygons), bool))
        o.data.set_sharp_from_angle(angle=1.22)
        shoulder_normals(o, center)
    return sha, center


def build(out):
    scene = out / "rook.blend"
    glb = out / "rook.glb"
    report = out / "rook.json"
    if any(path.exists() for path in (scene, glb, report)):
        raise FileExistsError(out)
    sha, center = prepare()
    save_model(scene)
    model = measure()
    objects = meshes()
    ivory = bpy.data.materials.new("Ivory")
    bsdf = ivory.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Roughness"].default_value = 0.72
    for name, o in objects.items():
        collapse(o, BUDGETS[name][1], bound=False)
        if name.endswith("figure"):
            p = positions(o) * 1000
            p[:, 2] -= p[:, 2].min()
            put(o, p)
        o.data.set_sharp_from_angle(angle=1.22)
        shoulder_normals(o, center)
        weather(o)
        o.data.materials.append(ivory)
    for o in objects.values():
        o.select_set(True)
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
    data = {
        "source": sha,
        "blend": digest(scene),
        "glb": digest(glb),
        "centerMm": center.tolist(),
        "model": model,
        "preview": preview,
        "bladeRotation": BLADE.tolist(),
        "grips": {
            key: {"positionMm": (pos - center).tolist(), "rotation": rot.tolist()}
            for key, pos, rot in (
                ("sword", SWORD, FIST),
                ("shield", SHIELD, SHIELD_ROTATION),
            )
        },
    }
    report.write_text(json.dumps(data, indent=2))
    print(data)


if __name__ == "__main__":
    (take,) = sys.argv[sys.argv.index("--") + 1 :]
    build(room(take))
