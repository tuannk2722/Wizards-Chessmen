"""Build King 4A review assets independently of Queen and QA outputs."""

import json
import sys
from pathlib import Path

import bpy
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from audit_king import body_components
from characters.king.contacts import check_contacts
from characters.king.standing import build
from pipeline.export.authoring import publish_model, save_model
from pipeline.geometry.inspect_mesh import bounds, inspect_mesh
from pipeline.sources import ASSETS, REPORTS, digest, master
from pipeline.validation.static import check_export, corners
from props.king import PROPS, prepare_props

KING = ASSETS / "characters/king"
OUT = REPORTS / "king-4a"


def intersections(meshes):
    """Keep diagnostics on self intersections and all layer pairs, even at seams."""
    trees = {}
    conflicts = {}
    for name, obj in meshes.items():
        xyz, faces, _ = corners(obj)
        bvh = BVHTree.FromPolygons(xyz.tolist(), faces.tolist(), all_triangles=True)
        hits = [
            a
            for a, b in bvh.overlap(bvh)
            if a < b and set(faces[a]).isdisjoint(faces[b])
        ]
        if hits:
            centers = xyz[faces[hits]].mean(axis=1)
            conflicts[name] = [
                len(hits),
                centers.min(0).tolist(),
                centers.max(0).tolist(),
            ]
        for other, tree in trees.items():
            pairs = bvh.overlap(tree)
            if pairs:
                centers = xyz[faces[[i for i, _ in pairs]]].mean(axis=1)
                conflicts[name + "/" + other] = [
                    len(pairs),
                    centers.min(0).tolist(),
                    centers.max(0).tolist(),
                ]
        trees[name] = bvh
        print(name, conflicts.get(name), flush=True)
    return conflicts


def verify_body(meshes):
    if len(body_components(meshes["Body"].data)) != 1:
        raise ValueError("Disconnected body")
    for side, sign in (("L", 1), ("R", -1)):
        sole = (sign * 0.0052, 0.003, -0.001)
        hit, p, _, _ = meshes["Body"].ray_cast(sole, (0, 0, 1))
        if not hit or abs(p.z) > 0.00003:
            raise ValueError("Ungrounded foot " + side)
        if meshes["Robe"].ray_cast(sole, (0, 0, 1), distance=0.051)[0]:
            raise ValueError("Closed hem")
        sleeve = meshes["Sleeve_" + side]
        origin = (sign * 0.026, 0, 0.056)
        if sleeve.ray_cast(origin, (-sign * 0.54, 0.16, 1), distance=0.023)[0]:
            raise ValueError("Closed sleeve " + side)


def export(key, path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    meshes = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    stats = {name: inspect_mesh(obj) for name, obj in meshes.items()}
    for name, part in stats.items():
        if any(
            part[k]
            for k in ("boundary", "multiFaceEdges", "looseEdges", "looseVertices")
        ):
            raise ValueError((name, part))
    report = {}
    if key == "king":
        verify_body(meshes)
        report["intersections"] = intersections(meshes)
        check_contacts(report["intersections"])
    original = {}
    for obj in meshes.values():
        xyz, faces, uv = corners(obj)
        original[obj.name] = (xyz[faces], uv)
    file = OUT / (key + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=str(file),
        export_format="GLB",
        export_yup=True,
        export_animations=False,
        export_tangents=False,
    )
    lo, hi = bounds(stats)
    report.update(
        sha256=digest(file),
        sizeMm=(hi - lo).tolist(),
        modelSha256=digest(path),
        triangles=sum(p["triangles"] for p in stats.values()),
        meshes=stats,
        maxCornerErrorMm=check_export(file, original),
    )
    return report


def prepare(spec):
    OUT.mkdir(parents=True, exist_ok=True)
    master(spec["source"])
    prepare_props()
    build(spec)
    pending = KING / "model.pending.blend"
    save_model(pending)
    scene = bpy.context.scene
    for collection, names in spec["collections"].items():
        parts = scene.collection.children[collection].objects
        if set(parts.keys()) != set(names) or any(
            part.parent != scene.objects[spec["root"]] for part in parts
        ):
            raise ValueError("Wrong King hierarchy: " + collection)
    report = {"king": export("king", pending)}
    for key in PROPS:
        report[key] = export(key, ASSETS / "props" / key / "model.pending.blend")
    for key in PROPS:
        publish_model(ASSETS / "props" / key)
    publish_model(KING)
    (OUT / "export.json").write_text(json.dumps(report, indent=2), encoding="utf8")
