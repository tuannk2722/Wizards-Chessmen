"""Bake the selected action on the deformation hierarchy of an export copy."""

import bpy
from pipeline.rigging.skin import check_binding


def detach_skin(obj, rig):
    # glTF skinning uses joint matrices, irrespective of the mesh node parent.
    check_binding(obj, rig)
    obj.parent = None


def bake_selected(path, *, tangents, optimize):
    bpy.ops.export_scene.gltf(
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
