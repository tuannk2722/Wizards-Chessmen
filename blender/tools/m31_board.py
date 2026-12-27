"""Bàn đá M3.1. Xem cách dựng trong docs/validation/m31.md."""

import hashlib
import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
source = Path.home() / "Downloads/scenery/chess board.glb"
mode, take = sys.argv[sys.argv.index("--") + 1 :]
if not take.isidentifier() or mode not in (
    "before",
    "frame",
    "build",
    "after",
    "check",
):
    raise ValueError(
        "Cần tên lượt hợp lệ và bước before, frame, build, after hoặc check"
    )
folder = root / "artifacts/m31" / take
if mode != "check":
    source_lock = json.loads((root / "assets/m31.json").read_text(encoding="utf-8"))
    lock = json.loads((root / "assets/m31-70.json").read_text(encoding="utf-8"))
    if take.lower() in (
        source_lock["take"],
        source_lock["board"],
        source_lock["pieces"],
        lock["take"],
        lock["measurements"],
    ):
        raise ValueError("M3.1 đã khóa. Dùng tên lượt mới.")
    output = {"frame": "frame.blend", "build": "board.glb"}.get(mode, f"{mode}-*.png")
    if any(folder.glob(output)):
        raise FileExistsError(folder / output)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def review(tag):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 4
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 2
    scene.world = bpy.data.worlds.new("Ambient")
    scene.world.color = (0.48, 0.50, 0.52)
    scene.render.film_transparent = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = scene.render.resolution_y = 768
    scene.view_settings.view_transform = "Standard"
    for pos, power in [((-0.4, -0.4, 0.75), 8), ((0.35, 0.1, 0.55), 2)]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        lamp = bpy.context.object
        lamp.data.energy = power
        lamp.data.size = 0.45
        lamp.rotation_euler = (-lamp.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    camera = bpy.context.object
    scene.camera = camera
    camera.data.type = "ORTHO"
    views = [
        ("top", 0, 90, 0.71, (0, 0, 0)),
        ("diagonal", 30, 35, 0.94, (0, 0, -0.04)),
        ("corner", -20, 30, 0.18, (-0.233, -0.233, -0.018)),
    ]
    views.extend(
        (name, angle, 14, 0.71, (0, 0, -0.04))
        for name, angle in [("front", 0), ("left", -90), ("right", 90), ("back", 180)]
    )
    for name, angle, elev, scale, target in views:
        az = math.radians(angle)
        el = math.radians(elev)
        axis = Vector(
            (math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))
        )
        camera.location = Vector(target) + axis
        camera.rotation_euler = (-axis).to_track_quat("-Z", "Y").to_euler()
        camera.data.ortho_scale = scale
        scene.render.filepath = str(folder / f"{tag}-{name}.png")
        bpy.ops.render.render(write_still=True)


def foundation():
    if (
        hashlib.sha256(source.read_bytes()).hexdigest()
        != "5ad8d37342cdf5f2f5664e2f20c6fe52d16b3d60018e550a905daf337052fe6b"
    ):
        raise ValueError("Sai mẫu bàn")
    bpy.ops.import_scene.gltf(filepath=str(source))
    obj = bpy.context.selected_objects[0]
    obj.scale = (0.69,) * 3
    obj.location.z = -0.132 * 0.69
    if mode == "before":
        review("before")
        return
    obj.name = "Ruins"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if obj.data.has_custom_normals:
        bpy.ops.mesh.customdata_custom_splitnormals_clear()
    dec = obj.modifiers.new("Frame", "DECIMATE")
    dec.ratio = 0.073
    bpy.ops.object.modifier_apply(modifier=dec.name)
    print("Decimate", len(obj.data.polygons), flush=True)
    material = obj.active_material
    material.name = "MAT_Ruins"
    for node in material.node_tree.nodes:
        if node.type == "BSDF_PRINCIPLED":
            node.inputs["Specular Tint"].default_value = (1, 1, 1, 1)
            node.inputs["Specular IOR Level"].default_value = 0.25
        if node.type == "TEX_IMAGE" and node.image and node.image.size[0] > 2048:
            node.image.scale(2048, 2048)
            node.image.pack()
    bpy.ops.wm.save_as_mainfile(filepath=str(folder / "frame.blend"))


