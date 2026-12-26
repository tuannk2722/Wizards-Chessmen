"""Mounted Knight for static silhouette and contact review only."""

import json

import bmesh
import bpy
import numpy as np
from characters.knight.armor import FABRIC, replace
from characters.knight.greaves import sculpt
from characters.knight.lance import set_guard
from characters.knight.proportions import RIDER, RISE, SIZE, fit
from characters.knight.rig import bind as attach
from characters.knight.rig import skeleton
from characters.knight.stirrups import fit_stirrups
from mathutils import Matrix
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import (
    bounds,
    inspect_mesh,
    positions,
    triangle_indices,
)
from pipeline.geometry.reduction import collapse
from pipeline.sources import INDEX, master

# Keep the thin fittings intact. These counts are for close inspection only.
PREVIEW = {
    RIDER: 150000,
    "knight_rider.sleeveL": 12000,
    "knight_rider.sleeveR": 12000,
    "horse": 130000,
    "seat": 140000,
    "knight_shield": 65000,
    "knight_spear": 22000,
}


def inspect(spec, *, preview=False, original=False, rig=None):
    scene = bpy.context.scene
    parts = json.loads((INDEX / "parts.json").read_text())["knight"]
    expected = {n for names in parts.values() for n in names}
    root = rig or scene.objects[spec["root"]]
    if (
        scene.unit_settings.scale_length != 1
        or root.type != ("ARMATURE" if rig else "EMPTY")
        or root.matrix_world != Matrix.Identity(4)
        or set(scene.objects.keys()) != expected | {root.name}
        or {n for group in spec["collections"].values() for n in group} != expected
    ):
        raise ValueError("Unexpected Knight inventory or root")
    meshes = {}
    for name in sorted(expected):
        obj = scene.objects[name]
        if (
            obj.type != "MESH"
            or obj.parent != root
            or (
                [m.object for m in obj.modifiers] != [rig]
                if rig
                else bool(obj.modifiers)
            )
            or obj.data.shape_keys
        ):
            raise ValueError(name)
        info = meshes[name] = inspect_mesh(obj)
        if (
            any(info[k] for k in ("looseEdges", "looseVertices", "multiFaceEdges"))
            or (
                info["boundary"]
                and (name not in parts["clothing"] or (name == FABRIC and not original))
            )
            or info["radiusMm"]
            >= (46 if name == "knight_spear" and not original else 30)
        ):
            raise ValueError(f"Check geometry: {name} {info}")
    # Register the mount on the board independently of the overhanging blade.
    footprint = {n: m for n, m in meshes.items() if n != "knight_spear"}
    lo, hi = bounds(meshes if original else footprint)
    if not original:
        tip = meshes["knight_spear"]
        if (
            tip["triangles"] != 45822
            or not np.allclose(tip["minMm"], [-18.913, -44.400, 34.583], atol=0.025)
            or not np.allclose(tip["maxMm"], [-9.798, 14.605, 72.216], atol=0.025)
        ):
            raise ValueError("Unexpected lance profile")
    ref = json.loads(master("m3b/lineup/manifest.json").read_text())["knight"]
    count = sum(m["triangles"] for m in meshes.values())
    tolerance = 0.05 if preview else 0.001
    if (
        (original and count != ref["triangles"])
        or not np.allclose(
            hi - lo, ref["xyz"] if original else SIZE, rtol=0, atol=tolerance
        )
        or abs(lo[2]) > 0.001
        or np.max(abs((hi + lo)[:2] / 2)) > tolerance
    ):
        raise ValueError(f"Check Knight dimensions and floor: {lo}, {hi}, {count}")
    lo, hi = bounds(meshes)
    return {
        "meshes": meshes,
        "sizeMm": (hi - lo).tolist(),
        "triangles": count,
        "floorMm": float(lo[2]),
        "centerMm": ((hi + lo)[:2] / 2).tolist(),
        "turnMarginMm": 30 - max(m["radiusMm"] for m in meshes.values()),
    }


def assemble(spec, *, preview=False, bind=False):
    prepare(spec)
    if preview:
        reduce_for_review()
    sculpt(bpy.context.scene.objects[RIDER])
    objects = bpy.context.scene.objects
    rest = fit(objects, bind=True)
    rig = skeleton()
    for obj in list(objects):
        if obj.type == "MESH" and (
            bind or obj.name in (RIDER, "knight_rider.sleeveR", "knight_spear")
        ):
            attach(obj, rig, rest)
    bpy.context.view_layer.update()
    set_guard(rig)
    if bind:
        return rig
    root = bpy.data.objects.new(spec["root"], None)
    bpy.context.scene.collection.objects.link(root)
    for obj in list(objects):
        if obj.type == "MESH":
            if obj.parent == rig:
                obj.modifiers.clear()
                obj.vertex_groups.clear()
            obj.parent = root
    data = rig.data
    bpy.data.objects.remove(rig, do_unlink=True)
    bpy.data.armatures.remove(data)
    bpy.context.view_layer.update()


def prepare(spec):
    scene = bpy.context.scene
    material = bpy.data.materials.new("Ivory Review")
    material.diffuse_color = (0.86, 0.72, 0.50, 1)
    material.roughness = 0.73
    scene.name = "Knight"
    scene.unit_settings.length_unit = "MILLIMETERS"
    bpy.ops.object.select_all(action="DESELECT")
    for group, names in spec["collections"].items():
        collection = bpy.data.collections.new(group)
        scene.collection.children.link(collection)
        for name in names:
            obj = scene.objects[name]
            # The centered source stores the lineup shift on each child.
            obj.data.transform(obj.matrix_world)
            obj.matrix_parent_inverse = Matrix.Identity(4)
            obj.matrix_basis = Matrix.Identity(4)
            obj.data.materials.clear()
            obj.data.materials.append(material)
            collection.objects.link(obj)
            scene.collection.objects.unlink(obj)
    bpy.data.orphans_purge(do_recursive=True)
    bpy.context.view_layer.update()
    fit_supports(scene.objects)
    replace(scene.objects[FABRIC])
    fit_stirrups(scene.objects)


