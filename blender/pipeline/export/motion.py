"""Bake the selected action on the deformation hierarchy of an export copy."""

import bpy
from pipeline.rigging.skin import check_binding


class glTF2ExportUserExtension:
    """Keep the Blender parent until glTF has resolved each modifier by identity."""

    is_critical = True

    def vtree_before_filter_hook(self, tree, settings):
        # Only the export tree needs scene-level skin nodes (glTF ignores
        # parent transforms for skins). Preserve the original export order.
        for key, node in tree.nodes.items():
            if node.blender_type != node.OBJECT or node.armature is None:
                continue
            rig = tree.nodes[node.armature]
            check_binding(node.blender_object, rig.blender_object)
            rig.children.remove(key)
            node.parent_uuid = None
            tree.roots.append(key)
        tree.roots.sort(key=lambda key: tree.nodes[key].blender_object.name.casefold())

        # The animation sampler enumerates the node dictionary, not roots.
        # Traverse the new hierarchy in the same order for morph channels.
        ordered = {}

        def visit(key):
            node = ordered[key] = tree.nodes[key]
            for child in node.children:
                visit(child)

        for key in tree.roots:
            visit(key)
        if ordered.keys() != tree.nodes.keys():
            raise ValueError("Incomplete glTF export tree")
        tree.nodes = ordered


def export_skinned(**options):
    # Register for just this operator. Never save or install an add-on.
    addons = bpy.context.preferences.addons
    entry = addons.new()
    entry.module = __name__
    try:
        if bpy.ops.export_scene.gltf(**options) != {"FINISHED"}:
            raise RuntimeError("Cancelled glTF export")
    finally:
        addons.remove(entry)


def bake_selected(path, *, tangents, optimize):
    export_skinned(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_tangents=tangents,
        export_skins=True,
        export_def_bones=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_force_sampling=True,
        export_frame_range=True,
        export_morph=True,
        export_morph_animation=True,
        export_armature_object_remove=True,
        export_optimize_animation_size=optimize,
    )
