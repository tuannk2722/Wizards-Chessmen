"""Render the pinned source or a saved Knight take from identical cameras."""

import json
import math
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.armor import CX, FABRIC, verify_shells
from characters.knight.form import contact_faces
from characters.knight.proportions import RISE, SHIFT, mounted
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import ROOT, master, verify
from review_camera import review_camera


def folder(take):
    if not re.fullmatch(r"[a-z][a-z0-9-]{0,30}", take):
        raise ValueError("Expected a new take name")
    return ROOT / "artifacts" / "knight" / take


def stirrup_fit(frame, leg_tree):
    """Measure real surfaces at the centre of the tread, in mm."""
    p = positions(frame) * 1000
    faces = triangle_indices(frame.data)
    tree = BVHTree.FromPolygons(p.tolist(), faces.tolist(), all_triangles=True)
    for i, j in tree.overlap(tree):
        if i < j and set(faces[i]).isdisjoint(faces[j]):
            raise ValueError(f"Self-intersection on {frame.name}: {i}/{j}")
    x = (float(p[:, 0].min()) + float(p[:, 0].max())) * 0.5
    y = -6.59152 + SHIFT[1]

    def span(origin, direction):
        a = tree.ray_cast(origin, direction)[0]
        b = leg_tree.ray_cast(origin, direction)[0]
        if a is None or b is None:
            raise ValueError(f"Missing foot or stirrup at {origin}")
        return (a - b).dot(Vector(direction))

    gaps = {
        "instepMm": span((x, y, 25.4 + RISE), (0, 0, 1)),
        "leftMm": span((x, y, 25.35 + RISE), (-1, 0, 0)),
        "rightMm": span((x, y, 25.35 + RISE), (1, 0, 0)),
    }
    if min(gaps.values()) <= 0:
        raise ValueError(f"Boot breaks through {frame.name}: {gaps}")
    return gaps


def verify_legs():
    """Test the re-opened legs up through the knee join, in millimetres."""
    objects = bpy.context.scene.objects
    rider = objects["knight_rider.figure"]
    p = positions(rider) * 1000
    faces = triangle_indices(rider.data)
    # Include the new sloping join, excluding the seated pelvis at this height.
    low = faces[
        (p[faces, 2].min(axis=1) < 41.9 + RISE)
        & (abs(p[faces, 0] - CX - SHIFT[0]).max(axis=1) > 7)
    ]
    used, indices = np.unique(low.ravel(), return_inverse=True)
    points = p[used]
    tris = indices.reshape(-1, 3)
    tree = BVHTree.FromPolygons(points.tolist(), tris.tolist(), all_triangles=True)
    for i, j in tree.overlap(tree):
        if i < j and set(tris[i]).isdisjoint(tris[j]):
            raise ValueError(f"Intersecting leg triangles {i}/{j}")
    # The only loaded contact here is sole to tread. Include the straps,
    # saddle and horse in the negative checks as well.
    hits = {}
    deps = bpy.context.evaluated_depsgraph_get()
    local = BVHTree.FromPolygons(
        (points * 0.001).tolist(), tris.tolist(), all_triangles=True
    )
    for other in objects:
        if other.type != "MESH" or other == rider:
            continue
        pairs = local.overlap(BVHTree.FromObject(other, deps))
        if not pairs:
            continue
        region = points[tris[[i for i, _ in pairs]]]
        if (
            other.name not in {"frameL", "frameR"}
            or region[:, :, 2].max() > 24.85 + RISE
        ):
            raise ValueError(f"Check leg contact with {other.name}")
        hits[other.name] = len(pairs)
    if set(hits) != {"frameL", "frameR"}:
        raise ValueError("Both feet must bear on their stirrups")
    fit = {name: stirrup_fit(objects[name], tree) for name in hits}
    return {
        "testedTriangles": len(tris),
        "selfIntersections": 0,
        "treadPairs": hits,
        "clearance": fit,
    }


