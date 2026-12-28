"""Measure finger opposition and layer contacts, then render matched views."""

import json
import math
import sys
from itertools import combinations
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
import numpy as np
from characters.bishop.form import COVER, MID, SPINE, STAFF
from m31_pieces import source
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import verify
from review_camera import review_camera
from scale_bishop import meshes, room


def pressure(data, center):
    def surface(name):
        p, f = data[name]
        return BVHTree.FromPolygons(p.tolist(), f.tolist(), all_triangles=True)

    hand = data["figure"][0]
    results = {}
    for prop in ["book", "crozier"]:
        tree = surface(prop)
        if prop == "book":
            x, y, z = ((hand + center - SPINE) @ COVER).T
            low, high = 1.05, 6
            front = (y < -1.2) & (x > low) & (x < high)
            thumb = (y > 1) & (x > 1) & (x < 5) & (y < 3.8) & (z > 0.5) & (z < 3.8)
            palm = (abs(y) < 1.1) & (abs(x) < 1.2) & (abs(z) < 2.5)
            heights = [-2.25, -0.92, 0.62, 2.1]
        else:
            x, y, z = (hand + center - STAFF).T
            front = (y < -0.6) & (abs(x) < 1.3)
            thumb = (
                (y > 0.1) & (y < 2.5) & (x < -0.05) & (x > -2.7) & (z > 0.7) & (z < 3.6)
            )
            palm = (abs(y) < 0.6) & (x > 0.85) & (x < 2.6) & (abs(z) < 2.6)
            heights = [-2.32, -0.89, 0.64, 2.1]
        masks = [front & (abs(z - h) < 0.6) for h in heights] + [thumb, palm]
        for region, mask in zip(
            ["little", "ring", "middle", "index", "thumb", "palm"], masks
        ):
            distances = []
            for pt in hand[mask]:
                near, n, _, d = tree.find_nearest(pt)
                distances.append(float(d * np.sign(np.dot(pt - near, n))))
            if not distances or min(distances) > 0.0 or min(distances) < -0.20:
                raise ValueError((prop, region, distances[:5]))
            results[prop + "-" + region] = {
                "minSignedMm": round(min(distances), 4),
                "samplesWithin006": sum(abs(d) < 0.06 for d in distances),
            }
    return results


def sweep(data, coat, center, *, reach=False):
    """Probe the opening with rigid sleeve and exposed hand samples, not an animation."""
    points, triangles = data["figure"]
    x, y, z = (points + center).T
    result = {}
    for sign, sleeve in [(-1, "sleeveR"), (1, "sleeveL")]:
        # Use the M3B frame so a change of bounding box cannot move the hinge.
        pivot = np.array([MID + sign * 12.1, 3.24, 46.8]) - center
        distal = (y < -7.86) & (sign * (x - MID) > 2) & (z > 41) & (z < 56)
        ids, faces = np.unique(triangles[distal[triangles].all(1)], return_inverse=True)
        if not len(ids):
            raise ValueError("Empty hand sample")
        for label, (p, f) in [
            (sleeve, data[sleeve]),
            ("hand" + sleeve[-1], (points[ids], faces.reshape(-1, 3))),
        ]:
            lever = p - pivot
            misses = []
            samples = 0
            for pitch in range(-10, 31, 5):
                for yaw in range(-10, 21, 5):
                    a, b = np.radians([-pitch, sign * yaw])
                    c, s = np.cos(a), np.sin(a)
                    u, v = np.cos(b), np.sin(b)
                    rotation = np.array(
                        [[u, -v * c, v * s], [v, u * c, -u * s], [0, s, c]]
                    )
                    q = lever @ rotation.T + pivot
                    if reach:
                        # A second path lets the elbow travel with the upper arm.
                        # Approximate its 11 mm arc, keeping the same world forearm angle.
                        flexion = np.radians(max(pitch, 0) * 0.5)
                        q[:, 1] -= 11 * np.sin(flexion)
                        q[:, 2] += 11 * (1 - np.cos(flexion))
                    tree = BVHTree.FromPolygons(
                        q.tolist(), f.tolist(), all_triangles=True
                    )
                    samples += 1
                    if coat.overlap(tree):
                        misses.append([pitch, yaw])
            result[label] = {"samples": samples, "intersectionsDeg": misses}
    return result


