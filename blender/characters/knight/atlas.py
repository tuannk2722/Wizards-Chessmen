"""Bake in bind space. Project each part independently into one tangent atlas."""

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import triangle_indices, values

SIZE = 2048


def folded(uv):
    """Broad phase in a UV grid, then strict separating-axis tests (shared edges OK)."""
    grid = {}
    for i, (lo, hi) in enumerate(
        zip(np.floor(uv.min(1) * 96).astype(int), np.floor(uv.max(1) * 96).astype(int))
    ):
        for x in range(lo[0], hi[0] + 1):
            for y in range(lo[1], hi[1] + 1):
                grid.setdefault((x, y), []).append(i)
    bad = set()
    for a in range(0, len(grid), 128):
        pairs = [
            (i, j)
            for group in list(grid.values())[a : a + 128]
            for k, i in enumerate(group)
            for j in group[k + 1 :]
        ]
        if not pairs:
            continue
        left, right = np.asarray(pairs).T
        for i in range(3):
            for side in range(2):
                if not len(left):
                    break
                src, dst = (left, right) if side else (right, left)
                p = uv[src, i]
                edge = uv[src, (i + 1) % 3] - p
                axis = np.stack((-edge[:, 1], edge[:, 0]), axis=1)
                sign = np.sign(dot(axis, uv[src, (i + 2) % 3] - p))
                proj = np.einsum("ij,ikj->ik", axis, uv[dst] - p[:, None])
                keep = (proj * sign[:, None]).max(1) > 1e-14
                left, right = left[keep], right[keep]
        bad.update(left)
        bad.update(right)
    return sorted(bad)


def separate(mesh):
    layer = mesh.uv_layers.active.data
    uv = values(layer, "uv", 2, np.float32).reshape(-1, 3, 2).astype(float)
    ids = folded(uv)
    if not ids:
        return
    # Isolate only the overlapping faces and unfold them at the original scale.
    tri = values(mesh.vertices, "co", 3, np.float32)[triangle_indices(mesh)].astype(
        float
    )
    a, b, c = tri.transpose(1, 0, 2)
    u, v = b - a, c - a
    height = np.linalg.norm(np.cross(u, v), axis=1)
    scale = np.sqrt(np.abs(np.linalg.det(uv[:, 1:] - uv[:, :1])).sum() / height.sum())
    w = np.linalg.norm(u, axis=1)
    uv[ids, 0] = 0
    uv[ids, 1, 0] = w[ids]
    uv[ids, 1, 1] = 0
    uv[ids, 2, 0] = dot(u, v)[ids] / w[ids]
    uv[ids, 2, 1] = height[ids] / w[ids]
    uv[ids] *= scale
    uv[ids, :, 0] += 2 + np.arange(len(ids))[:, None] * 0.003
    layer.foreach_set("uv", uv.astype(np.float32).ravel())
    mesh.update()
    print(mesh.name, "reprojected", len(ids), flush=True)


def unwrap(parts):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in parts:
        obj.select_set(True)
        obj.data.uv_layers.new(name="Carving")
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.quads_convert_to_tris()
    bpy.ops.uv.smart_project(angle_limit=1.08, island_margin=0.003, margin_method="ADD")
    bpy.ops.object.mode_set(mode="OBJECT")
    for obj in parts:
        separate(obj.data)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(
        shape_method="AABB", margin_method="FRACTION", margin=4 / SIZE, rotate=True
    )
    bpy.ops.object.mode_set(mode="OBJECT")


def unit(v):
    return v / np.maximum(1e-12, np.linalg.norm(v, axis=1, keepdims=True))


def dot(a, b):
    return np.einsum("ij,ij->i", a, b)


def bary(points, tri):
    a, b, c = tri.transpose(1, 0, 2)
    u, v, p = b - a, c - a, points - a
    uu, vv, uv, pu, pv = dot(u, u), dot(v, v), dot(u, v), dot(p, u), dot(p, v)
    det = np.maximum(uu * vv - uv * uv, 1e-24)
    x, y = (vv * pu - uv * pv) / det, (uu * pv - uv * pu) / det
    return np.stack((1 - x - y, x, y), axis=1)


