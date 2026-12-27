"""Mounted r12 comparison builds. Keep the working Master separate from QA."""

import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.motion import SOURCE
from knight_review import folder
from pipeline.export.authoring import save_model
from pipeline.export.motion import export_skinned
from pipeline.geometry.inspect_mesh import inspect_mesh, positions, triangle_indices
from pipeline.geometry.reduction import collapse
from pipeline.rigging.skin import check_weights
from pipeline.sources import ROOT, digest, master, verify

SHARES = {
    "horse": 40,
    "knight_rider.figure": 33,
    "knight_rider.fabric": 6,
    "knight_rider.sleeveL": 3,
    "knight_rider.sleeveR": 3,
    "frameL": 2,
    "frameR": 2,
    "seat": 8,
    "knight_shield": 0,
    "knight_spear": 3,
}
LEVELS = (24, 36, 48)


def reduce_meshes(level):
    scene = bpy.context.scene
    bpy.ops.object.select_all(action="DESELECT")
    for name, share in SHARES.items():
        obj = scene.objects[name]
        for group in list(obj.vertex_groups):
            if group.name not in obj.parent.data.bones:
                obj.vertex_groups.remove(group)
        print("Collapse", name, level, flush=True)
        # Fixed grip geometry at every level, plus two intact 140-triangle straps.
        collapse(
            obj,
            3000
            if name == "knight_shield"
            else round((level * 1000 - 3280) * share / 100),
        )
        check_weights(obj)
        mesh = obj.data
        if ".sleeve" in name:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            for e in list(bm.edges):
                if not e.link_faces:
                    bm.edges.remove(e)
            for v in list(bm.verts):
                if not v.link_edges:
                    bm.verts.remove(v)
            bm.to_mesh(mesh)
            bm.free()
        mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), bool))
        mesh.set_sharp_from_angle(angle=1.22)
    bpy.context.view_layer.objects.active = scene.objects["ARM_Knight"]


def manifold(faces):
    # Meshoptimizer may fold a sliver onto itself. Cancel opposite pairs,
    # then discard only closed tetrahedra hanging from a single edge.
    _, ix, n = np.unique(
        np.sort(faces, axis=1), axis=0, return_index=True, return_counts=True
    )
    faces = faces[np.sort(ix[n == 1])]
    edges = np.sort(
        np.concatenate([faces[:, [i, (i + 1) % 3]] for i in range(3)]), axis=1
    )
    unique, counts = np.unique(edges, axis=0, return_counts=True)
    for a, b in unique[counts > 2]:
        mask = (faces == a).any(1) & (faces == b).any(1)
        rest = np.setdiff1d(faces[mask], [a, b])
        for v in rest:
            fan = faces[(faces == v).any(1)]
            if len(fan) != 3:
                continue
            verts = np.unique(fan)
            shell = np.isin(faces, verts).all(1)
            if len(verts) == 4 and shell.sum() == 4:
                faces = faces[~shell]
                break
    return faces


def prepass(obj, xyz):
    """Keep the original position and all skin influences of each survivor."""
    mesh = obj.data
    raw = (
        np.uint32(xyz.size).tobytes() + xyz.tobytes() + triangle_indices(mesh).tobytes()
    )
    result = subprocess.run(
        ["node", ROOT / "web-preview/scripts/knight-reduce.mjs"],
        check=False,
        input=raw,
        capture_output=True,
    )
    if result.returncode:
        raise ValueError(result.stderr)
    cleaned = manifold(np.frombuffer(result.stdout, np.uint32).reshape(-1, 3))
    ids, faces = np.unique(cleaned.ravel(), return_inverse=True)
    weights = defaultdict(list)
    for i, v in enumerate(ids):
        for g in mesh.vertices[int(v)].groups:
            weights[g.group, g.weight].append(i)
    groups = list(obj.vertex_groups.keys())
    mesh.clear_geometry()
    mesh.from_pydata(xyz[ids].tolist(), [], faces.reshape(-1, 3).tolist())
    if not obj.vertex_groups:
        for name in groups:
            obj.vertex_groups.new(name=name)
    for (group, w), indices in weights.items():
        obj.vertex_groups[group].add(indices, w, "REPLACE")
    mesh.update()