def lower_frame(frame):
    mesh = frame.data
    points = np.empty((len(mesh.vertices), 3), np.float32)
    mesh.vertices.foreach_get("co", points.ravel())
    xy = points[:, :2]
    raw = xy / 0.69
    # Chỉnh chênh lệch chiều rộng / sâu của khung gốc. Nới bốn góc trụ.
    radial = np.abs(raw) / np.array([0.349, 0.362])
    corner = np.clip((np.min(radial, axis=1) - 0.53) / 0.31, 0, 1)[:, None]
    widened = np.interp(
        radial, [0, 0.75, 0.875, 1, 1.17, 1.3], [0, 0.197, 0.242, 0.261, 0.287, 0.316]
    )
    xy[:] = np.sign(raw) * (radial * 0.243 * (1 - corner) + widened * corner)
    height = points[:, 2]
    height[:] = np.interp(
        height,
        [-0.1, -0.024, 0, 0.010, 0.025, 0.043, 0.065],
        [-0.097, -0.021, -0.0015, 0.003, 0.006, 0.008, 0.018],
    )
    # Hạ phần nền cũ bên dưới lớp đá mới. Giữ hành lang thông thoáng
    # quanh biên ±240 mm ngay cả với tam giác bắc chéo qua góc.
    radius = np.max(np.abs(xy), axis=1)
    height[:] = np.minimum(height, np.interp(radius, [0.243, 0.251], [-0.001, 0.019]))
    faces = np.empty((len(mesh.polygons), 3), np.int32)
    mesh.loops.foreach_get("vertex_index", faces.ravel())
    fxy = xy[faces]
    possible = (fxy.max(axis=1) > -0.240001).all(axis=1) & (
        fxy.min(axis=1) < 0.240001
    ).all(axis=1)
    inside = faces[possible]
    height[inside] = np.minimum(height[inside], -0.0007)
    mesh.vertices.foreach_set("co", points.ravel())
    mesh.update()
    print("Frame extents", points.min(axis=0), points.max(axis=0), flush=True)


def mesh_object(name, verts, faces, material):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.materials.append(material)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return mesh