def pixels(uv):
    # Batch rasterisation of bounding boxes, including thin diagonal islands.
    for start in range(0, len(uv), 256):
        tri = uv[start : start + 256]
        lo = np.ceil(tri.min(1)).astype(int)
        w, h = (np.floor(tri.max(1)).astype(int) - lo + 1).T
        count = w * h
        idx = np.repeat(np.arange(len(tri)), count)
        offset = np.arange(len(idx)) - (np.cumsum(count) - count)[idx]
        xy = lo[idx] + np.stack((offset % w[idx], offset // w[idx]), axis=1)
        weights = bary(xy, tri[idx])
        mask = weights.min(1) >= -1e-8
        if mask.any():
            yield idx[mask] + start, xy[mask], weights[mask]


def relief(mesh):
    # Signed curvature from changes of the vertex normals, in millimetres.
    xyz = values(mesh.vertices, "co", 3, np.float32) * 1000
    normals = values(mesh.vertices, "normal", 3, np.float32)
    a, b = values(mesh.edges, "vertices", 2).T
    e = xyz[b] - xyz[a]
    bend = dot(e, normals[b] - normals[a]) / np.maximum(dot(e, e), 0.0025)
    degree = np.maximum(
        1, np.bincount(a, minlength=len(xyz)) + np.bincount(b, minlength=len(xyz))
    )

    def count(i, v):
        return np.bincount(i, v, minlength=len(xyz))

    k = (count(a, bend) + count(b, bend)) / degree
    for _ in range(3):
        k = 0.5 * (k + (count(a, k[b]) + count(b, k[a])) / degree)
    return xyz, normals, k


def layer(obj, high, atlas):
    mesh = obj.data
    mesh.calc_tangents()
    # At an acute crease the shared tangent can cancel. Split the affected
    # shading fan before baking, so the exporter and the baker use the same basis.
    bad = np.linalg.norm(values(mesh.loops, "tangent", 3, np.float32), axis=1) < 0.99
    if bad.any():
        mesh.free_tangents()
        for i in np.unique(np.flatnonzero(bad) // 3):
            mesh.polygons[int(i)].use_smooth = False
        mesh.update()
        mesh.calc_tangents()
        if np.any(
            np.linalg.norm(values(mesh.loops, "tangent", 3, np.float32), axis=1) < 0.99
        ):
            raise ValueError(f"Missing tangent: {obj.name}")
    uv = values(mesh.uv_layers.active.data, "uv", 2, np.float32).astype(float)
    if not np.isfinite(uv).all() or uv.min() < -1e-6 or uv.max() > 1.000001:
        raise ValueError("UV bounds")
    uv = uv.reshape(-1, 3, 2) * SIZE - 0.5
    if folded((uv + 0.5) / SIZE):
        raise ValueError(f"UV overlap: {obj.name}")
    loops = mesh.loops
    n = values(loops, "normal", 3, np.float32)
    t = values(loops, "tangent", 3, np.float32)
    s = values(loops, "bitangent_sign", dtype=np.float32)
    p = values(mesh.vertices, "co", 3, np.float32)[values(loops, "vertex_index")] * 1000
    basis = np.column_stack((p, n, t, s)).reshape(-1, 3, 10)
    # Match BVH face numbers with the high mesh after triangulation.
    src = bpy.data.objects.new("Relief", high)
    bpy.context.scene.collection.objects.link(src)
    if len(src.data.loops) != 3 * len(src.data.polygons):
        mod = src.modifiers.new("Triangles", "TRIANGULATE")
        bpy.context.view_layer.objects.active = src
        bpy.ops.object.modifier_apply(modifier=mod.name, single_user=True)
    tree = BVHTree.FromObject(src, bpy.context.evaluated_depsgraph_get())
    xyz, normals, k = relief(src.data)
    faces = triangle_indices(src.data)
    total = overlaps = 0
    for idx, xy, weights in pixels(uv):
        x, y = xy.T
        overlaps += (
            int(np.count_nonzero(atlas[y, x, 2]))
            + len(x)
            - len(np.unique(y * SIZE + x))
        )
        total += len(x)
        sample = np.einsum("ij,ijk->ik", weights, basis[idx])
        points = sample[:, :3]
        normal = unit(sample[:, 3:6])
        tangent = unit(sample[:, 6:9])
        side = np.cross(normal, tangent) * sample[:, 9:]
        nearest = [tree.find_nearest(v) for v in points * 0.001]
        hits = faces[[r[2] for r in nearest]]
        w = bary(np.array([r[0] for r in nearest]) * 1000, xyz[hits].astype(float))
        w = np.clip(w, 0, 1)
        w /= w.sum(1, keepdims=True)
        detail = unit(np.einsum("ij,ijk->ik", w, normals[hits]))
        # Reject projections onto the reverse side of a thin wall.
        z = dot(normal, detail)
        fade = np.clip(z * 4, 0, 1)
        mapped = unit(
            np.column_stack(
                (
                    dot(tangent, detail) * fade,
                    dot(side, detail) * fade,
                    1 + (z - 1) * fade,
                )
            )
        )
        atlas[y, x, :3] = mapped
        atlas[y, x, 3:6] = points
        atlas[y, x, 6] = dot(k[hits], w) * fade
    bpy.data.objects.remove(src, do_unlink=True)
    print(obj.name, total, "samples", overlaps, "duplicate pixels", flush=True)
    return {"samples": total, "duplicates": overlaps}


def bake(parts, base, dest, names):
    unwrap(parts)
    atlas = np.zeros((SIZE, SIZE, 7), np.float32)
    report = {}
    with bpy.data.libraries.load(str(base)) as (_, data):
        data.meshes = [names[o.name] for o in parts]
    for obj, high in zip(parts, data.meshes, strict=True):
        report[obj.name] = layer(obj, high, atlas)
        bpy.data.meshes.remove(high)
    bpy.data.orphans_purge(do_recursive=True)
    if not np.isfinite(atlas).all():
        raise ValueError("Invalid bake")
    np.save(dest / "samples.npy", atlas[::-1])
    return report
