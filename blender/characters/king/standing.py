"""Author the King in his own M3B rest frame. All transforms at identity."""

import bpy
import numpy as np
from pipeline.interaction.attachments import marker
from pipeline.sources import master

from . import forms, garments
from .relief import relax_carving


def make(name, geometry, collection, root, mat):
    points, faces = geometry
    xyz = np.asarray(points, np.float32) * 0.001
    if not np.isfinite(xyz).all():
        raise ValueError(f"Missed the source relief: {name} {np.isnan(xyz).sum()}")
    mesh = bpy.data.meshes.new(name)
    if isinstance(faces, np.ndarray):
        count, width = faces.shape
        mesh.vertices.add(len(xyz))
        mesh.vertices.foreach_set("co", xyz.ravel())
        mesh.loops.add(count * width)
        mesh.loops.foreach_set("vertex_index", np.asarray(faces, np.int32).ravel())
        mesh.polygons.add(count)
        mesh.polygons.foreach_set(
            "loop_start", np.arange(count, dtype=np.int32) * width
        )
        mesh.update(calc_edges=True)
    else:
        mesh.from_pydata(xyz, [], faces)
    mesh.shade_smooth()
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    obj.parent = root
    collection.objects.link(obj)
    if name == "Cloak":
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new("Carved folds", "DECIMATE")
        modifier.ratio = 0.24
        modifier.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    # Re-test the fine relief on the cloak after relaxing its tight folds.
    for _ in range({"Cloak": 2, "Body": 1, "HairBeard": 1}.get(name, 0)):
        relax_carving(obj.data)
    if name == "Cloak":
        # Move both faces of the cleaned relief together, then check the rolled edge.
        draped = garments.drape(garments.positions(obj) * 1000)
        obj.data.vertices.foreach_set("co", (draped * 0.001).astype(np.float32).ravel())
        obj.data.update()
        relax_carving(obj.data)
    print(name, len(obj.data.vertices), len(obj.data.polygons), flush=True)


def build(spec):
    path = master(spec["source"])
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "King"
    scene.unit_settings.length_unit = "MILLIMETERS"
    with bpy.data.libraries.load(str(path)) as (_, data):
        data.objects = [
            "king_body.figure",
            "king_body.fabric",
            "king_body.sleeveL",
            "king_body.sleeveR",
            "king_cloak",
        ]
    figure, robe, left, right, cloak = data.objects
    for obj in data.objects:
        scene.collection.objects.link(obj)
    bpy.context.view_layer.update()
    root = marker(scene.collection, spec["root"], None, (0, 0, 0))
    mat = bpy.data.materials.new("Ivory")
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    mat.diffuse_color = (0.91, 0.68, 0.35, 1)
    shader.inputs["Base Color"].default_value = mat.diffuse_color
    shader.inputs["Roughness"].default_value = 0.59
    geometry = {
        "Body": (forms.anatomy, figure),
        "Crown": (forms.crown, figure),
        "HairBeard": (forms.hair, figure),
        "Tunic": (garments.tunic, figure),
        "Belt": (garments.belt,),
        "Sleeve_L": (garments.sleeve, left, 1),
        "Sleeve_R": (garments.sleeve, right, -1),
        "Robe": (garments.robe, robe),
        "Cloak": (garments.cloak, cloak),
    }
    for label, names in spec["collections"].items():
        collection = bpy.data.collections.new(label)
        scene.collection.children.link(collection)
        for name in names:
            function, *args = geometry[name]
            make(name, function(*args), collection, root, mat)
    for obj in data.objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.orphans_purge(do_recursive=True)
    bpy.context.view_layer.update()
