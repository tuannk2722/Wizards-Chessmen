"""Check loaded D geometry and render matched views. All measurements in mm."""

import json
import math
import sys
from itertools import combinations
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import convex_hull_2d

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from m31_pieces import source
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import verify
from review_camera import review_camera
from scale_rook import meshes, room


def pressure(points, tree):
    if not len(points):
        raise ValueError("No samples")
    # The props and body are closed. Near the strap the closest triangle
    # can face away even for an exterior point. An inside ray exits first.
    directions = [Vector(v) for v in ((1, 0.1, 0.1), (-0.2, 1, 0.3), (0.2, 0.3, -1))]
    distances = []
    for v in points:
        d = tree.find_nearest(v)[3]
        exits = 0
        for direction in directions:
            normal = tree.ray_cast(v, direction)[1]
            if normal is not None and normal @ direction > 0:
                exits += 1
        distances.append(-d if exits >= 2 else d)
    return {
        "minSignedMm": min(distances),
        "maxSignedMm": max(distances),
        "samplesWithin006": int((np.abs(distances) < 0.06).sum()),
    }


def support(data):
    # A uniform surface density proxy also accounts for open garment shells.
    moment = np.zeros(3)
    total = 0
    for p, f in data.values():
        a, b, c = p[f].astype(float).transpose(1, 0, 2)
        weights = np.linalg.norm(np.cross(b - a, c - a), axis=1)
        moment += weights @ ((a + b + c) / 3)
        total += weights.sum()
    center = moment / total
    p = data["figure"][0]
    feet = p[p[:, 2] <= 0.25, :2]
    hull = feet[convex_hull_2d([Vector(v) for v in feet])]
    edges = np.roll(hull, -1, axis=0) - hull
    normals = edges[:, [1, 0]] * [-1, 1]
    distances = np.sum((center[:2] - hull) * normals, axis=1) / np.linalg.norm(
        edges, axis=1
    )
    if not (np.all(distances > 0) or np.all(distances < 0)):
        raise ValueError("Unbalanced stance")
    return {
        "surfaceCenterMm": center.tolist(),
        "supportMarginMm": float(np.min(abs(distances))),
    }


def arm_sections(tree, origin):
    # Probe the skin itself in two perpendicular directions at each station.
    from characters.rook.form import ELBOW, FOREARM, UPPER

    pivot = ELBOW - origin
    lateral = np.cross(FOREARM, UPPER)
    lateral /= np.linalg.norm(lateral)
    result = {"angleDeg": math.degrees(math.acos(-FOREARM @ UPPER))}
    for key, axis, stations in (
        ("forearm", -FOREARM, (5, 6.5, 8, 9.5, 11)),
        ("upperArm", UPPER, (5, 6, 7, 8, 9)),
    ):
        offsets = []
        for station in stations:
            center = Vector(pivot + axis * station)
            offset = []
            for direction in (lateral, np.cross(axis, lateral)):
                a, b = (
                    tree.ray_cast(center, Vector(sign * direction), 5)[3]
                    for sign in (-1, 1)
                )
                if a is None or b is None:
                    raise ValueError((key, station, "Missing arm surface"))
                offset.append((b - a) / 2)
            offsets.append(math.hypot(*offset))
        result[key] = {"stationMm": stations, "centerOffsetMm": offsets}
    return result


def shoulder_sections(trees, origin):
    # Follow the outer surface across the overlap. Skip the armpit where
    # the ray can enter the torso instead of crossing the shoulder.
    from characters.rook.form import ELBOW, FOREARM, UPPER

    lateral = np.cross(FOREARM, UPPER)
    lateral /= np.linalg.norm(lateral)
    inward = np.cross(lateral, UPPER)
    heights = np.linspace(11, 14, 31)
    sections = []
    for angle in np.radians(np.arange(-165, 26, 5)):
        direction = Vector(math.cos(angle) * lateral + math.sin(angle) * inward)
        radii = []
        for height in heights:
            center = Vector(ELBOW - origin + height * UPPER)
            hits = [
                trees[key].ray_cast(center, direction, 6)[3]
                for key in ("figure", "sleeveL")
            ]
            radii.append(max(r for r in hits if r is not None))
        sections.append(radii)
    steps = np.abs(np.diff(sections, axis=1))
    return {
        "raysPerSection": len(sections),
        "maxStepPer01Mm": float(steps.max()),
        "p95StepPer01Mm": float(np.percentile(steps, 95)),
    }