def drape(trees, center):
    """Probe the lower front edge and the sides over the pleated alb in mm."""
    middle = MID - center[0]
    offsets = {}
    for side, sign in (("right", -1), ("left", 1)):
        rows = []
        for z in (8, 10, 14, 18, 22, 25, 30, 36, 40):
            origin = Vector((middle, 1.94 - center[1], z))
            samples = []
            for degrees in range(-75, 41):
                angle = math.radians(degrees)
                ray = Vector((sign * math.cos(angle), math.sin(angle), 0))
                inside = trees["cope"].ray_cast(origin, ray)[3]
                outside = trees["fabric"].ray_cast(origin + 25 * ray, -ray)[3]
                if inside is not None and outside is not None:
                    samples.append((degrees, inside + outside - 25))
            if not samples:
                raise ValueError(("No radial samples", side, z))
            rows.append(
                {
                    "height": z,
                    "edgeDeg": samples[0][0],
                    "edgeMinMm": round(min(g for _, g in samples[:8]), 3),
                    "minMm": round(min(g for _, g in samples), 3),
                }
            )
        offsets[side] = rows
    return offsets


def facing_profile(coat, center):
    """Measure the underside of the chest border in front view, in mm."""
    profiles = {}
    for side, sign in (("right", -1), ("left", 1)):
        heights = {}
        for dx in (0, 4, 8, 10, 12, 14, 16):
            x = MID - center[0] + sign * dx
            for z in np.arange(42, 62, 0.025):
                hit = coat.ray_cast((x, -25, z), (0, 1, 0))[0]
                if hit is not None and hit.y < 0:
                    heights[dx] = round(float(z), 3)
                    break
            else:
                heights[dx] = None
        profiles[side] = heights
    return profiles


def shoulder_probe(trees, center):
    """Find tunic crests poking through the facing behind the hands."""
    samples = 0
    exposed = []
    for z in np.linspace(54.8, 62, 289):
        for dx in np.linspace(-14, 14, 1121):
            origin = (MID - center[0] + dx, -25, z)
            coat = trees["cope"].ray_cast(origin, (0, 1, 0))[0]
            if coat is None or coat.y >= 0:
                continue
            body = trees["figure"].ray_cast(origin, (0, 1, 0))[0]
            if body is None or body.y < -9:
                continue
            samples += 1
            if body.y < coat.y:
                exposed.append(coat.y - body.y)
    return {
        "samples": samples,
        "exposed": len(exposed),
        "maxMm": max(exposed, default=0),
    }


def contacts(center):
    data = {
        name.split("_")[-1].split(".")[-1]: (
            positions(o) * 1000,
            triangle_indices(o.data),
        )
        for name, o in meshes().items()
    }
    trees = {
        name: BVHTree.FromPolygons(p.tolist(), f.tolist(), all_triangles=True)
        for name, (p, f) in data.items()
    }
    # Cast through the closure with props hidden. Measure the visible outside
    # relative to the tunic, not the air gap or the thickness of either layer.
    offsets = []
    # The shorter facing closes just under the collar. Below it the tunic
    # must be visible across the chest, including above both cuffs.
    for z in np.linspace(58.2, 60.0, 131):
        for dx in np.linspace(-0.6, 0.6, 25):
            ray = (MID - center[0] + dx, -25, z)
            body = trees["figure"].ray_cast(ray, (0, 1, 0))[3]
            cloth = trees["cope"].ray_cast(ray, (0, 1, 0))[3]
            if body is None or cloth is None or cloth >= body:
                raise ValueError(("Exposed tunic in closure", ray))
            offsets.append(body - cloth)
    openings = {}
    for z in [10, 25, 40, 50, 55]:
        clear = []
        for sign in (-1, 1):
            for dx in np.arange(0, 25, 0.05):
                ray = (MID - center[0] + sign * dx, -25, z)
                hit = trees["cope"].ray_cast(ray, (0, 1, 0))[0]
                if hit is not None and hit.y < 0:
                    break
            else:
                # The front edge has already turned behind the midplane.
                dx = None
            clear.append(None if dx is None else round(float(dx), 2))
        openings[z] = clear
    result = {
        "grip": pressure(data, center),
        "drape": drape(trees, center),
        "sweep": sweep(data, trees["cope"], center),
        "reach": sweep(data, trees["cope"], center, reach=True),
        "frontHalfWidthsMm": openings,
        "facingHeightMm": facing_profile(trees["cope"], center),
        "shoulders": shoulder_probe(trees, center),
        "self": {},
        "pairs": {},
        "closure": {
            "rays": len(offsets),
            "outerOffsetMm": [min(offsets), max(offsets)],
        },
    }
    # Exact coincident vertices split by glTF normals still share a corner.
    for name, tree in trees.items():
        p, f = data[name]
        _, corner = np.unique(p, axis=0, return_inverse=True)
        ids = [
            i
            for i, j in tree.overlap(tree)
            if i < j and set(corner[f[i]]).isdisjoint(corner[f[j]])
        ]
        result["self"][name] = len(ids)
        if name == "figure" and ids:
            q = p[f[ids]].mean(1)
            result["forearmsSelf"] = int(
                ((q[:, 2] > 40) & (q[:, 2] < 56) & (q[:, 1] < -5)).sum()
            )
    for a, b in combinations(sorted(data), 2):
        hits = trees[a].overlap(trees[b])
        if not hits:
            continue
        p, f = data[a]
        q = p[f[[i for i, j in hits]]].mean(1)
        result["pairs"][a + "-" + b] = {
            "count": len(hits),
            "low": q.min(0).tolist(),
            "high": q.max(0).tolist(),
        }
    return result


