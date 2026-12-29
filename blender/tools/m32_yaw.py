"""Measure the first throne hit for each supported knight heading, in mm.

Run with Blender -- pass01 [--views]. The separate --create switch can
author a new asset from the locked meshes only when the file is absent.
"""

import argparse
import hashlib
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import intersect_ray_tri

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets/animations"
OUTPUT = ASSETS / "m32-yaw.json"

# Nominal compass headings and the verified ends of the useful arcs.
# The original 100-degree contacts are still stored in the base assets.
HEADINGS = {
    "far": [83, 90, 114, 255, 270, 272],
    "straight": [69, 90, 123, 263, 270, 309],
    "diagonal": [77, 135, 152, 277, 315, 348],
}


def checked(path, digest):
    raw = path.read_bytes()
    assert hashlib.sha256(raw).hexdigest() == digest, path
    return raw


def load_scene(*, balanced=False):
    """Import only the approved return and knight GLBs into an empty CLI scene."""
    if not bpy.app.background:
        raise RuntimeError("Use a separate Blender background process")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    lock = json.loads((ASSETS / "m2.json").read_bytes())
    folder = ROOT / "artifacts/m2" / lock["take"]
    hashes = lock["sha256"]
    manifest = json.loads(
        checked(folder / "demo/manifest.json", hashes["demo/manifest.json"])
    )

    def load(path, digest):
        checked(path, digest)
        before = set(scene.objects)
        bpy.ops.import_scene.gltf(filepath=str(path), import_pack_images=False)
        return set(scene.objects) - before

    def layers(objects):
        return sorted(
            (o for o in objects if o.type == "MESH" and o.find_armature()),
            key=lambda o: o.name,
        )

    queen = load(folder / "recovery/motion.glb", hashes["recovery/motion.glb"])
    if balanced:
        scale = json.loads((ROOT / "assets/scale.json").read_bytes())
        pin = json.loads((ROOT / "assets/characters/knight/scale.json").read_bytes())
        assert scale["knightTake"] == pin["take"]
        knight = load(ROOT / "artifacts/scale-review" / pin["take"] / "knight.glb", pin["sha256"]["knight.glb"])
        anchor = bpy.data.objects.new("QueenScale", None)
        scene.collection.objects.link(anchor)
        for obj in queen:
            if not obj.parent:
                obj.parent = anchor
        anchor.scale = (scale["percent"]["q"] / 100,) * 3
        queen.add(anchor)
    else:
        knight = load(ROOT / "artifacts/m31/pieces/knight.glb", manifest["knight"])
    for obj in knight:
        if obj.type == "ARMATURE":
            obj.data.pose_position = "REST"
    scene.frame_set(19)
    chair = scene.objects["ThroneMesh"]
    body, parts = layers(queen), layers(knight)
    assert len(body) == 8 and len(parts) == 12
    assert len(chair.data.polygons) == 6900
    assert sum(len(o.data.polygons) for o in parts) == 48000
    assert chair.matrix_world.translation.length < 1e-6
    return queen, chair, body, parts


def vertices(obj):
    mesh = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [(mesh.matrix_world @ v.co) * 1000 for v in mesh.data.vertices]


def faces(obj):
    return [p.vertices[:] for p in obj.data.polygons]


def vec(v):
    return Vector((v[0], -v[2], v[1]))


def xyz(point):
    return [point.x, point.z, -point.y]


def bounds(points):
    return [(min(a), max(a)) for a in zip(*points)]


def bvh(points, triangles):
    return BVHTree.FromPolygons(points, triangles, all_triangles=True)


def target_matrix(config, yaw):
    # Leave the animated queen in the GLB frame. Pull the knight back by the
    # seated offset, then add it to the contact point when returning to game space.
    distance = Vector((0, -config["attackReach"], 0))
    origin = vec(config.get("seatOffset", [0, 0, 0]))
    return (
        Matrix.Translation(distance - origin)
        @ Matrix.Rotation(math.radians(yaw), 4, "Z")
        @ Matrix.Translation(vec(config["bindOffset"]))
        @ Matrix.Scale(config["knightScale"], 4)
    )


def targets_for(matrix, geometry):
    result = {}
    for name, (points, triangles) in geometry.items():
        transformed = [matrix @ p for p in points]
        result[name] = (bounds(transformed), bvh(transformed, triangles))
    return result


