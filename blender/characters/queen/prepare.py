"""Keep anatomical landmarks separate from the visible mesh and future skeleton."""

import bpy
from mathutils import Vector
from pipeline.interaction.attachments import marker
from pipeline.sources import master


def anatomy(spec):
    with bpy.data.libraries.load(str(master(spec["anatomy"]))) as (source, target):
        target.objects = [
            n
            for n in source.objects
            if n.startswith(("R4.", "R2.", "R3.")) or n.endswith(("_shoulder", "_hip"))
        ]
    guides = {}
    for obj in target.objects:
        if obj.type != "EMPTY" or obj.parent or not obj.location.length:
            raise ValueError(obj.name)
        guides[obj.name] = tuple(obj.location)
    if len(guides) != 54:
        raise ValueError("Check anatomical landmark count")
    return guides


def prepare(root, guides, config):
    body = bpy.context.scene.objects[config["figure"]["name"]]
    collection = bpy.data.collections.new("COL_Anatomy")
    bpy.context.scene.collection.children.link(collection)
    collection.hide_render = True
    for name, xyz in guides.items():
        point = Vector(xyz)
        if name.startswith("R4."):
            found, nearest, _, _ = body.closest_point_on_mesh(point)
            if not found or (point - nearest).length > 0.005:
                raise ValueError(f"Check limb landmark {name}")
        marker(collection, name, root, xyz)
    collection.hide_viewport = True


def verify_saved(scene, guides):
    objects = scene.collection.children["COL_Anatomy"].objects
    if set(objects.keys()) != guides.keys():
        raise ValueError("Lost anatomical guides")