def fit_supports(objects):
    # Keep the rider and the silhouette. Raise only the padded crown of the
    # saddle under the pelvis, fading to zero at the seams and underside.
    seat = objects["seat"]
    xyz = positions(seat) * 1000
    x, y, z = xyz.T
    radial = ((x + 2.24) / 9) ** 2 + ((y - 5) / 10) ** 2
    weight = np.clip((z - 39.5) / 1.1, 0, 1)
    z += 0.36 * np.maximum(1 - radial, 0) ** 2 * weight**2 * (3 - 2 * weight)
    seat.data.vertices.foreach_set("co", (xyz * 0.001).ravel())
    seat.data.update()
    # Seat the front lip against the withers. Feed the strap tops under the
    # saddle while retaining the bottom attachment on each stirrup.
    seat.data.transform(Matrix.Translation((0, -0.000025, -0.00005)))
    for side, sign in (("L", 1), ("R", -1)):
        strap = objects["strap" + side]
        for vertex in strap.data.vertices:
            t = np.clip((vertex.co.z * 1000 - 31) / 7.45, 0, 1)
            vertex.co.x -= sign * 0.00018 * t
            vertex.co.y += 0.00008 * t
        strap.data.update()
    objects["knight_spear"].data.transform(Matrix.Translation((0, -0.00009, 0)))
    shield = objects["knight_shield"]
    p = positions(shield)
    pivot = Matrix.Translation(p[p[:, 0].argmax()])
    shield.data.transform(pivot @ Matrix.Rotation(-0.005, 4, "Y") @ pivot.inverted())
    # Retain the winding of the original strap setup.
    for obj in objects:
        if obj.type != "MESH" or not obj.name.startswith("strap"):
            continue
        a, b, c = positions(obj).astype(float)[triangle_indices(obj.data).T]
        if (a * np.cross(b, c)).sum() < 0:
            obj.data.flip_normals()
    bpy.context.view_layer.update()


def reduce_for_review():
    # Retain all three carved shells. The inspection GLB has no textures.
    mesh = bpy.context.scene.objects[FABRIC].data
    mesh.uv_layers.remove(mesh.uv_layers.active)
    for name, budget in PREVIEW.items():
        obj = bpy.context.scene.objects[name]
        print("Preview", name, flush=True)
        collapse(obj, budget, bound=False)
        if name.startswith("knight_rider.") and name != RIDER:
            # Decimation at open hems may leave edges without faces.
            bm = bmesh.new()
            bm.from_mesh(obj.data)
            bmesh.ops.delete(
                bm, geom=[e for e in bm.edges if e.is_wire], context="EDGES"
            )
            bmesh.ops.delete(
                bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"
            )
            bm.to_mesh(obj.data)
            bm.free()
        obj.data.polygons.foreach_set(
            "use_smooth", np.ones(len(obj.data.polygons), dtype=bool)
        )
        obj.data.update()
    bpy.context.view_layer.update()


def contacts():
    """Sample the mounted interfaces in mm, retaining the closest points."""
    scene = bpy.context.scene
    pairs = [
        (RIDER, "seat", 38, 48),
        (RIDER, "knight_spear", 40, 48),
        (RIDER, "knight_shield", 46, 60),
        ("seat", "horse", 35, 46),
    ]
    for side in ("L", "R"):
        pairs.extend(
            [
                (RIDER, "frame" + side, 23, 26),
                ("strap" + side, "frame" + side, 28, 30),
                ("strap" + side, "seat", 36, 39),
            ]
        )
    results = {}
    for a, b, low, high in pairs:
        obj = scene.objects[b]
        points = positions(scene.objects[a]) * 1000
        points = points[(points[:, 2] >= low + RISE) & (points[:, 2] <= high + RISE)]
        nearest = None
        for point in points[:: max(1, len(points) // 24000)]:
            hit, location, _, _ = obj.closest_point_on_mesh(point * 0.001)
            if not hit:
                raise ValueError(b)
            gap = float(np.linalg.norm(point - np.asarray(location) * 1000))
            if nearest is None or gap < nearest["distanceMm"]:
                nearest = {"distanceMm": gap, "atMm": point.tolist()}
        if nearest is None:
            raise ValueError((a, b))
        results[a + "/" + b] = nearest
    return results


def contact_faces():
    """Check actual faces across the supporting interfaces, including strap ends."""
    objects = bpy.context.scene.objects
    deps = bpy.context.evaluated_depsgraph_get()
    pairs = {
        RIDER: ("seat", "frameL", "frameR", "knight_spear", "knight_shield"),
        "seat": ("horse", "strapL", "strapR"),
        "strapL": ("frameL",),
        "strapR": ("frameR",),
    }
    result = {}
    for a, others in pairs.items():
        obj = objects[a]
        tree = BVHTree.FromObject(obj, deps)
        for b in others:
            if obj.matrix_world != objects[b].matrix_world:
                raise ValueError("Expected meshes in the same coordinate space")
            hits = tree.overlap(BVHTree.FromObject(objects[b], deps))
            data = result[a + "/" + b] = {"pairs": len(hits)}
            if hits:
                xyz = np.array([obj.data.polygons[i].center for i, _ in hits]) * 1000
                data.update(minMm=xyz.min(0).tolist(), maxMm=xyz.max(0).tolist())
        del tree
    return result