def check(meta):
    data = {
        n.split("_")[-1].split(".")[-1]: (positions(o) * 1000, triangle_indices(o.data))
        for n, o in meshes().items()
    }
    trees = {
        n: BVHTree.FromPolygons(p.tolist(), f.tolist(), all_triangles=True)
        for n, (p, f) in data.items()
    }
    result = {"pairs": {}, "self": {}, "pressure": {}, "gapsMm": {}}
    result["balance"] = support(data)
    result["shieldArm"] = arm_sections(trees["figure"], meta["centerMm"])
    result["shoulder"] = shoulder_sections(trees, meta["centerMm"])
    # Check the whole open edge, including the hidden side at the armpit.
    from characters.rook.form import ELBOW, UPPER

    p, f = data["sleeveL"]
    points, index = np.unique(p, axis=0, return_inverse=True)
    tri = index[f]
    edges = np.vstack([tri[:, [i, (i + 1) % 3]] for i in range(3)])
    distinct, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    boundary = points[np.unique(distinct[counts == 1])]
    rim = boundary[(boundary + meta["centerMm"] - ELBOW) @ UPPER > 10]
    result["shoulder"]["rimVertices"] = len(rim)
    result["shoulder"]["rim"] = pressure(rim, trees["figure"])
    for a, b in combinations(sorted(data), 2):
        hits = trees[a].overlap(trees[b])
        if hits:
            p, f = data[a]
            q = p[f[[i for i, _ in hits]]].mean(1)
            if b in meta["grips"]:
                grip = meta["grips"][b]
                local_hits = (q - grip["positionMm"]) @ grip["rotation"]
                if (
                    np.max(abs(local_hits[:, 2])) > 4.5
                    or np.max(np.linalg.norm(local_hits[:, :2], axis=1)) > 2.6
                ):
                    raise ValueError("Body contact beyond grip: " + b)
            result["pairs"][a + "-" + b] = {
                "count": len(q),
                "low": q.min(0).tolist(),
                "high": q.max(0).tolist(),
            }
    for name, (p, f) in data.items():
        # glTF may split the same corner at a hard normal.
        _, corner = np.unique(p, axis=0, return_inverse=True)
        ids = [
            i
            for i, j in trees[name].overlap(trees[name])
            if i < j and set(corner[f[i]]).isdisjoint(corner[f[j]])
        ]
        result["self"][name] = len(ids)
        if name == "figure" and ids:
            q = p[f[ids]].mean(1)
            result["selfCenters"] = q.tolist()
    hand = data["figure"][0]
    for name, grip in meta["grips"].items():

        def local(p, grip=grip):
            return (p - grip["positionMm"]) @ grip["rotation"]

        x, y, z = local(hand).T
        pads = (abs(x) < 1.1) & (y < -0.6) & (y > -3.5)
        masks = {
            k: pads & (abs(z - h) < 0.68)
            for k, h in zip(
                ("little", "ring", "middle", "index"), (-3, -1.2, 0.55, 2.4)
            )
        }
        masks["thumb"] = (y > 0.9) & (y < 3.5) & (abs(x) < 2.5) & (z > 1.4) & (z < 4.75)
        masks["palm"] = (
            (abs(y) < 0.63)
            & (abs(x) < 3)
            & (abs(z) < 3.4)
            & (x * (1 if name == "shield" else -1) > 0)
        )
        for key, mask in masks.items():
            result["pressure"][name + "-" + key] = pressure(hand[mask], trees[name])
        if name == "shield":
            cuff = data["sleeveL"][0]
            along = local(cuff)[:, 1]
            result["pressure"]["strap"] = pressure(
                cuff[(along > 5) & (along < 14)], trees[name]
            )
        else:
            # Probe from the flared guard and pommel back to the hand, excluding the grip.
            sword = data[name][0]
            h = local(sword)[:, 2]
            for key, mask in [("guard", h > 4.55), ("pommel", h < -4.95)]:
                result["gapsMm"][key + "-hand"] = min(
                    trees["figure"].find_nearest(v)[3] for v in sword[mask]
                )
    for a, b in [("sword", "shield"), ("sleeveR", "sword"), ("fabric", "shield")]:
        result["gapsMm"][a + "-" + b] = min(
            trees[b].find_nearest(v)[3] for v in data[a][0]
        )
    return result


def validate(result):
    if (
        result["shoulder"]["maxStepPer01Mm"] > 0.1
        or result["shoulder"]["rim"]["maxSignedMm"] >= 0
    ):
        raise ValueError(result["shoulder"])
    allowed = {
        "fabric-figure",
        "figure-sleeveR",
        "figure-sleeveL",
        "figure-sword",
        "figure-shield",
        "shield-sleeveL",
    }
    if result["pairs"].keys() != allowed:
        raise ValueError(result["pairs"])
    if any(count for name, count in result["self"].items() if name != "figure"):
        raise ValueError(result["self"])
    for k, item in result["pressure"].items():
        if not -0.2 < item["minSignedMm"] <= 0:
            raise ValueError((k, item))
    if min(result["gapsMm"].values()) <= 0:
        raise ValueError(result["gapsMm"])