def slate():
    material = bpy.data.materials.new("MAT_Slate")
    tree = material.node_tree
    shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
    for index, (filename, socket) in enumerate(
        [("slate", "Base Color"), ("normal", "Normal"), ("rough", "Roughness")]
    ):
        tex = tree.nodes.new("ShaderNodeTexImage")
        tex.location = (-700, 350 - index * 320)
        tex.image = bpy.data.images.load(str(folder / f"{filename}.png"))
        if filename != "slate":
            tex.image.colorspace_settings.name = "Non-Color"
        output = tex.outputs["Color"]
        if filename == "normal":
            normal = tree.nodes.new("ShaderNodeNormalMap")
            normal.location = (-380, 30)
            tree.links.new(output, normal.inputs["Color"])
            output = normal.outputs["Normal"]
        tree.links.new(output, shader.inputs[socket])
    coords = [(i - 4) * 0.060 for i in range(9)]
    verts = [(x, y, 0.0) for y in coords for x in coords]
    faces = [(i, i + 1, i + 10, i + 9) for i in range(72) if i % 9 < 8]
    mesh = mesh_object("Board64", verts, faces, material)
    uv = mesh.uv_layers.new()
    for loop in mesh.loops:
        i = loop.vertex_index
        uv.data[loop.index].uv = (i % 9 / 8, i // 9 / 8)
    # Nẹp đồng cũ mỏng bên ngoài biên bàn.
    trim = bpy.data.materials.new("MAT_Edge")
    brass = next(n for n in trim.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    brass.inputs["Base Color"].default_value = (0.22, 0.14, 0.058, 1.0)
    brass.inputs["Metallic"].default_value = 0.69
    brass.inputs["Roughness"].default_value = 0.55
    profile = [
        (0.240, -0.004),
        (0.240, -0.0003),
        (0.2405, 0.0001),
        (0.2414, 0.0001),
        (0.2417, -0.0002),
        (0.2423, -0.0002),
        (0.2428, 0.0001),
        (0.244, 0.0001),
        (0.2445, -0.0006),
        (0.2445, -0.004),
    ]
    verts = [
        (x * r, y * r, h)
        for r, h in profile
        for x, y in [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    ]
    faces = [
        (i + q, i + 4 + q, i + 4 + (q + 1) % 4, i + (q + 1) % 4)
        for i in range(0, len(verts) - 4, 4)
        for q in range(4)
    ]
    mesh_object("Border", verts, faces, trim)


def repair_tangents(path):
    # Ở các góc UV suy biến, Blender có thể ghi tiếp tuyến bằng 0.
    # Chọn trục ít song song với pháp tuyến nhất để lập cơ sở trực chuẩn.
    raw = bytearray(path.read_bytes())
    size = struct.unpack_from("<I", raw, 12)[0]
    doc = json.loads(raw[20 : 20 + size])
    frame = next(n for n in doc["nodes"] if n["name"] == "Ruins")
    attrs = doc["meshes"][frame["mesh"]]["primitives"][0]["attributes"]

    def vectors(key, width):
        a = doc["accessors"][attrs[key]]
        view = doc["bufferViews"][a["bufferView"]]
        assert a["componentType"] == 5126 and "byteStride" not in view
        offset = 28 + size + view.get("byteOffset", 0) + a.get("byteOffset", 0)
        return np.frombuffer(raw, "<f4", a["count"] * width, offset).reshape(-1, width)

    t = vectors("TANGENT", 4)[:, :3]
    missing = (t == 0).all(axis=1)
    if missing.any():
        n = vectors("NORMAL", 3)[missing]
        axis = np.eye(3)[np.abs(n).argmin(axis=1)]
        new = np.cross(n, axis)
        t[missing] = new / np.linalg.norm(new, axis=1)[:, None]
        print("Tangents", missing.sum())
        path.write_bytes(raw)


def check():
    """Đo lại chính GLB đã nhập, tính theo milimét và trục Z của Blender."""
    meshes = {obj.name: obj for obj in scene.objects if obj.type == "MESH"}
    assert set(meshes) == {"Board64", "Border", "Ruins"}
    for obj in meshes.values():
        assert obj.matrix_world.is_identity
        mesh = obj.data
        xyz = np.empty((len(mesh.vertices), 3), np.float32)
        mesh.vertices.foreach_get("co", xyz.ravel())
        xyz *= 1000
        assert np.isfinite(xyz).all()
        faces = np.empty((len(mesh.polygons), 3), np.int32)
        mesh.loops.foreach_get("vertex_index", faces.ravel())
        tri = xyz[faces]
        print(obj.name, len(faces), xyz.min(axis=0), xyz.max(axis=0))
        if obj.name == "Board64":
            assert (xyz[:, 2] == 0).all() and len(faces) == 128
            grid = np.arange(-240, 241, 60)
            for axis in range(2):
                np.testing.assert_allclose(np.unique(xyz[:, axis]), grid, atol=0.0001)
            np.testing.assert_allclose(np.ptp(tri[:, :, :2], axis=1), 60, atol=0.0001)
            cells = np.floor((tri[:, :, :2].mean(axis=1) + 240) / 60)
            counts = np.unique(cells, axis=0, return_counts=True)[1]
            assert len(counts) == 64 and (counts == 2).all()
            uv = np.empty((len(mesh.loops), 2), np.float32)
            mesh.uv_layers.active.data.foreach_get("uv", uv.ravel())
            np.testing.assert_allclose(
                uv, tri[:, :, :2].reshape(-1, 2) / 480 + 0.5, atol=0.0001
            )
            nodes = obj.active_material.node_tree.nodes
            shader = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
            image = shader.inputs["Base Color"].links[0].from_node.image
            rgb = np.empty((2048, 2048, 4), np.float32)
            image.pixels.foreach_get(rgb.ravel())
            # Hàng đầu tiên trong ảnh Blender tương ứng a1…h1.
            colors = rgb[:, :, :3].reshape(8, 256, 8, 256, 3).mean(axis=(1, 3))
            dark = np.indices((8, 8)).sum(axis=0) % 2 == 0
            assert colors[dark].max() < colors[~dark].min()
            print("a1, h1 linear RGB", colors[0, 0], colors[0, 7])
        else:
            intersects = (tri[:, :, :2].max(axis=1) > -239.9999).all(axis=1) & (
                tri[:, :, :2].min(axis=1) < 239.9999
            ).all(axis=1)
            assert (tri[intersects, :, 2] < 0).all()
    print(hashlib.sha256((folder / "board.glb").read_bytes()).hexdigest())


if mode in ("before", "frame"):
    foundation()
elif mode == "build":
    bpy.ops.wm.open_mainfile(filepath=str(folder / "frame.blend"))
    scene = bpy.context.scene
    lower_frame(bpy.data.objects["Ruins"])
    slate()
    bpy.ops.export_scene.gltf(
        filepath=str(folder / "board.glb"),
        export_format="GLB",
        export_tangents=True,
        export_image_format="JPEG",
        export_image_quality=88,
    )
    repair_tangents(folder / "board.glb")
else:
    bpy.ops.import_scene.gltf(filepath=str(folder / "board.glb"))
    check()
    if mode == "after":
        review("after")
