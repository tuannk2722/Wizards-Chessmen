"""Build an isolated King rest study from the locked Master and M2 scene."""

import json
import re
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.king import lap, lap_cloak, motion
from motion_king import PROPS, prepare
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import ASSETS, ROOT, verify
from review_camera import review_camera


def setup(master):
    if master:
        return prepare()
    src = ASSETS / "characters/king"
    lock = json.loads((src / "runtime.json").read_bytes())
    path = verify(src / "runtime.blend", lock["sha256"]["runtime.blend"])
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.frame_set(301)
    rig = scene.objects["ARM_King"]
    for o in scene.objects:
        if o.animation_data and o.animation_data.action:
            o.animation_data.action = None
        if o.type == "MESH" and o.data.shape_keys:
            o.data.shape_keys.animation_data_clear()
    scene.timeline_markers.clear()
    return scene, rig


def pose(scene, rig, scale):
    props = [
        json.loads((ASSETS / "props" / name / "prop.json").read_bytes())
        for name in ("sword", "scabbard")
    ]
    a, b = [Vector(spec["centeredOriginMm"]) for spec in props]
    turn = Matrix.Rotation(props[0]["centeredRotationX"], 3, "X")
    hilt, rim, orient = lap.seated(rig, scale, turn.inverted() @ (b - a))
    for name, center in zip(PROPS[1:], (hilt, rim), strict=True):
        obj = scene.objects[name]
        obj.parent = None
        obj.hide_viewport = obj.hide_render = False
        obj.matrix_world = (
            Matrix.Translation(center * 0.001) @ orient.to_matrix().to_4x4()
        )
    scene.use_preview_range = False
    scene.frame_start = scene.frame_end = 0
    scene.frame_set(0)
    bpy.context.view_layer.update()
    v = points(scene)
    sword, shell = [v[name] for name in PROPS[1:]]
    loads = [sword[(sword[:, 2] < 37) & (sword[:, 0] < 0)]]
    for sign in (-1, 1):
        x = sign * shell[:, 0]
        loads.append(shell[(x > 1) & (x < 9) & (shell[:, 2] < 38.5)][::3])
    lap.bearing(scene.objects["Robe"], v["Robe"], loads, rim, orient)
    lap_cloak.drape_panels(scene.objects["Cloak"], rig, v)
    bpy.context.view_layer.update()


def points(scene):
    graph = bpy.context.evaluated_depsgraph_get()
    return {
        o.name: positions(o.evaluated_get(graph)) * 1000
        for o in scene.objects
        if o.type == "MESH" and not o.hide_render
    }


def review(scene, out):
    cam = review_camera(scene, 720, (0.85, 0.66, 0.44))
    for tag, angle, e, center, size in [
        ("front", 0, 0.16, (0, -14, 42), 94),
        ("side", 90, 0.16, (0, -14, 42), 94),
        ("three", -40, 0.7, (0, -14, 42), 94),
        ("other", -90, 0.16, (0, -14, 42), 94),
        ("rear", 180, 0.1, (0, -14, 42), 94),
        ("bottom", 0, -25, (0, -14, 28), 79),
        ("hem", -32, -1.9, (0, -24, 12), 48),
        ("cuffL", 28, -0.68, (14, -21, 41), 22),
        ("cuffR", -32, -0.68, (-14, -19, 42), 22),
        ("lap", 0, 0.65, (2, -25, 40), 61),
        ("mantle", 0, 0.14, (0, -8, 49), 55),
        ("mantleL", 65, 0.05, (16, -6, 49), 32),
        ("mantleR", -65, 0.05, (-16, -6, 49), 32),
        ("left", 30, 0.1, (13, -28, 40), 18),
        ("right", -22, -0.32, (-15, -24, 42), 18),
        ("under", 0, -0.8, (0, -25, 40), 52),
        ("body", 0, 0.12, (0, -14, 42), 94),
        ("bodySide", 90, 0.2, (0, -14, 42), 94),
        ("backL", 145, 0.18, (13, -29, 39), 17),
        ("backR", -145, 0.25, (-14, -24, 41), 17),
        ("cloth", 0, 2, (0, -26, 37), 34),
    ]:
        a = np.radians(angle)
        offset = Vector((np.sin(a), -np.cos(a), e)).normalized() * 0.28
        if tag.startswith(("body", "back")) or tag == "cloth":
            for obj in scene.objects:
                if obj.type == "MESH":
                    obj.hide_render = obj.name not in (
                        ("Robe",) if tag == "cloth" else ("Body", *PROPS[1:])
                    )
            if tag.startswith("back"):
                offset *= 0.069
        cam.location = Vector(center) * 0.001 + offset
        cam.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(out / (tag + ".png"))
        bpy.ops.render.render(write_still=True)


