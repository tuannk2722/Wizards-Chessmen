"""Read-only King 4A source review. Run in a disposable Blender process."""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from pipeline.geometry.inspect_mesh import (
    bounds,
    inspect_mesh,
    positions,
    sections,
    values,
)
from pipeline.sources import INDEX, M3B, ROOT, master
from review_camera import review_camera

SCENES = {
    "body": "rest-masters/king_body.blend",
    "rest": "rest-masters/king_cloak.blend",
    "sword": "rest-masters/king_sword.blend",
    "pair": "posed-targets/king_sheathed.blend",
    "target": "posed-targets/king.blend",
    "seat": "centered/king.blend",
}
BODY = "king_body.figure"
ROBE = "king_body.fabric"
SLEEVES = {"king_body.sleeveL", "king_body.sleeveR"}
CLOAK = "king_cloak"
ANGLES = (0, 45, 90, 135, 180, 225, 270, 315)


def boundary_groups(mesh):
    """Group free edges with identical unordered endpoints, without welding."""
    degree = np.bincount(values(mesh.loops, "edge_index"), minlength=len(mesh.edges))
    edges = values(mesh.edges, "vertices", 2)[degree == 1]
    xyz = values(mesh.vertices, "co", 3, np.float32)
    _, ids = np.unique(xyz[edges.ravel()], axis=0, return_inverse=True)
    pairs = np.sort(ids.reshape(-1, 2), axis=1)
    _, counts = np.unique(pairs, axis=0, return_counts=True)
    return {
        "single": int(sum(counts == 1)),
        "double": int(sum(counts == 2)),
        "higher": int(counts[counts > 2].sum()),
    }


def body_components(mesh):
    """Count connected islands using actual indices, including hidden joins."""
    a, b = values(mesh.edges, "vertices", 2).T
    parent = np.arange(len(mesh.vertices), dtype=np.int32)
    while len(a):
        a, b = parent[a], parent[b]
        distinct = a != b
        a, b = a[distinct], b[distinct]
        np.minimum.at(parent, np.maximum(a, b), np.minimum(a, b))
        while np.any(parent != parent[parent]):
            parent = parent[parent]
    return sorted(np.bincount(parent)[np.bincount(parent) > 0].tolist(), reverse=True)


def axial_hits(obj, x, y):
    """Trace upward in world millimetres at the scabbard mouth."""
    inv = obj.matrix_world.inverted()
    direction = inv.to_3x3() @ Vector((0, 0, 1))
    z = 55
    hits = []
    while z < 96:
        origin = inv @ (Vector((x, y, z)) * 0.001)
        hit, point, _, _ = obj.ray_cast(origin, direction)
        if not hit:
            break
        height = (obj.matrix_world @ point).z * 1000
        hits.append(height)
        z = height + 0.001
    return hits


def measure(scene, tag):
    if scene.unit_settings.scale_length != 1:
        raise ValueError("Unexpected scale")
    parts = {}
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        part = parts[obj.name] = inspect_mesh(obj)
        if part["boundary"]:
            part["boundaryGroups"] = boundary_groups(obj.data)
        if obj.name == BODY:
            part["componentVertices"] = body_components(obj.data)
            if tag == "body":
                part["sections"] = sections(obj)
        if tag == "seat":
            pts = positions(obj) * 1000
            part["outermostMm"] = pts[
                np.argmax(np.linalg.norm(pts[:, :2], axis=1))
            ].tolist()
    lo, hi = bounds(parts)
    result = {
        "frame": scene.frame_current,
        "sizeMm": (hi - lo).tolist(),
        "meshes": parts,
        "triangles": sum(m["triangles"] for m in parts.values()),
        "guidesMm": {
            o.name: list(o.location * 1000)
            for o in scene.objects
            if o.type == "EMPTY" and not o.parent
        },
    }
    if tag == "pair":
        obj = scene.objects["king_scabbard"]
        m = parts[obj.name]
        x, y, _ = (np.array(m["minMm"]) + m["maxMm"]) / 2
        result["mouthRaysMm"] = [
            [x + offset, y, axial_hits(obj, x + offset, y)] for offset in (-1, 0, 1)
        ]
    if tag == "seat":
        expected = json.loads((INDEX / "parts.json").read_text())["king"]
        ref = json.loads(master("m3b/lineup/manifest.json").read_text())["king"]
        if (
            set(parts) != {name for group in expected.values() for name in group}
            or result["triangles"] != ref["triangles"]
            or not np.allclose(hi - lo, ref["xyz"], atol=0.001, rtol=0)
            or abs(lo[2]) > 0.001
            or np.max(abs((hi + lo)[:2] / 2)) > 0.001
        ):
            raise ValueError("King differs from centered inventory")
        result["turnMarginMm"] = 30 - max(m["radiusMm"] for m in parts.values())
    return result


