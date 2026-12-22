import hashlib

import bpy


def normalize_material(obj, directory):
    if len(obj.data.materials) != 1 or len(obj.data.uv_layers) != 1:
        raise ValueError(obj.name)
    mat = obj.active_material
    mat.name = "MAT_Ivory_" + obj.name
    nodes = mat.node_tree.nodes
    (texture,) = [node for node in nodes if node.type == "TEX_IMAGE"]
    image = texture.image
    if (
        not image.packed_file
        or max(image.size) > 2048
        or image.colorspace_settings.name != "Non-Color"
    ):
        raise ValueError(f"Check normal map for {obj.name}")
    data = image.packed_file.data
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / f"T_{obj.name}_N.png"
    if path.exists() and path.read_bytes() != data:
        raise ValueError(f"Unexpected texture change: {path}")
    path.write_bytes(data)
    # Reload the verified local bytes. Remove the path embedded by the historic bake.
    local = bpy.data.images.load(str(path), check_existing=False)
    local.name = path.stem
    local.colorspace_settings.name = "Non-Color"
    local.pack()
    texture.image = local
    bpy.data.images.remove(image)
    return hashlib.sha256(data).hexdigest()
