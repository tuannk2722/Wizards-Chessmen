"""Editable alignment references. Do not put rigid prop geometry in the skin."""

import json

import bpy
from mathutils import Matrix, Vector
from pipeline.interaction.attachments import marker
from pipeline.sources import ASSETS


def anchors(scene, rig):
    group = bpy.data.collections.new("COL_Attachments")
    scene.collection.children.link(group)
    # Palm centres between the metacarpals and the opposing thumb.
    for side, sign in (("L", 1), ("R", -1)):
        attach(group, rig, "Palm_" + side, "Hand_" + side, (sign * 27.3, -1.85, 54.1))
    attach(group, rig, "Seat", "Pelvis", (0, 3, 54))
    attach(group, rig, "Belt_L", "Pelvis", (9, 0, 68.4))


def attach(group, rig, name, bone, point):
    node = marker(group, "Socket_" + name, rig, (0, 0, 0))
    node.parent_type = "BONE"
    node.parent_bone = bone
    rest = rig.data.bones[bone]
    parent = rest.matrix_local @ Matrix.Translation((0, rest.length, 0))
    node.matrix_basis = parent.inverted() @ Matrix.Translation(Vector(point) * 0.001)


def alignments(scene):
    # World matrix of a free prop root when its local socket is aligned.
    result = {}
    for key, links in {
        "sword": {"Grip_Handle": "Palm_R"},
        "scabbard": {"Grip_Scabbard": "Palm_L", "Rim": "Belt_L"},
        "king_throne": {"Seat": "Seat", "Grip_L": "Palm_L", "Grip_R": "Palm_R"},
    }.items():
        spec = json.loads(
            (ASSETS / "props" / key / "prop.json").read_text(encoding="utf8")
        )
        for prop, anchor in links.items():
            socket = scene.objects["Socket_" + anchor]
            local = Vector(spec["socketsMm"][prop]) * 0.001
            root = socket.matrix_world @ Matrix.Translation(-local)
            if (root @ local - socket.matrix_world.translation).length > 1e-6:
                raise ValueError(prop)
            result[key + "/" + prop] = {
                "anchor": socket.name,
                "parent": socket.parent_bone,
                "root": [list(row) for row in root],
            }
    return result
