"""Cut the seated game mesh in glTF axes, in mm. Run via m33c-queen.mjs."""

import json
import re
import struct
import sys
from pathlib import Path

import bmesh
import numpy as np
from mathutils import Vector

take = sys.argv[-1]
assert re.fullmatch(r"queen-[a-z0-9-]{1,24}", take)
out = Path(__file__).resolve().parents[2] / "artifacts/m33c" / take


def source(data):
    bm = bmesh.new()
    keys = [bm.loops.layers.float.new(str(i)) for i in range(9)]
    xyz = np.reshape(data["position"], (-1, 3)) * 1000
    attrs = np.column_stack(
        [np.reshape(data[k], (len(xyz), -1)) for k in ("normal", "uv", "tangent")]
    ).tolist()
    verts = [bm.verts.new(p) for p in xyz.tolist()]
    for tri in np.reshape(data["indices"], (-1, 3)).tolist():
        face = bm.faces.new([verts[i] for i in tri])
        for loop, i in zip(face.loops, tri):
            for key, value in zip(keys, attrs[i]):
                loop[key] = value
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=0.00003)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges)
    # The board merged the eight layers into one geometry. Fill all loops
    # of one layer together (sleeve holes), never across unrelated layers.
    component = bm.faces.layers.int.new("component")
    n = 0
    for f in bm.faces:
        if f[component]:
            continue
        n += 1
        pending = [f]
        while pending:
            head = pending.pop()
            if head[component]:
                continue
            head[component] = n
            pending.extend(
                g for e in head.edges for g in e.link_faces if not g[component]
            )
    print("Components", n)
    return bm


planes = [None]


def seal(bm, normal):
    # A cap can contain very thin triangles after successive cuts. Store
    # its analytical normal before triangulation for stable flat shading.
    planes.append(normal)
    rims = {}
    component = bm.faces.layers.int["component"]
    for e in bm.edges:
        if e.is_boundary:
            rims.setdefault(e.link_faces[0][component], []).append(e)
    for group, rim in rims.items():
        tris = bmesh.ops.triangle_fill(bm, edges=rim, normal=normal, use_beauty=True)
        for f in tris["geom"]:
            if isinstance(f, bmesh.types.BMFace):
                f.material_index = len(planes) - 1
                f[component] = group
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.normal_update()
    bad = [e for e in bm.edges if not e.is_manifold or not e.is_contiguous]
    if bad:
        raise ValueError(("Open cell", len(bad), [e.verts[0].co for e in bad[:3]]))


def split(bm, origin, axis):
    halves = []
    for sign in (1, -1):
        cell = bm.copy()
        normal = Vector(axis).normalized() * sign
        bmesh.ops.bisect_plane(
            cell,
            geom=[*cell.verts, *cell.edges, *cell.faces],
            plane_co=origin,
            plane_no=normal,
            dist=1e-6,
            clear_outer=True,
        )
        seal(cell, normal)
        halves.append(cell)
    bm.free()
    return halves


def partition(bm, chair):
    if chair:
        low, back = split(bm, (0, 27.4, -10), (0.07, 1, -0.18))
        yield from ((1, cell) for cell in split(back, (1, 40, -16), (1, -0.22, 0.06)))
        layers = [(2, low, (0, 9, -12))]
    else:
        low, head = split(bm, (0, 53, 0), (0.09, 1, 0.09))
        base, body = split(low, (0, 21, 0), (-0.04, 1, -0.18))
        face, crown = split(head, (0, 70, 0), (-0.1, 1, -0.13))
        yield from ((0, cell) for cell in split(crown, (-1, 76, -7), (1, 0.2, -0.34)))
        layers = [
            (0, face, (-1, 63, -7)),
            (1, body, (-1, 38, -4)),
            (2, base, (-1, 9, 11)),
        ]
    for layer, slab, origin in layers:
        for i, half in enumerate(split(slab, origin, (1, 0.18, -0.24))):
            for cell in split(half, origin, (0.17, 0.13 * (-1) ** i, 1)):
                yield layer, cell


# Keep tangent handedness and UV islands through Blender cuts. A fresh
# tangent bake on the smaller islands would change shading at impact.
nodes, meshes, accessors, views = [], [], [], []
binary = bytearray()
materials = ["Queen", "Throne", "Fresh"]


