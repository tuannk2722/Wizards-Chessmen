"""Independent King props in local grip, mouth and floor coordinates."""

import json

import bpy
import numpy as np
from characters.king.relief import relax_carving, surface
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from pipeline.export.authoring import save_model
from pipeline.geometry.inspect_mesh import inspect_mesh, triangle_indices, values
from pipeline.interaction.attachments import attach_prop
from pipeline.sources import ASSETS, master

PROPS = ("sword", "scabbard", "king_throne")


def placement(spec):
    return Matrix.Translation(
        Vector(spec["centeredOriginMm"]) * 0.001
    ) @ Matrix.Rotation(spec["centeredRotationX"], 4, "X")


def _source(path, spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = spec["root"]
    scene.unit_settings.length_unit = "MILLIMETERS"
    with bpy.data.libraries.load(str(path)) as (_, data):
        data.objects = [spec["sourceObject"]]
    (obj,) = data.objects
    scene.collection.objects.link(obj)
    scene.collection.objects.link(obj.parent)
    bpy.context.view_layer.update()
    obj.data.transform(placement(spec).inverted() @ obj.matrix_world)
    bpy.data.objects.remove(obj.parent, do_unlink=True)
    obj.matrix_world = Matrix.Identity(4)
    obj.name = obj.data.name = spec["name"]
    mat = obj.active_material
    mat.name = "Ivory"
    mat.use_nodes = True
    mat.diffuse_color = (0.91, 0.68, 0.35, 1)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.59
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()
    return obj


def _scabbard(mesh):
    """Resample circular sections without collapsing the carved bands or sealing the mouth."""
    sizes = values(mesh.polygons, "loop_total")
    caps = sizes[sizes > 4]
    if len(caps) != 2 or caps[0] != caps[1] or caps[0] % 2:
        raise ValueError("Expected two equal cap rings")
    rings = values(mesh.vertices, "co", 3, np.float32).reshape(-1, caps[0], 3)
    z = rings[:, :, 2].mean(axis=1)
    tip = np.argmax(z)
    if (
        np.ptp(rings[:, :, 2], axis=1).max() > 1e-7
        or np.any(np.diff(z[: tip + 1]) <= 0)
        or np.any(np.diff(z[tip:]) >= 0)
    ):
        raise ValueError("Unexpected scabbard sections")
    # Keep every carved exterior section. The unadorned liner needs fewer
    # stations, but the tip and the entire open lip must coincide in angle.
    # Carvings are concentrated on the two broad faces. Keep every
    # sample there and every sixth station around the narrow edge.
    width = np.abs(rings[0, :, 0])
    keep = width < 0.68 * width.max()
    keep[::6] = True
    outer = rings[: tip + 1, keep]
    inner = rings[tip + 1 :, keep]
    inner = inner[np.unique(np.r_[0 : len(inner) : 16, len(inner) - 1])]
    rings = np.concatenate((outer, inner))
    n = rings.shape[1]
    ids = np.arange(len(rings) * n).reshape(-1, n)
    a, b = ids[:-1], ids[1:]
    bands = np.stack((a, np.roll(a, -1, axis=1), np.roll(b, -1, axis=1), b), axis=2)
    # One discontinuity separates the two tips. Join the walls only at the rim.
    bands = np.delete(bands, tip, axis=0)
    rim = np.stack((ids[0], ids[-1], np.roll(ids[-1], -1), np.roll(ids[0], -1)), axis=1)
    faces = np.vstack((bands.reshape(-1, 4), rim)).tolist()
    verts = rings.reshape(-1, 3).tolist()
    for ring in (ids[tip], ids[tip + 1, ::-1]):
        center = len(verts)
        verts.append(rings[ring[0] // n].mean(axis=0).tolist())
        faces.extend((center, int(i), int(j)) for i, j in zip(ring, np.roll(ring, -1)))
    mesh.clear_geometry()
    mesh.from_pydata(verts, [], faces)
    mesh.update()


def _remesh(obj, spec):
    throne = spec["sourceObject"] == "king_throne"
    if throne:
        # Coincident edge pairs split the original throne at UV seams.
        weld = obj.modifiers.new("Seams", "WELD")
        weld.merge_threshold = 1e-10
        bpy.ops.object.modifier_apply(modifier=weld.name)
    if spec["sourceObject"] == "king_scabbard":
        _scabbard(obj.data)
    else:
        sculpt = obj.modifiers.new("Sculpt", "DECIMATE")
        sculpt.ratio = spec["retainRatio"]
        sculpt.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=sculpt.name)
    if throne:
        relax_carving(obj.data)
    obj.data.shade_smooth()
    bpy.context.view_layer.update()


def _verify(spec):
    objs = bpy.context.scene.objects
    obj = objs[spec["name"]]
    root = objs[spec["root"]]
    info = inspect_mesh(obj)
    if (
        set(objs.keys()) != {root.name, obj.name, *spec["socketsMm"]}
        or any(o.parent != root for o in objs if o != root)
        or obj.matrix_world != Matrix.Identity(4)
        or any(
            info[k]
            for k in (
                "boundary",
                "multiFaceEdges",
                "looseEdges",
                "looseVertices",
                "ngons",
            )
        )
        or bool(info["uv"]) != (spec["sourceObject"] == "king_throne")
    ):
        raise ValueError(info)
    for name, offset in spec["socketsMm"].items():
        p = objs[name].matrix_world.translation
        found, q, _, _ = obj.closest_point_on_mesh(p)
        if (
            not found
            or (p - q).length > 1e-5
            or (p - Vector(offset) * 0.001).length > 1e-7
        ):
            raise ValueError(name)
    if spec["sourceObject"] == "king_scabbard":
        hit, point, _, _ = obj.ray_cast((0, 0, -0.001), (0, 0, 1))
        if not hit or point.z < 0.036:
            raise ValueError("Blocked scabbard")
    _, _, bad = surface(obj.data)
    if bad:
        raise ValueError(f"{obj.name}: {len(bad)} self-intersections")
    print(obj.name, info["triangles"], flush=True)


def _build(folder, path):
    spec = json.loads((folder / "prop.json").read_text(encoding="utf8"))
    obj = _source(path, spec)
    _remesh(obj, spec)
    attach_prop(bpy.context.scene.collection, obj, None, spec)
    bpy.context.view_layer.update()
    save_model(folder / "model.pending.blend")
    _verify(spec)
    if spec["sourceObject"] != "king_throne":
        mesh = bpy.context.scene.objects[spec["name"]].data
        matrix = np.array(placement(spec))
        pts = values(mesh.vertices, "co", 3, np.float32)
        world = (pts @ matrix[:3, :3].T + matrix[:3, 3]) * 1000
        return BVHTree.FromPolygons(
            world.tolist(), triangle_indices(mesh).tolist(), all_triangles=True
        )


def prepare_props():
    path = master("m3b/centered/king.blend")
    trees = {key: _build(ASSETS / "props" / key, path) for key in PROPS}
    if trees["sword"].overlap(trees["scabbard"]):
        raise ValueError("Blade crosses the scabbard at the M3B seated placement")
