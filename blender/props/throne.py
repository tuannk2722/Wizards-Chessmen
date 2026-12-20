"""Reprofile the front plinth on a fresh copy of the pinned throne, in mm."""

import hashlib

import bpy
import numpy as np
from pipeline.geometry.inspect_mesh import values
from pipeline.sources import ASSETS, digest

THRONE = ASSETS / "props/throne/model.blend"


def finish(mesh, spec):
    profile = spec["plinthMm"]
    vertices = mesh.data.vertices
    xyz = values(vertices, "co", 3, np.float32)
    y, z = xyz[:, 1] * 1000, xyz[:, 2] * 1000
    if not -8.73 < y.min() < -8.71:
        raise ValueError("Expected the original throne profile")
    # Preserve a shallow relief on the bevels so vertical returns do not
    # collapse. Ease the offset out below the armrests and towards the back.
    front = profile["front"]
    shoulder = -6.6
    depth = np.where(
        y < shoulder,
        front + 0.025 * (y - shoulder),
        front + (y - shoulder) * (14 - front) / (14 - shoulder),
    )
    t = np.clip((z - profile["height"]) / (29 - profile["height"]), 0, 1)
    mask = (y < 14) & (z < 29)
    xyz[mask, 1] = (y + (depth - y) * (1 - t * t * (3 - 2 * t)))[mask] * 0.001
    vertices.foreach_set("co", xyz.ravel())
    mesh.data.update()


def _verify(objs):
    h = hashlib.sha256()
    mesh = objs["ThroneMesh"].data
    h.update(values(mesh.vertices, "co", 3, np.float32).tobytes())
    h.update(values(mesh.loops, "vertex_index").tobytes())
    for name, obj in objs.items():
        if name != "ThroneRoot" and obj.parent != objs["ThroneRoot"]:
            raise ValueError("Detached throne part")
        h.update(np.asarray(obj.matrix_world, dtype="f").tobytes())
    if (
        h.hexdigest()
        != "534db6f181ae571dea2df3e3644eecc3dcb8b1156e0d8f11d05406e03e276e80"
    ):
        raise ValueError("Throne geometry needs a support review")


def _load(scene, path, keep):
    names = ["ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R"]
    with bpy.data.libraries.load(str(path)) as (_, data):
        data.objects = names.copy()
    try:
        for obj in data.objects:
            scene.collection.objects.link(obj)
        # World matrices of unlinked library objects omit the socket offsets.
        bpy.context.view_layer.update()
        _verify(dict(zip(names, data.objects, strict=True)))
    except Exception:
        keep = False
        raise
    finally:
        if not keep:
            for obj in data.objects:
                if obj:
                    bpy.data.objects.remove(obj, do_unlink=True)


def ensure_approved(path=THRONE):
    # A clean build has different BLEND metadata. Check the same geometry lock.
    if (
        digest(path)
        != "d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010"
    ):
        _load(bpy.context.scene, path, keep=False)


def attach_throne(scene):
    _load(scene, THRONE, keep=True)