def views(folder):
    folder.mkdir()
    s = bpy.context.scene
    s.world = bpy.data.worlds.new("Review")
    cam = review_camera(s, 760, (0.86, 0.7, 0.48))
    s.display.shading.studio_light = "paint.sl"
    # Same framing at both stages, including the original outstretched arms.
    for name, yaw, pitch, x, y, z, span, hide in [
        ("front", 0, 0, 0, 0, 47, 105, ()),
        ("right", -90, 0, 0, 0, 47, 105, ()),
        ("left", 90, 0, 0, 0, 47, 105, ()),
        ("back", 180, 0, 0, 0, 47, 105, ()),
        ("oblique", -35, 12, 0, 0, 47, 105, ()),
        ("top", 0, 89.99, 0, 0, 47, 68, ()),
        ("play", 0, 63, 0, 0, 47, 105, ()),
        ("rear", 180, 63, 0, 0, 47, 105, ()),
        ("bottom", 0, -89.99, 0, 0, 5, 64, ()),
        ("hem", -25, -68, 0, 0, 10, 68, ()),
        ("grip", 45, 12, -16, -12, 50, 25, ("shield",)),
        ("wrist", -55, 7, -16, -12, 50, 28, ()),
        ("palm", -77, -35, 1, -10, 49, 32, ("sword",)),
        ("strap", -163, 8, 5, -6, 48, 38, ("sword",)),
        ("cuffs", -15, -26, 0, -8, 49, 56, ("sword", "shield")),
        ("arms", 0, 25, 0, 0, 52, 55, ("sword", "shield")),
        ("elbow", 93, 12, 11, 0, 52, 40, ("sword", "shield")),
        ("shoulder", 90, -4, 15, 5, 56, 27, ("shield",)),
        ("shoulder-back", 146, -9, 16, 7, 57, 23, ("shield",)),
        ("shoulder-under", 122, -45, 16, 7, 57, 22, ("shield", "sword")),
        ("shoulder-bare", 90, 0, 16, 7, 57, 23, ("shield", "sword", "sleeveL")),
        ("shield-arm", 128, -11, 13, 2, 54, 42, ()),
        ("profile", 54, 10, 9, 0, 54, 36, ("shield", "sword", "sleeveL")),
        ("crease", 33, 24, 10, 0, 54, 35, ("shield", "sword")),
        ("profile-cloth", 54, 10, 9, 0, 54, 36, ("shield", "sword")),
        ("crease-bare", 33, 24, 10, 0, 54, 35, ("shield", "sword", "sleeveL")),
        ("blade", 0, 0, -10, -15, 68, 47, ()),
        ("body", 0, 0, 0, 0, 47, 105, None),
        ("joints", 45, -12, 0, 0, 47, 105, None),
        ("hands", 0, 0, 0, 0, 52, 54, None),
        ("forearms", 0, 89.99, 0, 0, 52, 56, None),
    ]:
        for key, o in meshes().items():
            o.hide_render = (
                not key.endswith("figure") if hide is None else key.endswith(hide)
            )
        a, b = map(math.radians, (yaw, pitch))
        d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b)))
        cam.data.ortho_scale = span * 0.001
        cam.location = Vector((x, y, z)) * 0.001 + d
        cam.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
        cam.data.clip_start = 0.997 if name == "strap" else 0.001
        s.render.filepath = str(folder / (name + ".png"))
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    (take,) = sys.argv[sys.argv.index("--") + 1 :]
    out = room(take)
    meta = json.loads((out / "rook.json").read_bytes())
    qa = out / "blender-rook"
    qa.mkdir()
    results = {}
    for ext in ("blend", "glb"):
        path = verify(out / ("rook." + ext), meta[ext])
        if ext == "blend":
            bpy.ops.wm.open_mainfile(
                filepath=str(path), load_ui=False, use_scripts=False
            )
            views(qa / "after")
        else:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            bpy.ops.import_scene.gltf(filepath=str(path))
        bpy.context.view_layer.update()
        results[ext] = check(meta)
    (qa / "contacts.json").write_text(json.dumps(results, indent=2))
    if source("rook") != meta["source"]:
        raise ValueError("Source mismatch")
    views(qa / "before")
    for result in results.values():
        validate(result)