def accessor(values, position=False):
    a = np.ascontiguousarray(values)
    index = a.ndim == 1
    views.append(
        {
            "buffer": 0,
            "byteOffset": len(binary),
            "byteLength": a.nbytes,
            "target": 34963 if index else 34962,
        }
    )
    binary.extend(a.tobytes())
    binary.extend(bytes(-len(binary) % 4))
    entry = {
        "bufferView": len(views) - 1,
        "componentType": 5123 if index else 5126,
        "count": len(a),
        "type": "SCALAR" if index else f"VEC{a.shape[1]}",
    }
    if position:
        entry.update(min=a.min(0).tolist(), max=a.max(0).tolist())
    accessors.append(entry)
    return len(accessors) - 1


def primitive(rows, pivot, material):
    a = np.array(rows, dtype="<f4")
    a[:, :3] = (a[:, :3] - pivot) * 0.001
    for start in [3] if material == 2 else [3, 8]:
        d = a[:, start : start + 3]
        d /= np.linalg.norm(d, axis=1)[:, None]
    if material != 2:
        a[:, 11] = np.sign(a[:, 11])
        assert np.all(a[:, 11] != 0)
    assert np.isfinite(a).all()
    vertices, indices = np.unique(a, return_inverse=True, axis=0)
    assert 3 <= len(vertices) < 65535
    attrs = {
        "POSITION": accessor(vertices[:, :3], True),
        "NORMAL": accessor(vertices[:, 3:6]),
        "TEXCOORD_0": accessor(vertices[:, 6:8]),
    }
    if material != 2:
        attrs["TANGENT"] = accessor(vertices[:, 8:12])
    return {
        "attributes": attrs,
        "indices": accessor(indices.ravel().astype("<u2")),
        "material": material,
    }


def append_cell(cell, layer, kind):
    name = f"{materials[kind]}_{layer}_{len(nodes):02}"
    keys = [cell.loops.layers.float[str(i)] for i in range(9)]
    skin, fresh = [], []
    for face in cell.faces:
        if face.material_index:
            normal = planes[face.material_index]
            axes = sorted(range(3), key=lambda n: abs(normal[n]))[:2]
            for v in face.verts:
                fresh.append((*v.co, *normal, *(0.5 + v.co[n] / 200 for n in axes)))
        else:
            for loop in face.loops:
                skin.append((*loop.vert.co, *(loop[k] for k in keys)))
    xyz = np.array([tuple(v.co) for v in cell.verts])
    pivot = (xyz.min(0) + xyz.max(0)) * 0.5
    nodes.append(
        {"name": name, "mesh": len(meshes), "translation": (pivot * 0.001).tolist()}
    )
    meshes.append(
        {
            "name": name,
            "primitives": [primitive(skin, pivot, kind), primitive(fresh, pivot, 2)],
        }
    )
    print(
        name,
        len(skin) // 3,
        len(fresh) // 3,
        np.round(pivot, 3),
        np.round(np.ptp(xyz, 0), 2),
    )


def export():
    doc = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": list(range(len(nodes)))}],
        "nodes": nodes,
        "meshes": meshes,
        "materials": [{"name": m} for m in materials],
        "accessors": accessors,
        "bufferViews": views,
        "buffers": [{"byteLength": len(binary)}],
    }
    text = json.dumps(doc, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    with (out / "queen.glb").open("xb") as stream:
        stream.write(
            struct.pack(
                "<4sIII4s", b"glTF", 2, 28 + len(text) + len(binary), len(text), b"JSON"
            )
        )
        stream.write(text)
        stream.write(struct.pack("<I4s", len(binary), b"BIN\x00"))
        stream.write(binary)


for i, item in enumerate(json.loads((out / "rest.json").read_bytes())):
    bm = source(item)
    volume = bm.calc_volume(signed=True)
    area = sum(f.calc_area() for f in bm.faces)
    total = surface = 0
    for layer, cell in partition(bm, i):
        total += cell.calc_volume(signed=True)
        surface += sum(f.calc_area() for f in cell.faces if not f.material_index)
        append_cell(cell, layer, i)
        cell.free()
    print("Volume mm3", volume, total, "Surface mm2", area, surface)
    assert abs(volume - total) < 0.01 and abs(area - surface) < 0.01
export()
