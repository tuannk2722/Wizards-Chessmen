"""Disposable tangent-space trial, separate rays per garment."""

import bpy


def bake(scene, source, out, parts, character):
    targets = [scene.objects[n] for n in parts]

    def activate(obj):
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)

    bpy.ops.object.select_all(action="DESELECT")
    for obj in targets:
        activate(obj)
        obj.modifiers[0].show_render = False
        obj.modifiers[0].show_viewport = False
        obj.data.uv_layers.new(name="Trial")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.002, margin_method="ADD")
    bpy.ops.object.mode_set(mode="OBJECT")
    image = bpy.data.images.new(
        character + "Trial", width=1024, height=1024, alpha=False
    )
    image.colorspace_settings.name = "Non-Color"
    image.generated_color = (0.5, 0.5, 1, 1)
    mat = bpy.data.materials.new(character + "Ivory")
    mat.use_nodes = True
    tree = mat.node_tree
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tree.nodes.active = tex
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    with bpy.data.libraries.load(str(source)) as (_, data):
        data.objects = list(parts)
    for obj, high in zip(targets, data.objects, strict=True):
        scene.collection.objects.link(high)
        high.parent = None
        obj.data.materials.clear()
        obj.data.materials.append(mat)
        bpy.ops.object.select_all(action="DESELECT")
        activate(high)
        activate(obj)
        bpy.ops.object.bake(
            type="NORMAL",
            use_selected_to_active=True,
            cage_extrusion=0.00045,
            max_ray_distance=0.001,
            margin=2,
            normal_space="TANGENT",
            use_clear=False,
        )
        bpy.data.objects.remove(high, do_unlink=True)
        obj.modifiers[0].show_render = True
        obj.modifiers[0].show_viewport = True
    normal = tree.nodes.new("ShaderNodeNormalMap")
    tree.links.new(tex.outputs["Color"], normal.inputs["Color"])
    tree.links.new(
        normal.outputs["Normal"], tree.nodes.get("Principled BSDF").inputs["Normal"]
    )
    image.filepath_raw = str(out / "normal.png")
    image.file_format = "PNG"
    image.save()
    image.pack()
