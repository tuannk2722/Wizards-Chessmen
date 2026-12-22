import bpy
from mathutils import Vector


def marker(collection, name, parent, location):
    obj = bpy.data.objects.new(name, None)
    collection.objects.link(obj)
    obj.parent = parent
    obj.location = location
    obj.empty_display_size = 0.0006
    obj.empty_display_type = "SPHERE"
    return obj


def attach_prop(collection, mesh, root, spec):
    prop = marker(collection, spec["root"], root, (0, 0, 0))
    mesh.parent = prop
    for name, offset in spec["socketsMm"].items():
        point = Vector(offset) * 0.001
        found, nearest, _, _ = mesh.closest_point_on_mesh(point)
        if not found or (point - nearest).length > 0.00001:
            raise ValueError(f"Socket off surface: {name}")
        marker(collection, name, prop, point)
    return prop
