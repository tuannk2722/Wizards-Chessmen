"""Create and verify the editable 4B rig without reading preview outputs."""

import hashlib
import json
import shutil
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.king.master import bind
from characters.king.rig_checks import verify
from characters.king.sockets import alignments, anchors
from pipeline.character import load_character
from pipeline.export.motion import export_skinned
from pipeline.geometry.inspect_mesh import values
from pipeline.rigging.skin import check_binding
from pipeline.sources import ASSETS, REPORTS, digest
from pipeline.validation.static import check_export, corners

KING = ASSETS / "characters/king"
OUT = REPORTS / "king-4b"
APPROVED = "974df7faee013c3b1524426d1d5b0fababf185a474c7dee7487b765f5f5fe306"


def check_geometry(scene):
    h = hashlib.sha256()
    parts = sorted((o for o in scene.objects if o.type == "MESH"), key=lambda o: o.name)
    for obj in parts:
        mesh = obj.data
        h.update(obj.name.encode())
        h.update(values(mesh.vertices, "co", 3, np.float32).tobytes())
        h.update(values(mesh.loops, "vertex_index").tobytes())
        h.update(values(mesh.polygons, "loop_start").tobytes())
    if h.hexdigest() != APPROVED:
        raise ValueError("King differs from approved 4A")
    return parts


def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    check_geometry(scene)
    return scene


def build():
    source = KING / "model.blend"
    pending = KING / "rig.pending.blend"
    scene = open_scene(source)
    rig = bind(scene, load_character(KING / "character.json", "king"))
    anchors(scene, rig)
    rig["source_sha256"] = digest(source)
    scene.frame_end = scene.frame_start = 1
    scene.name = "King_Master"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                overlay = area.spaces.active.overlay
                overlay.show_overlays = True
                overlay.show_bones = True
                overlay.show_extras = False
                overlay.show_relationship_lines = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.object.mode_set(mode="POSE")
    bpy.ops.wm.save_as_mainfile(filepath=str(pending), compress=True)
    scene = open_scene(pending)
    bpy.ops.object.mode_set(mode="OBJECT")
    OUT.mkdir(parents=True, exist_ok=True)
    parts = check_geometry(scene)
    report = verify(scene, parts)
    report["sockets"] = alignments(scene)
    report.update(
        geometry=APPROVED,
        source=digest(source),
        rig=digest(pending),
        blender=bpy.app.version_string,
    )
    # Export a copy with mesh nodes at scene level, as for Queen 3A.
    bpy.ops.object.select_all(action="DESELECT")
    original = {}
    for obj in parts:
        xyz, faces, uv = corners(obj)
        original[obj.name] = (xyz[faces], uv)
        check_binding(obj, scene.objects["ARM_King"])
        obj.select_set(True)
    for name in ("ARM_King", "KingRoot"):
        scene.objects[name].select_set(True)
    glb = OUT / "king.pending.glb"
    export_skinned(
        filepath=str(glb),
        use_selection=True,
        export_format="GLB",
        export_animations=False,
        export_def_bones=True,
        export_skins=True,
        export_yup=True,
    )

    report["maxCornerErrorMm"] = check_export(glb, original, skinned=True)
    report["sha256"] = digest(glb)
    target = KING / "rig.blend"
    if target.exists():
        shutil.copy2(target, target.with_suffix(".blend1"))
    pending.replace(target)
    glb.replace(OUT / "king.glb")
    (OUT / "rig.json").write_text(json.dumps(report, indent=2), encoding="utf8")
    print(report["ikMm"], report["supportMm"], report["neutralMm"])


if __name__ == "__main__":
    build()