def overlap(tree, targets):
    return {n: pairs for n, (_, t) in targets.items() if (pairs := tree.overlap(t))}


def check_body(body, candidates):
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in body:
        mesh = obj.evaluated_get(graph)
        box = bounds((mesh.matrix_world @ Vector(p)) * 1000 for p in mesh.bound_box)
        tree = None
        for key, targets in candidates.items():
            for name, (other, target) in targets.items():
                if any(a > d or b < c for (a, b), (c, d) in zip(box, other)):
                    continue
                if tree is None:
                    tree = bvh(vertices(obj), faces(obj))
                assert not tree.overlap(target), (
                    key,
                    bpy.context.scene.frame_current_final,
                    obj.name,
                    name,
                )


def intersection(a, b):
    # A throne edge may strike the middle of a horse triangle, or vice versa.
    # Track the material point on the rigid throne, not the closest mesh vertex.
    points = []
    for edges, face in [(a, b), (b, a)]:
        for start, end in zip(edges, edges[1:] + edges[:1]):
            point = intersect_ray_tri(*face, end - start, start)
            if (
                point is not None
                and (point - start).length <= (end - start).length + 1e-5
            ):
                points.append(point)
    return points


def measure(chair, triangles, body, horse, config, yaw, targets, tick, primary="horse"):
    scene = bpy.context.scene

    def sample(frame):
        scene.frame_set(int(frame), subframe=frame % 1)
        points = vertices(chair)
        tree = bvh(points, triangles)
        return points, tree, overlap(tree, targets)

    lo, hi = (tick - 1) / 4, tick / 4
    for _ in range(12):
        mid = (lo + hi) / 2
        if sample(mid)[2]:
            hi = mid
        else:
            lo = mid
    points, tree, pairs = sample(hi)
    check_body(body, {yaw: targets})
    assert list(pairs) == [primary], (config["attackReach"], yaw, hi, list(pairs))
    matrix = target_matrix(config, yaw)
    vertices_h, triangles_h = horse
    intersections = []
    for i, j in pairs[primary]:
        a = [points[k] for k in triangles[i]]
        b = [matrix @ vertices_h[k] for k in triangles_h[j]]
        intersections.extend(intersection(a, b))
    assert intersections, (yaw, hi)
    point = sum(intersections, Vector()) / len(intersections)
    gap = max(tree.find_nearest(point)[3], targets[primary][1].find_nearest(point)[3])
    assert gap < 0.01, (yaw, hi, gap)
    local = chair.matrix_world.inverted() @ (point / 1000)
    prior = hi - 0.1
    scene.frame_set(int(prior), subframe=prior % 1)
    direction = (point - (chair.matrix_world @ local) * 1000).normalized()
    origin = vec(config.get("seatOffset", [0, 0, 0]))
    result = {
        "knightYaw": yaw,
        "impactFrame": hi,
        "impactPoint": xyz(point + origin),
        "impactDir": xyz(direction),
    }
    print(config["attackReach"], yaw, hi, primary, "gap", gap, flush=True)
    return result, gap