def measure(scene, out, scale):
    v = points(scene)
    faces = {k: triangle_indices(scene.objects[k].data) for k in v}
    trees = {
        k: BVHTree.FromPolygons(x, faces[k], all_triangles=True) for k, x in v.items()
    }
    result = {"scale": scale, "overlap": {}, "handMm": {}, "lapMm": {}}
    cloak = trees["Cloak"]
    result["cloakPairs"] = {}
    for name in ("Body", "Sleeve_R", "Sleeve_L", "Cloak"):
        f = faces["Cloak"]
        pairs = cloak.overlap(trees[name])
        if name == "Cloak":
            pairs = [
                (i, j) for i, j in pairs if i < j and not set(f[i]).intersection(f[j])
            ]
        centres = v["Cloak"][f[[i for i, _ in pairs]]].mean(1)
        result["cloakPairs"][name] = int(
            ((abs(centres[:, 0]) > 10) & (centres[:, 2] > 37)).sum()
        )
    result["armrestMm"] = {}
    for side, sign in motion.SIDES.items():
        gaps = []
        for x, y, z in v["Cloak"]:
            if 16 < sign * x < 20 and -12 < y < 3 and z < 40:
                top = trees["KingThroneMesh"].ray_cast((x, y, 40), (0, 0, -1))[0]
                if top:
                    gaps.append(float(z - top.z) * scale)
        result["armrestMm"][side] = min(gaps)
    for a in (*PROPS[1:], "Body", "Sleeve_L", "Sleeve_R"):
        for b in ("Robe", "KingThroneMesh", "Body", "Sleeve_R", "Sleeve_L"):
            if a == b or b + "/" + a in result["overlap"]:
                continue
            pairs = trees[a].overlap(trees[b])
            if pairs:
                x = v[a][faces[a][[i for i, j in pairs]]].mean(1)
                result["overlap"][a + "/" + b] = [
                    len(pairs),
                    x.min(0).tolist(),
                    x.max(0).tolist(),
                ]
                if (a in PROPS[1:] and b not in ("Body", "Robe")) or (
                    a == "Body" and b in ("Robe", "KingThroneMesh")
                ):
                    raise ValueError((a, b))
    for prop, sign in [("SwordMesh", -1), ("ScabbardMesh", -1), ("ScabbardMesh", 1)]:
        pts = v[prop]
        x = sign * pts[:, 0]
        pts = pts[(x > 1) & (x < 10) & (pts[:, 2] < 39)]
        ds = []
        for pt in pts:
            q = trees["Robe"].ray_cast((pt[0], pt[1], 45), (0, 0, -1))[0]
            if q:
                ds.append(float(pt[2] - q.z))
        result["lapMm"][prop + ("_R" if sign < 0 else "_L")] = min(ds) * scale
    f = faces["Body"]
    cross = [
        i
        for i, j in trees["Body"].overlap(trees["Body"])
        if i < j and not set(f[i]).intersection(f[j])
    ]
    k = v["Body"][f[cross]].mean(1)
    result["bodySelf"] = len(k)
    result["handsSelf"] = int(((k[:, 1] < -20) & (k[:, 2] > 34)).sum())
    f = faces["Robe"]
    intersections = [
        i
        for i, j in trees["Robe"].overlap(trees["Robe"])
        if i < j and not set(f[i]).intersection(f[j])
    ]
    k = v["Robe"][f[intersections]].mean(1)
    result["lapSelf"] = int(((k[:, 1] < -20) & (k[:, 2] > 34)).sum())
    result["robeSelf"] = len(k)
    robe = scene.objects["Robe"]
    keys = robe.data.shape_keys.key_blocks
    result["pressureMinMm"] = min(
        (p.co.z - b.co.z) * 1000 * scale
        for p, b in zip(keys["Pressure"].data, keys["Basis"].data, strict=True)
    )
    o = scene.objects["Body"]
    for side, prop in [("R", "SwordMesh"), ("L", "ScabbardMesh")]:
        for digit in ("Hand", *motion.DIGITS):
            ids = {
                g.index
                for g in o.vertex_groups
                if g.name.startswith(digit + "_") and g.name.endswith("_" + side)
            }
            pts = [
                v["Body"][p.index]
                for p in o.data.vertices
                if any(g.group in ids and g.weight > 0.4 for g in p.groups)
            ]
            near = []
            for pt in pts:
                q, n, _, d = trees[prop].find_nearest(pt)
                near.append(d if n.dot(Vector(pt) - q) > 0 else -d)
            result["handMm"][digit + "_" + side] = min(near) * scale
    blade = scene.objects["ScabbardMesh"].matrix_world.to_3x3() @ Vector((0, 0, 1))
    hand = scene.objects["ARM_King"].pose.bones["Hand_L"]
    target = (
        hand.matrix
        @ hand.bone.matrix_local.inverted()
        @ (Vector(lap.GRIP["L"][0]) * 0.001)
    )
    rim = scene.objects["ScabbardMesh"].matrix_world.translation
    result["leftMm"] = (target - rim).dot(blade) * 1000 * scale
    result["pitchDeg"] = float(np.degrees(np.arcsin(-blade.z)))
    result["forwardDeg"] = float(np.degrees(np.arctan2(-blade.y, blade.x)))
    result["floorMm"] = float(v["Body"][:, 2].min()) * scale
    result["sizeMm"] = (
        np.ptp(np.concatenate(list(v.values())), axis=0) * scale
    ).tolist()
    print(result["handMm"], result["lapMm"], result["handsSelf"], flush=True)
    (out / "checks.json").write_text(json.dumps(result, indent=2))
    return result


