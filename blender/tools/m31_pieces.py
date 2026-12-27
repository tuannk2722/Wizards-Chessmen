"""Static M3.1 pieces. Reduce each sculpt separately so thin parts survive."""

import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.geometry.reduction import collapse
from pipeline.sources import ROOT, digest, master, verify
from review_camera import review_camera
from runtime_knight import prepass

BUDGETS = {
    "pawn": {"pawn_body_01": 12000},
    "rook": {
        "rook_body.figure": 18000,
        "rook_body.fabric": 5000,
        "rook_body.sleeveL": 2500,
        "rook_body.sleeveR": 2500,
        "rook_sword": 2600,
        "rook_shield": 7400,
    },
    "bishop": {
        "bishop_body.figure": 16500,
        "bishop_body.fabric": 3400,
        "bishop_body.sleeveL": 1900,
        "bishop_body.sleeveR": 1900,
        "bishop_cope": 10900,
        "bishop_book": 3000,
        "bishop_crozier": 4400,
    },
    "king-chair": {"KingThroneMesh": None},
}


def source(piece):
    if piece != "king-chair":
        path = master(f"m3b/centered/{piece}.blend")
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    else:
        lock = json.loads((ROOT / "assets/characters/king/runtime.json").read_text())
        path = verify(
            ROOT / "assets/animations/humanoid/king/stage.glb",
            lock["sha256"]["stage.glb"],
        )
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(path))
        for obj in list(bpy.context.scene.objects):
            if obj.name != "KingThroneMesh":
                bpy.data.objects.remove(obj, do_unlink=True)
    bpy.context.view_layer.update()
    return digest(path)


def weather(obj):
    """Approximate the existing mineral palette at vertices, without an atlas."""
    mesh = obj.data
    xyz = positions(obj) * 1000
    normal = values(mesh.vertices, "normal", 3, np.float32)
    a, b = values(mesh.edges, "vertices", 2).T
    delta = xyz[a] - xyz[b]
    delta /= np.maximum(np.linalg.norm(delta, axis=1, keepdims=True), 1e-8)
    laplace = np.zeros_like(normal)
    np.add.at(laplace, a, delta)
    np.add.at(laplace, b, -delta)
    bend = np.einsum("ij,ij->i", laplace, normal)
    x, y, z = xyz.T
    grain = np.sin(x * 3 + z * 5) * np.sin(4 * y - z)
    age = (
        0.31 * np.tanh(np.maximum(0, -bend))
        - 0.07 * np.tanh(np.maximum(0, bend))
        + 0.038 * grain
        + 0.025 * np.cos(0.7 * x + np.sin(0.5 * y) + 0.94 * z)
    )
    rgba = np.ones((len(x), 4), np.float32)
    rgb = [238, 217, 177] - age[:, None] * [171, 198, 202]
    rgba[:, :3] = ((rgb.clip(0, 255) / 255 + 0.055) / 1.055) ** 2.4
    attr = mesh.color_attributes.new("Ivory", "BYTE_COLOR", "POINT")
    attr.data.foreach_set("color", rgba.ravel())
    mesh.color_attributes.active_color = attr


def views(folder, height):
    folder.mkdir()
    scene = bpy.context.scene
    scene.world = bpy.data.worlds.new("M31")
    scene.world.color = (0.035, 0.048, 0.05)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0
    cam = review_camera(scene, 400, (0.88, 0.72, 0.48))
    scene.display.shading.studio_light = "paint.sl"
    for angle in (0, 90, 180, 270, 35, 395):
        yaw = math.radians(angle)
        close = angle == 395
        cam.data.ortho_scale = height * (0.48 if close else 1.2)
        direction = Vector((math.sin(yaw), -math.cos(yaw), 0.3))
        cam.location = Vector((0, 0, height * (0.76 if close else 0.5))) + direction
        cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"{angle}.png")
        bpy.ops.render.render(write_still=True)


def build(piece, out, review):
    sha = source(piece)
    objects = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    if {o.name for o in objects} != set(BUDGETS[piece]):
        raise ValueError(piece)
    full = np.concatenate([positions(o) for o in objects])
    if review:
        views(out / "qa" / f"{piece}-before", float(full[:, 2].max()))
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        print("Preparing", obj.name, flush=True)
        obj.vertex_groups.clear()
        obj.data.materials.clear()
        budget = BUDGETS[piece][obj.name]
        if budget:
            if len(obj.data.vertices) > 100000:
                prepass(obj, values(obj.data.vertices, "co", 3, np.float32))
            collapse(obj, budget, bound=False)
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    if len(objects) > 1:
        bpy.ops.object.join()
    obj = bpy.context.object
    obj.name = piece
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    mesh = obj.data
    if piece != "king-chair":
        bpy.ops.object.shade_smooth()
        mesh.set_sharp_from_angle(angle=1.22)
    weather(obj)
    material = bpy.data.materials.new("Ivory")
    bsdf = material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (1, 1, 1, 1)
    bsdf.inputs["Roughness"].default_value = 0.72
    mesh.materials.append(material)
    path = out / f"{piece}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_animations=False,
        export_vertex_color="ACTIVE",
        export_texcoords=False,
        export_skins=False,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(path))
    bpy.context.view_layer.update()
    (obj,) = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    low = positions(obj)
    if not obj.data.color_attributes:
        raise ValueError("Missing vertex color")
    delta = max(abs(f(low, axis=0) - f(full, axis=0)).max() for f in [np.min, np.max])
    if delta > 0.0003:
        raise ValueError(f"Changed silhouette of {piece}: {delta}")
    if review:
        views(out / "qa" / f"{piece}-after", float(full[:, 2].max()))
    return {
        "source": sha,
        "sha256": digest(path),
        "triangles": len(obj.data.loop_triangles),
        "maxExtentChangeMm": float(delta * 1000),
        "minMm": (1000 * low.min(0)).tolist(),
        "maxMm": (1000 * low.max(0)).tolist(),
    }


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,30}", args[0]):
        raise ValueError("Invalid take")
    if args[0] == json.loads((ROOT / "assets/m32.json").read_bytes())["take"]:
        raise ValueError("M3.2 đã khóa. Dùng tên lượt mới.")
    dest = ROOT / "artifacts/m31" / args[0]
    dest.mkdir(parents=True, exist_ok=False)
    (dest / "qa").mkdir()
    results = {name: build(name, dest, "--views" in args) for name in BUDGETS}
    (dest / "qa/reduced.json").write_text(json.dumps(results, indent=2))
