import bpy
from pipeline.geometry.inspect_mesh import bounds, inspect_mesh
from pipeline.sources import digest
from pipeline.validation.static import check_export, validate_meshes


def export_preview(directory, key, pose, root, parts, prop, *, contact_check=None):
    original = validate_meshes(parts, pose["triangles"], contact_check=contact_check)
    lo, hi = bounds({obj.name: inspect_mesh(obj) for obj in parts})
    bpy.ops.object.select_all(action="DESELECT")
    objects = [root, *parts]
    if prop:
        objects += [prop, *[child for child in prop.children if child.type == "EMPTY"]]
    for obj in objects:
        obj.select_set(True)
    file = directory / f"{key}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(file),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_tangents=True,
        export_animations=False,
    )
    result = {
        "id": key,
        "label": pose["label"],
        "model": file.name,
        "sha256": digest(file),
        "triangles": pose["triangles"],
        "sizeMm": (hi - lo).tolist(),
        "layers": {obj.name: part["label"] for obj, part in parts.items()},
        "nodes": {obj.name: obj.parent.name if obj.parent else None for obj in objects},
    }
    result["maxCornerErrorMm"] = check_export(file, original)
    return result
