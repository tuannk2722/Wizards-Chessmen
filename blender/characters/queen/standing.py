"""Carved Queen. Dimensions in mm, front at -Y."""

from pathlib import Path

import bpy
import numpy as np
from pipeline.sources import digest

from .front_anatomy import anatomy, digit_paths
from .front_garments import armholes, crown, drape, gown, sleeve, veil
from .front_review import join_limits, preview_settings, review, verify_body
from .front_skin import CLOTH, PARTS, bind_arms, full_weights
from .front_surface import bell, ease, profile, rings

__all__ = [
    "CLOTH",
    "PARTS",
    "armholes",
    "bell",
    "bind_arms",
    "build",
    "digit_paths",
    "drape",
    "ease",
    "full_weights",
    "gown",
    "join_limits",
    "make",
    "preview_settings",
    "profile",
    "review",
    "rings",
    "sleeve",
    "verify_body",
]


def source_hashes():
    path = Path(__file__)
    return {p.name: digest(p) for p in [path, *sorted(path.parent.glob("front_*.py"))]}


def make(name, geometry, material, parent, collection):
    import bmesh

    points, faces, *parameters = geometry
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata((points * 0.001).tolist(), [], faces)
    mesh.validate()
    if parameters:
        for label, data in zip(("Digit", "Arc"), parameters[0].T):
            mesh.attributes.new(label, "FLOAT", "POINT").data.foreach_set(
                "value", data.copy()
            )
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.delete(
        bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS"
    )
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-8)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if not all(e.is_manifold for e in bm.edges):
        raise ValueError(f"Open surface on {name}")
    if name == "Body":
        # Bridges must attach both hands and the two legs to the same trunk.
        pending = [next(iter(bm.verts))]
        seen = set(pending)
        while pending:
            v = pending.pop()
            for edge in v.link_edges:
                neighbor = edge.other_vert(v)
                if neighbor not in seen:
                    seen.add(neighbor)
                    pending.append(neighbor)
        if len(seen) != len(bm.verts):
            raise ValueError("Detached body geometry")
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mesh.polygons.foreach_set("use_smooth", np.ones(len(mesh.polygons), dtype=bool))
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.parent = parent
    mesh.materials.append(material)
    return obj


def build(source="retopo04/rest.blend"):
    from pipeline.sources import master

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.length_unit = "MILLIMETERS"
    with bpy.data.libraries.load(str(master(source))) as (_, data):
        data.objects = ["figure"]
    (base,) = data.objects
    parent = bpy.data.objects.new("QueenRoot", None)
    scene.collection.objects.link(parent)
    parent.empty_display_size = 0.002
    mat = bpy.data.materials.new("Ivory")
    mat.use_nodes = True
    mat.diffuse_color = (0.91, 0.68, 0.35, 1.0)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.59
    for layer, parts in [
        (
            "Body",
            {
                "Body": anatomy(base.data),
                "Crown": crown(),
            },
        ),
        (
            "Clothing",
            {
                "Skirt": gown(),
                "Drape": drape(False),
                "Fold": drape(True),
                "Veil": veil(),
                "Sleeve_L": sleeve(1),
                "Sleeve_R": sleeve(-1),
            },
        ),
    ]:
        col = bpy.data.collections.new("COL_" + layer)
        scene.collection.children.link(col)
        for name, geo in parts.items():
            make(name, geo, mat, parent, col)
    bpy.data.objects.remove(base)
    bpy.data.orphans_purge(do_recursive=True)
    parent.name = "QueenRoot"
    bpy.context.view_layer.update()
    return scene