def sweep(chair, body, parts, configs):
    geometry = {obj.name: (vertices(obj), faces(obj)) for obj in parts}
    points = [p for verts, _ in geometry.values() for p in verts]
    bind = Vector((min(a) + max(a)) * -0.87 / 2 for a in zip(*points))
    bind.z = -min(v.z for v in points) * 0.87
    pending = {}
    for kind, config in configs.items():
        assert config["knightScale"] == 0.87
        assert math.dist(xyz(bind), config["bindOffset"]) < 0.001
        for yaw in HEADINGS[kind]:
            pending[kind, yaw] = targets_for(target_matrix(config, yaw), geometry)

    # One evaluation of each of the eight body layers per quarter frame for
    # all headings. Drop a pair from the scan only after refining its first hit.
    scene = bpy.context.scene
    triangles = faces(chair)
    contacts, errors = {}, {}
    for tick in range(19 * 4, 114 * 4 + 1):
        scene.frame_set(tick // 4, subframe=tick % 4 / 4)
        tree = bvh(vertices(chair), triangles)
        struck = [key for key, targets in pending.items() if overlap(tree, targets)]
        check_body(body, {k: v for k, v in pending.items() if k not in struck})
        for kind, yaw in struck:
            contact, gap = measure(
                chair,
                triangles,
                body,
                geometry["horse"],
                configs[kind],
                yaw,
                pending.pop((kind, yaw)),
                tick,
            )
            contacts[kind, yaw] = contact
            errors[f"{kind}-{yaw}"] = gap
        if not pending:
            break
    assert not pending, list(pending)
    result = {
        kind: [contacts[kind, yaw] for yaw in yaws] for kind, yaws in HEADINGS.items()
    }
    return result, errors


def render(out, queen, parts, configs, result):
    # Isolate the contact with the same full-body and close views as m32_contact.
    # After the hit the victim is hidden. The game renders the actual debris.
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.display.render_aa = "5"
    scene.display.shading.color_type = "OBJECT"
    scene.display.shading.show_cavity = True
    for obj in scene.objects:
        if obj.type == "MESH":
            obj.color = (0.46, 0.06, 0.08, 1) if obj in queen else (0.96, 0.8, 0.58, 1)
    cam = bpy.data.objects.new("Yaw", bpy.data.cameras.new("Yaw"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    roots = {
        obj
        for obj in scene.objects
        if obj not in queen and obj != cam and not obj.parent
    }
    anchor = bpy.data.objects.new("Victim", None)
    scene.collection.objects.link(anchor)
    for obj in roots:
        obj.parent = anchor
    for kind, variants in result.items():
        config = configs[kind]
        origin = vec(config.get("seatOffset", [0, 0, 0]))
        for variant in variants:
            yaw = variant["knightYaw"]
            transform = target_matrix(config, yaw)
            transform.translation *= 0.001
            anchor.matrix_world = transform
            hit = (vec(variant["impactPoint"]) - origin) / 1000
            folder = out / "views" / f"{kind}-{yaw}"
            for name, view in {
                "front": (0, -1, 0.16),
                "left": (-1, 0, 0.16),
                "right": (1, 0, 0.16),
                "back": (0, 1, 0.16),
                "diagonal": (0.8, -1, 0.75),
                "detail": (0.24, -1, 0.19),
            }.items():
                center = hit if name == "detail" else Vector((0, -0.042, 0.05))
                cam.data.ortho_scale = 0.049 if name == "detail" else 0.19
                direction = Vector(view).normalized()
                cam.location = center + direction * 0.35
                cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
                for label, offset in (("before", -1), ("touch", 0), ("after", 1)):
                    frame = variant["impactFrame"] + offset
                    scene.frame_set(int(frame), subframe=frame % 1)
                    for obj in parts:
                        obj.hide_render = offset > 0
                    scene.render.filepath = str(folder / f"{name}-{label}.jpg")
                    bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("take")
    parser.add_argument("--views", action="store_true")
    parser.add_argument("--create", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    assert re.fullmatch(r"[a-zA-Z0-9][\w-]*", args.take)
    out = ROOT / "artifacts/m32/r6-angles" / args.take
    assert not out.exists(), "Choose a new take"
    if args.create and OUTPUT.exists():
        raise FileExistsError(OUTPUT)
    configs = {
        "far": json.loads((ASSETS / "m32.json").read_bytes()),
        **json.loads((ASSETS / "m32-near.json").read_bytes()),
    }
    queen, chair, body, parts = load_scene()
    result, errors = sweep(chair, body, parts, configs)
    if args.create:
        with OUTPUT.open("x", encoding="utf-8", newline="\n") as target:
            target.write(json.dumps(result, indent=2) + "\n")
    expected = json.loads(OUTPUT.read_bytes())
    assert expected.keys() == result.keys()
    for kind, variants in result.items():
        for measured, saved in zip(variants, expected[kind], strict=True):
            assert measured.keys() == saved.keys()
            assert measured["knightYaw"] == saved["knightYaw"]
            assert abs(measured["impactFrame"] - saved["impactFrame"]) < 0.001
            for key in ("impactPoint", "impactDir"):
                assert math.dist(measured[key], saved[key]) < 0.001, (kind, key)
    out.mkdir(parents=True)
    report = {"contacts": result, "surfaceGapMm": errors}
    (out / "check.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    if args.views:
        render(out, queen, parts, configs, result)


if __name__ == "__main__":
    main()
