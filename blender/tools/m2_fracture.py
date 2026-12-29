"""Bake static Voronoi cells from dense glTF bind positions, preserving corner PBR."""

import hashlib
import json
import re
import struct
import sys
from pathlib import Path

import bmesh
import numpy as np
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
take = sys.argv[-1]
assert re.fullmatch(r"[\w-]+", take)
out = ROOT / "artifacts/m2" / take
balanced = "--balance" in sys.argv
if balanced:
    lock = json.loads((ROOT / "assets/characters/knight/scale.json").read_bytes())
    raw = (ROOT / "artifacts/scale-review" / lock["take"] / "knight.glb").read_bytes()
    out.mkdir()
else:
    raw = (ROOT / "artifacts/knight-runtime/r6/48/knight.glb").read_bytes()
    lock = json.loads((ROOT / "assets/characters/knight/runtime.json").read_bytes())
digest = hashlib.sha256(raw).hexdigest()
assert digest == lock["sha256"]["knight.glb"]
size = struct.unpack_from("<I", raw, 12)[0]
doc = json.loads(raw[20 : 20 + size])


def read(index):
    a = doc["accessors"][index]
    view = doc["bufferViews"][a["bufferView"]]
    assert not view.get("byteStride") and not a.get("sparse")
    width = {"VEC3": 3, "VEC2": 2, "VEC4": 4, "SCALAR": 1}[a["type"]]
    offset = 28 + size + view.get("byteOffset", 0) + a.get("byteOffset", 0)
    return np.frombuffer(
        raw,
        {5126: "<f4", 5125: "<u4", 5123: "<u2"}[a["componentType"]],
        a["count"] * width,
        offset,
    ).reshape(-1, width)


def source(p):
    pos, normal, uv, tangent = (
        read(p["attributes"][k])
        for k in ("POSITION", "NORMAL", "TEXCOORD_0", "TANGENT")
    )
    attrs = np.column_stack((normal, uv, tangent)).tolist()
    pos = pos * 1000
    bm = bmesh.new()
    keys = [bm.loops.layers.float.new(str(i)) for i in range(9)]
    verts = [bm.verts.new(v) for v in pos.tolist()]
    for face in read(p["indices"]).reshape(-1, 3).tolist():
        poly = bm.faces.new([verts[i] for i in face])
        for loop, idx in zip(poly.loops, face):
            for key, val in zip(keys, attrs[idx]):
                loop[key] = val
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00002)
    return bm, pos


def cut(bm, origin, normal):
    bmesh.ops.bisect_plane(
        bm,
        geom=[*bm.verts, *bm.edges, *bm.faces],
        plane_co=origin,
        plane_no=normal,
        dist=0.00001,
        clear_outer=True,
    )
    rim = [
        e
        for e in bm.edges
        if e.is_boundary
        and all(abs((v.co - origin).dot(normal)) < 0.0001 for v in e.verts)
    ]
    if rim:
        for f in bmesh.ops.triangle_fill(bm, edges=rim, normal=normal, use_beauty=True)[
            "geom"
        ]:
            if isinstance(f, bmesh.types.BMFace):
                f.material_index = 1
                f.normal_update()
                if f.normal.dot(normal) < 0:
                    f.normal_flip()


def partition(count):
    # Stratify through the horse, armour and head. Keep the spear tip with the upper cell.
    seeds = [
        (-4, 8, -17),
        (4, 12, 18),
        (-2, 26, 0),
        (-4, 31, -19),
        (3, 33, 17),
        (-5, 49, 21),
        (-12, 35, 2),
        (11, 35, 4),
        (-6, 47, -6),
        (4, 45, 3),
        (-12, 55, 3),
        (14, 56, 5),
        (-2, 60, -5),
        (3, 62, 6),
        (-6, 75, 3),
        (5, 78, -2),
        (-5, 13, 17),
        (4, 12, -16),
        (0, 22, -9),
        (-3, 43, 14),
        (5, 54, 23),
        (-12, 43, -5),
        (13, 48, 6),
        (-3, 69, 0),
    ]
    seeds = [Vector(v) for v in seeds[:count]]
    result = []
    with (out / f"{count}.bin").open("xb") as stream:
        for seed in seeds:
            skin, inside = [], []
            for original, points in parts:
                bm = original.copy()
                for other in sorted(seeds, key=lambda v: (v - seed).length):
                    if other == seed:
                        continue
                    origin = (other + seed) * 0.5
                    normal = (other - seed).normalized()
                    d = (points - np.array(origin)) @ np.array(normal)
                    if d.min() > 0 or not bm.faces:
                        break
                    if d.max() > 0:
                        cut(bm, origin, normal)
                else:
                    bmesh.ops.triangulate(bm, faces=list(bm.faces))
                    bm.normal_update()
                    keys = [bm.loops.layers.float[str(i)] for i in range(9)]
                    for f in bm.faces:
                        for loop in f.loops:
                            pt = tuple(loop.vert.co)
                            if f.material_index:
                                inside.append((*pt, *f.normal))
                            else:
                                skin.append((*pt, *(loop[k] for k in keys)))
                bm.free()
            assert skin and inside, seed
            surface = np.array(skin, dtype="<f4")
            center = (surface[:, :3].min(0) + surface[:, :3].max(0)) * 0.5
            for a in [surface, np.array(inside, dtype="<f4")]:
                a[:, :3] -= center
                assert np.isfinite(a).all()
                stream.write(a.tobytes())
            result.append(
                {"center": center.tolist(), "outer": len(skin), "inner": len(inside)}
            )
    print(count, [(c["outer"] // 3, c["inner"] // 3) for c in result])
    (out / f"{count}.json").write_text(
        json.dumps({"source": digest, "cells": result}, indent=2)
    )


parts = [source(m["primitives"][0]) for m in doc["meshes"]]
for n in ((16,) if balanced else (16, 24)):
    partition(n)
for mesh, _ in parts:
    mesh.free()