def levels(base, out, meta, *, compare=False):
    lock = json.loads((ROOT / "assets/characters/knight/runtime.json").read_text())
    if lock["status"] != "approved" or lock["level"] not in LEVELS:
        raise ValueError("Missing approved Knight budget")
    bpy.ops.wm.open_mainfile(filepath=str(base), load_ui=False, use_scripts=False)
    samples = {}
    names = {}
    for obj in list(bpy.context.scene.objects):
        if obj.type != "MESH":
            continue
        xyz = positions(obj)
        names[obj.name] = obj.data.name
        samples[obj.name] = xyz[:: max(1, len(xyz) // 60000)] * 1000
        if len(xyz) > 100000:
            print("Prepass", obj.name, flush=True)
            prepass(obj, xyz)
    meta["sourceMeshes"] = names
    path = out / "intermediate.blend"
    save_model(path)
    for level in reversed(LEVELS) if compare else [lock["level"]]:
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
        reduce_meshes(level)
        parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
        report = {}
        for obj in parts:
            row = report[obj.name] = inspect_mesh(obj)
            if any(
                row[k] for k in ("looseEdges", "looseVertices", "multiFaceEdges")
            ) or (row["boundary"] and ".sleeve" not in obj.name):
                raise ValueError(row)
            tree = BVHTree.FromPolygons(
                (positions(obj) * 1000).tolist(),
                triangle_indices(obj.data).tolist(),
                all_triangles=True,
            )
            # Each layer only compares against itself, in bind space.
            dist = np.array([tree.find_nearest(v)[3] for v in samples[obj.name]])
            row["errorMm"] = np.percentile(dist, [50, 95, 99, 100]).tolist()
            print(obj.name, row["triangles"], row["errorMm"], flush=True)
        bpy.data.orphans_purge(do_recursive=True)
        dest = out / str(level)
        dest.mkdir()
        model = dest / "raw.blend"
        save_model(model)
        total = sum(i["triangles"] for i in report.values())
        if len(report) != 12 or abs(total - level * 1000) > level * 20:
            raise ValueError(total)
        if (
            level == lock["level"]
            and {name: row["triangles"] for name, row in report.items()}
            != lock["triangles"]
        ):
            raise ValueError("Knight geometry differs from approved budget")
        (dest / "raw.json").write_text(
            json.dumps(
                dict(meta, meshes=report, triangles=total, rawSha256=digest(model)),
                indent=2,
            )
        )


def inputs(base):
    src = folder(base).parents[1] / "knight-motion" / base
    meta = json.loads((src / "master.json").read_text())
    verify(master("m3b/centered/knight.blend"), meta["sourceSha256"])
    if meta["horseSha256"] != SOURCE or meta["triangles"] != 4862759:
        raise ValueError("Expected r12 master")
    return verify(src / "master.blend", meta["blendSha256"]), meta


def project(src, dest, meta):
    from characters.knight.atlas import bake

    raw = json.loads((dest / "raw.json").read_text())
    if raw["blendSha256"] != meta["blendSha256"]:
        raise ValueError("Master changed after reduction")
    model = verify(dest / "raw.blend", raw["rawSha256"])
    path = dest / "uv.blend"
    if path.exists():
        raise FileExistsError(path)
    bpy.ops.wm.open_mainfile(filepath=str(model), load_ui=False, use_scripts=False)
    parts = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    report = bake(parts, src, dest, raw["sourceMeshes"])
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = bpy.data.objects["ARM_Knight"]
    save_model(path)
    (dest / "uv.json").write_text(
        json.dumps({"layers": report, "uvSha256": digest(path)}, indent=2)
    )


def finish(dest):
    mat = bpy.data.materials.new("Ivory")
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes.get("Principled BSDF")
    shader.inputs["Metallic"].default_value = 0
    for i, (name, slot) in enumerate(
        [("ivory", "Base Color"), ("roughness", "Roughness"), ("normal", "Normal")]
    ):
        image = bpy.data.images.load(str(dest / "textures" / (name + ".png")))
        if i:
            image.colorspace_settings.name = "Non-Color"
        image.pack()
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.location = (-960, 400 - 340 * i)
        tex.image = image
        output = tex.outputs["Color"]
        if i:
            node = tree.nodes.new(
                "ShaderNodeSeparateColor" if i == 1 else "ShaderNodeNormalMap"
            )
            node.location = (-560, 400 - 340 * i)
            tree.links.new(output, node.inputs["Color"])
            output = node.outputs["Green" if i == 1 else "Normal"]
        tree.links.new(output, shader.inputs[slot])
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.data.materials.clear()
            obj.data.materials.append(mat)
    red = mat.copy()
    red.name = "Crimson"
    red.use_fake_user = True
    tree = red.node_tree
    base = tree.nodes.get("Principled BSDF").inputs["Base Color"]
    blend = tree.nodes.new("ShaderNodeMixRGB")
    blend.location = (-560, 400)
    blend.blend_type = "MULTIPLY"
    blend.inputs[0].default_value = 1
    blend.inputs[2].default_value = (*CRIMSON, 1)
    tree.links.new(base.links[0].from_socket, blend.inputs[1])
    tree.links.new(blend.outputs[0], base)


CRIMSON = (0.41, 0.048, 0.074)


def package(dest):
    raw = json.loads((dest / "raw.json").read_text())
    uv = json.loads((dest / "uv.json").read_text())
    model = verify(dest / "uv.blend", uv["uvSha256"])
    glb = dest / "knight.glb"
    path = dest / "preview.blend"
    if glb.exists() or path.exists():
        raise FileExistsError(path)
    bpy.ops.wm.open_mainfile(filepath=str(model), load_ui=False, use_scripts=False)
    finish(dest)
    bpy.ops.object.select_all(action="DESELECT")
    rig = bpy.data.objects["ARM_Knight"]
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    save_model(path)
    bpy.ops.object.select_all(action="SELECT")
    export_skinned(
        filepath=str(glb),
        export_format="GLB",
        use_selection=True,
        export_def_bones=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_frame_range=False,
        export_armature_object_remove=True,
        export_tangents=True,
        export_optimize_animation_size=False,
    )
    variants(glb)
    report = dict(
        raw,
        masterSha256=raw["blendSha256"],
        blendSha256=digest(path),
        glbSha256=digest(glb),
        textures={p.name: digest(p) for p in (dest / "textures").glob("*.png")},
    )
    (dest / "preview.json").write_text(json.dumps(report, indent=2))


def variants(glb, *, with_props=False):
    """Share BIN, geometry, skin, animations and images between the factions."""
    import copy
    import struct

    data = glb.read_bytes()
    end = 20 + int.from_bytes(data[12:16], "little")
    doc = json.loads(data[20:end])
    materials = doc["materials"]
    if with_props:
        (ivory,) = (m for m in materials if m.get("name") == "Ivory")
    else:
        (ivory,) = materials
    indices = (materials.index(ivory), len(materials))
    red = copy.deepcopy(ivory)
    red["name"] = "Crimson"
    red["pbrMetallicRoughness"]["baseColorFactor"] = [*CRIMSON, 1]
    doc["materials"].append(red)
    key = "KHR_materials_variants"
    doc.setdefault("extensionsUsed", []).append(key)
    doc.setdefault("extensions", {})[key] = {
        "variants": [{"name": "Ivory"}, {"name": "Crimson"}]
    }
    for mesh in doc["meshes"]:
        for p in mesh["primitives"]:
            if with_props and p.get("material") != indices[0]:
                continue
            p.setdefault("extensions", {})[key] = {
                "mappings": [
                    {"material": m, "variants": [i]} for i, m in enumerate(indices)
                ]
            }
    header = json.dumps(doc, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    binary = data[end:]
    glb.write_bytes(
        data[:8]
        + struct.pack("<II", 20 + len(header) + len(binary), len(header))
        + b"JSON"
        + header
        + binary
    )


def views(dest):
    from check_knight_rig import capture
    from mathutils import Vector
    from review_camera import review_camera

    meta = json.loads((dest / "preview.json").read_text())
    path = verify(dest / "preview.blend", meta["blendSha256"])
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    objs = {o.name: o for o in scene.objects if o.type == "MESH"}
    folder = dest / "blender"
    folder.mkdir()
    cam = review_camera(scene, 448, (0.86, 0.72, 0.5))
    scene.display.render_aa = "5"
    capture(scene, objs, cam, folder, 0)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 6
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new("Studio")
    scene.world.color = (0.27, 0.31, 0.36)
    for loc, power in [((-0.11, -0.16, 0.2), 1.5), ((0.16, 0.08, 0.16), 1.15)]:
        light = bpy.data.lights.new("Softbox", "AREA")
        light.size = 0.14
        light.energy = power
        obj = bpy.data.objects.new("Light", light)
        scene.collection.objects.link(obj)
        obj.location = loc
        obj.rotation_euler = (
            (Vector((0, 0, 0.046)) - obj.location).to_track_quat("-Z", "Y").to_euler()
        )
    for name in ("Ivory", "Crimson"):
        for obj in objs.values():
            obj.data.materials[0] = bpy.data.materials[name]
        for clip, f, axis in [
            ("K01_Paw_Ground", 0, (0.65, -1, 0.2)),
            ("K02_Rear", 31, (-1, -0.6, 0.12)),
            ("K03_Fence_Jump", 21, (1, -0.45, 0.1)),
            ("K04_Kick", 60, (0.9, 0.5, 0.12)),
            ("K05_Rear", 53, (-0.9, -0.45, 0.1)),
        ]:
            rig.animation_data.action = bpy.data.actions[clip]
            scene.frame_set(f)
            centre = rig.pose.bones["KnightRoot"].head + Vector((0, 0, 0.045))
            cam.location = centre + Vector(axis).normalized() * 0.25
            cam.rotation_euler = (-Vector(axis)).to_track_quat("-Z", "Y").to_euler()
            cam.data.ortho_scale = 0.128
            scene.render.filepath = str(folder / f"{name}-{clip}-{f}.png")
            bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    base, take, mode = sys.argv[sys.argv.index("--") + 1 :]
    out = folder(take).parents[1] / "knight-runtime" / take
    if mode in ("levels", "compare"):
        src, meta = inputs(base)
        out.mkdir(parents=True, exist_ok=False)
        levels(src, out, meta, compare=mode == "compare")
    elif mode.startswith("uv") and int(mode[2:]) in LEVELS:
        src, meta = inputs(base)
        project(src, out / mode[2:], meta)
    elif mode.startswith("check") and int(mode[5:]) in LEVELS:
        from check_knight_motion import run

        for kind in ("preview", "glb"):
            run(out / mode[5:], kind, "check")
    elif mode.startswith("views") and int(mode[5:]) in LEVELS:
        views(out / mode[5:])
    elif int(mode) in LEVELS:
        package(out / mode)
    else:
        raise ValueError(mode)