def review(scene, tag, out):
    cam = review_camera(scene, 640)
    scene.display.render_aa = "5"
    meshes = {o.name: o for o in scene.objects if o.type == "MESH"}
    # Reuse the source cameras for the rebuilt King, including the views
    # with the cloak removed and the isolated body and linings.
    rebuilt = "Body" in meshes
    layers = {
        "Body": BODY,
        "Crown": BODY,
        "HairBeard": BODY,
        "Robe": ROBE,
        "Sleeve_L": "king_body.sleeveL",
        "Sleeve_R": "king_body.sleeveR",
        "Cloak": CLOAK,
    }
    for n, obj in meshes.items():
        obj.color = {
            BODY: (0.85, 0.64, 0.40, 1),
            ROBE: (0.40, 0.62, 0.72, 1),
            CLOAK: (0.40, 0.44, 0.56, 1),
            "king_throne": (0.52, 0.36, 0.24, 1),
            "king_sword": (0.95, 0.71, 0.25, 1),
            "king_scabbard": (0.50, 0.26, 0.18, 1),
        }.get(layers.get(n, n), (0.36, 0.65, 0.53, 1))
        if rebuilt:
            obj.color = (0.85, 0.64, 0.40, 1)

    def shot(label, deg, center, size, elevation=0, only=None):
        for n, obj in meshes.items():
            obj.hide_render = (
                (only is not None and layers.get(n, n) not in only)
                or (rebuilt and tag == "body" and n == "Cloak")
                or (label == "skin" and n != "Body")
            )
        a = math.radians(deg)
        c = Vector(center) * 0.001
        cam.location = (
            c + Vector((math.sin(a), -math.cos(a), elevation)).normalized() * 0.25
        )
        cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(out / f"{tag}-{label}-{deg}.png")
        bpy.ops.render.render(write_still=True)

    if tag in ("rest", "body"):
        for angle in ANGLES:
            shot("full", angle, (0, 3, 55), 122)
            if tag == "body":
                shot("bare", angle, (0, 3, 55), 122, only={BODY})
        if tag == "body":
            if rebuilt:
                for angle in ANGLES:
                    shot("skin", angle, (0, 3, 55), 122, only={BODY})
                for name in ("Tunic", "Belt"):
                    shot(name, 25, (0, 2, 78), 41, -0.48, {name})
            for angle in (0, 180):
                shot("torso", angle, (0, 2, 76), 53, 0.08, {BODY})
                shot("legs", angle, (0, 2, 32), 72, 0, {BODY})
            shot("robe", 0, (0, 2, 37), 65, -0.2, {ROBE})
            shot("lining", 0, (0, 2, 20), 48, -20, {ROBE})
            shot("hip", 40, (0, 2, 57), 33, -0.35, {BODY})
            shot("knee", 85, (5, 1, 32), 28, 0, {BODY})
            shot("shoes", 40, (0, 0, 7), 30, -0.25, {BODY})
            for sign, side in ((1, "L"), (-1, "R")):
                for angle in (90 * sign, -65 * sign):
                    shot("hand" + side, angle, (29 * sign, -1, 53), 15, -0.28, {BODY})
                shot("arm" + side, 20 * sign, (20 * sign, 1, 69), 42, -0.2, {BODY})
                shot("pit" + side, 40 * sign, (12 * sign, 2, 80), 24, -1.3, {BODY})
                for mode, only in (("cuff", None), ("tube", SLEEVES)):
                    shot(mode + side, 66 * sign, (26 * sign, 0, 57), 21, -1.6, only)
        else:
            shot("face", 0, (0, 0, 94), 40)
            shot("head", 45, (0, 0, 98), 38, 1.8)
            shot("cloak", 0, (0, 5, 52), 106, 0, {CLOAK})
            shot("bottom", 0, (0, 2, 4), 76, -50)
            shot("hem", 20, (0, 2, 12), 46, -1.6)
    if tag in ("sword", "pair"):
        center = (3, -4.5, 20) if tag == "sword" else (-16, -25, 70)
        for angle in (0, 90, 180):
            shot("full", angle, center, 56)
        if tag == "pair":
            shot("mouth", 0, (-16, -25, 58), 14, -3, {"king_scabbard"})
            shot("guard", 35, (-16, -25, 58), 17, -0.3)
    if tag == "target":
        shot("full", 0, (0, -10, 48), 106)
        shot("full", 315, (0, -10, 48), 106)
    if tag == "seat":
        for angle in ANGLES:
            shot("full", angle, (0, 0, 48), 106)
        for angle in (0, 90, 180, 270):
            shot("bare", angle, (0, 0, 48), 106, only={BODY})
        shot("grip", -35, (-15, -15, 50), 26, 0.5)
        shot("palm", 40, (14, -12, 43), 30, 0.45)
        shot("base", 0, (0, 0, 3), 66, -40)
        shot("rail", 35, (0, 0, 34), 68, 0.75, {"king_throne"})
        shot("lap", 25, (0, -7, 37), 60, 0.8, {BODY, ROBE} | SLEEVES)
        shot("hips", 15, (0, -3, 37), 40, 0.5, {BODY})
        shot("back", 135, (0, 11, 44), 55, 0, {BODY, CLOAK, ROBE})
        shot("support", 90, (14, -10, 44), 29)
        shot("thumb", -125, (-15, -15, 51), 20, 0.35, {BODY, "king_sword"})


def main():
    folder = sys.argv[sys.argv.index("--") + 1]
    if Path(folder).name != folder or folder in ("", ".."):
        raise ValueError("Provide a new folder name under artifacts")
    out = ROOT / "artifacts" / folder
    out.mkdir(parents=True, exist_ok=False)
    report = {}
    for tag, key in SCENES.items():
        path = master("m3b/" + key)
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        scene = bpy.context.scene
        report[tag] = {"source": key, "sha256": M3B[key], **measure(scene, tag)}
        review(scene, tag, out)
    (out / "audit.json").write_text(json.dumps(report, indent=2), encoding="utf8")


if __name__ == "__main__":
    main()