def save(scene, out):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                space = area.spaces.active
                space.clip_start = 0.0001
                space.overlay.show_overlays = False
                space.region_3d.view_location = (0, -0.014, 0.042)
                space.region_3d.view_distance = 0.145
                space.region_3d.view_rotation = Vector((0.32, 1, -0.32)).to_track_quat(
                    "-Z", "Y"
                )
                space.region_3d.view_perspective = "ORTHO"
    bpy.ops.object.select_all(action="DESELECT")
    before = points(scene)
    path = str(out / "king.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    bpy.ops.wm.open_mainfile(filepath=path, use_scripts=False, load_ui=False)
    scene = bpy.context.scene
    for name, xyz in points(scene).items():
        np.testing.assert_allclose(xyz, before[name], rtol=0, atol=0.001)
    return scene


def export(scene, out, scale):
    """Freeze only the inspection GLB. Keep all controls in the BLEND."""
    from mathutils.kdtree import KDTree

    before = points(scene)
    graph = bpy.context.evaluated_depsgraph_get()
    copies = {}
    for name in before:
        obj = scene.objects[name].evaluated_get(graph)
        mesh = bpy.data.meshes.new_from_object(
            obj, preserve_all_data_layers=True, depsgraph=graph
        )
        copies[name] = (mesh, Matrix.Scale(scale, 4) @ obj.matrix_world)
    bpy.ops.object.select_all(action="DESELECT")
    for name, (mesh, world) in copies.items():
        scene.objects[name].name = "Source_" + name
        obj = bpy.data.objects.new(name, mesh)
        scene.collection.objects.link(obj)
        obj.matrix_world = world
        obj.select_set(True)
    path = str(out / "king-source.glb")
    bpy.ops.export_scene.gltf(
        filepath=path,
        use_selection=True,
        export_animations=False,
        export_skins=False,
        export_morph=False,
        export_tangents=True,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=path)
    actual = points(bpy.context.scene)
    if before.keys() != actual.keys():
        raise ValueError(actual.keys())
    errors = {}
    for name, xyz in before.items():
        target = xyz * scale
        peak = 0
        for a, b in [(target, actual[name]), (actual[name], target)]:
            tree = KDTree(len(a))
            for i, p in enumerate(a):
                tree.insert(p, i)
            tree.balance()
            peak = max(peak, max(tree.find(p)[2] for p in b))
        if peak > 0.001:
            raise ValueError((name, peak))
        errors[name] = peak
    (out / "roundtrip.json").write_text(json.dumps(errors, indent=2))


if __name__ == "__main__":
    take, level = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch("[a-z0-9-]+", take) or level not in ("master", "m2"):
        raise ValueError(take)
    out = ROOT / "artifacts/king-lap" / take / level
    out.mkdir(parents=True)
    scale = json.loads((ASSETS / "scale.json").read_bytes())["percent"]["k"] / 100
    scene, rig = setup(level == "master")
    pose(scene, rig, scale)
    scene = save(scene, out)
    result = measure(scene, out, scale)
    review(scene, out)
    for name in scene.objects:
        if name.type == "MESH":
            name.hide_render = False
    export(scene, out, scale)