def views(folder):
    folder.mkdir()
    s = bpy.context.scene
    s.world = bpy.data.worlds.new("Review")
    cam = review_camera(s, 760, (0.86, 0.7, 0.48))
    s.display.shading.studio_light = "paint.sl"
    for name, yaw, pitch, z, span, depth in [
        ("front", 0, 0, 48, 109, 0),
        ("right", -90, 0, 48, 109, 0),
        ("left", 90, 0, 48, 109, 0),
        ("back", 180, 0, 48, 109, 0),
        ("oblique", -36, 12, 48, 109, 0),
        ("top", 0, 89.99, 48, 109, 0),
        ("play", 0, 63, 48, 109, 0),
        ("rear", 180, 63, 48, 109, 0),
        ("grips", 0, 7, 50, 46, -9),
        ("spine", -55, 12, 50, 42, -9),
        ("palm", 52, 9, 50, 42, -9),
        ("chest", 0, 4, 55, 32, -6),
        ("profile", -67, 5, 55, 32, -6),
        ("mouths", 0, -27, 48, 52, -9),
        ("hem", 0, -78, 10, 68, 0),
        ("bottom", 0, -89.99, 5, 65, 0),
        ("sleeves", 0, 9, 49, 48, -8),
        ("skirt", -38, 8, 48, 109, 0),
        ("body", 0, 0, 48, 109, 0),
        ("joints", -44, -12, 48, 109, 0),
        ("elbows", 42, 15, 48, 60, 0),
    ]:
        for key, o in meshes().items():
            hide = False
            if name in ("chest", "profile", "sleeves", "skirt"):
                hide = key.endswith(("book", "crozier"))
            if name in ("skirt", "sleeves"):
                hide = hide or key.endswith("cope")
            if name in ("body", "joints", "elbows"):
                hide = not key.endswith("figure")
            o.hide_render = hide
        a, b = map(math.radians, (yaw, pitch))
        direction = Vector(
            (math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))
        )
        cam.data.ortho_scale = span * 0.001
        cam.location = Vector((0, depth, z)) * 0.001 + direction
        cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = str(folder / (name + ".png"))
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    (take,) = sys.argv[sys.argv.index("--") + 1 :]
    out = room(take)
    meta = json.loads((out / "bishop.json").read_bytes())
    qa = out / "blender-bishop"
    qa.mkdir()
    center = np.array(meta["centerMm"])
    result = {}
    for ext in ["blend", "glb"]:
        path = verify(out / ("bishop." + ext), meta[ext])
        if ext == "blend":
            bpy.ops.wm.open_mainfile(
                filepath=str(path), load_ui=False, use_scripts=False
            )
            views(qa / "after")
        else:
            bpy.ops.wm.read_factory_settings(use_empty=True)
            bpy.ops.import_scene.gltf(filepath=str(path))
        bpy.context.view_layer.update()
        result[ext] = contacts(center)
        print(result[ext], flush=True)
    (qa / "contacts.json").write_text(json.dumps(result, indent=2))
    if source("bishop") != meta["source"]:
        raise ValueError("Wrong source")
    views(qa / "before")