def render(path, out):
    out.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    cam = review_camera(scene, 720, (0.86, 0.72, 0.50))
    scene.display.render_aa = "5"
    scene.display.shading.cavity_type = "BOTH"
    scene.display.shading.show_specular_highlight = False
    meshes = {o.name: o for o in scene.objects if o.type == "MESH"}

    def shot(label, angle, pitch=0, center=(0, 0, 43), width=100, omit=()):
        for name, obj in meshes.items():
            obj.hide_render = name in omit
        a, b = map(math.radians, (angle, pitch))
        target = Vector(center) * 0.001
        direction = Vector(
            (math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))
        )
        cam.location = target + direction * 0.25
        cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = width * 0.001
        scene.render.filepath = str(out / f"{label}.png")
        bpy.ops.render.render(write_still=True)

    for angle in (0, 45, 90, 180, 270, 315):
        shot(str(angle), angle)
    shot("board", 32, 42)
    shot("below", 0, -82, (0, 0, 17), 72)
    shot("spear", -42, 12, (-15.44, -4.51, 47.05), 22)
    shot("handle", -12, 48, (10, -8.8, 54.5), 16)
    shot("sole", -4, -28, (-1, -6.6, 28.2), 48, {"horse", "seat", "knight_shield"})
    # Match the five reference angles without hiding the new waist layer.
    center = (-1.3, 2.4, 46)
    armor = "knight_rider.fabric"
    off_mount = {n for n in meshes if not n.startswith("knight_rider.")}
    no_weapons = {"knight_spear", "knight_shield"}
    shot("hip", 180, 3, center, 36, no_weapons)
    shot("waist", 0, 6, center, 36, off_mount)
    shot("left", 90, 1, center, 36, no_weapons)
    shot("right", -90, 1, center, 36, no_weapons)
    shot("under", 15, -68, center, 36, off_mount)
    shot("back", 132, 9, center, 36, no_weapons)
    shot("armor", -35, 30, center, 33, set(meshes) - {armor})
    shot("lining", 170, -35, center, 33, set(meshes) - {armor})
    shot("bare", 180, 3, center, 36, no_weapons | {armor})
    calf = (12.3, -5, 36.2)
    boot = (13.25, -5.91, 29.65)
    alone = set(meshes) - {"knight_rider.figure"}
    shot("opposite", -90, 0, (-14.89, -5, 36.2), 20, alone)
    shot("leg", 0, 0, calf, 20, alone)
    shot("greave", 90, 0, calf, 20, alone)
    shot("calf", 180, 0, calf, 20, alone)
    shot("knee", 35, 14, (10.85, -4.31, 42.2), 11, alone)
    fit = set(meshes) - {"knight_rider.figure", "frameL", "strapL", "frameR", "strapR"}
    shot("profile", -90, 0, (-14.85, -4.61, 36.3), 21, {"knight_shield"})
    shot("bend", -73, 0, (-13.25, -3.61, 41.8), 12, alone)
    shot("instep", 0, 0, (13.49, -6.97, 29.7), 9, fit)
    shot("arch", 29, 5, (13.49, -6.97, 29.7), 10, fit)
    shot("step", 81, -6, (13.49, -5.61, 29.7), 11, fit)
    shot("rear", 175, 0, (13.49, -6.97, 29.7), 9, fit)
    shot("archOnly", 24, 8, (13.49, -6.97, 29.7), 9, set(meshes) - {"frameL", "strapL"})
    shot("boot", 52, 20, boot, 11, alone)
    shot("heel", 116, -5, boot, 11, alone)
    shot("outsole", 0, -89, boot, 11, alone)
    shot("legs", 0, 0, (-1.3, -4.61, 37.2), 40, off_mount)
    shot("shield", 88, 5, (13, -6.6, 51), 28, {"knight_shield"})
    shot("saddle", 154, 8, (-1, 3.4, 45), 47, {"knight_shield"})
    for side, angle in (("L", 90), ("R", -90)):
        shot(f"foot{side}", angle, -12, (-1, -5.61, 32.2), 26, {"knight_shield"})
    shot(
        "tack",
        45,
        18,
        (-1, -0.6, 35.2),
        52,
        {n for n in meshes if n.startswith("knight_") or n == "horse"},
    )
    shot("rider", 28, -15, (-1, 0, 54), 80, set(meshes) - {"knight_rider.figure"})


if __name__ == "__main__":
    take = sys.argv[sys.argv.index("--") + 1]
    path = (
        master("m3b/centered/knight.blend")
        if take == "source"
        else folder(take) / "knight.blend"
    )
    dest = folder(take) / "blender"
    if take == "source":
        render(path, dest)
    else:
        report = json.loads((folder(take) / "audit.json").read_text())
        glb = verify(folder(take) / "knight.glb", report["glbSha256"])
        render(verify(path, report["blendSha256"]), dest)
        legs = {"blend": verify_legs()}
        seat_offset = SHIFT + [0, 0, RISE]
        waist_z = mounted(FABRIC, np.array([[CX, 5, 46]]))[0, 2] - RISE
        armor = {"blend": verify_shells(seat_offset, waist_z)}
        results = {"blend": contact_faces()}
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(glb))
        results["glb"] = contact_faces()
        armor["glb"] = verify_shells(seat_offset, waist_z)
        legs["glb"] = verify_legs()
        (dest / "legs.json").write_text(json.dumps(legs, indent=2))
        (dest / "armor.json").write_text(json.dumps(armor, indent=2))
        (dest / "contacts.json").write_text(json.dumps(results, indent=2))
