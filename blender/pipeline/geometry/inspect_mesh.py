import numpy as np


def values(items, field, width=1, dtype=np.int32):
    result = np.empty(len(items) * width, dtype=dtype)
    items.foreach_get(field, result)
    return result.reshape(-1, width) if width > 1 else result


def triangle_indices(mesh):
    """Read triangles in Blender loop order without modifying the mesh."""
    mesh.calc_loop_triangles()
    return values(mesh.loop_triangles, "vertices", 3)


def positions(obj):
    matrix = np.asarray(obj.matrix_world, dtype=np.float32)
    local = values(obj.data.vertices, "co", 3, np.float32)
    world = local @ matrix[:3, :3].T + matrix[:3, 3]
    if not np.isfinite(world).all():
        raise ValueError(f"Non-finite coordinates: {obj.name}")
    return world


def sections(obj):
    """Measure hidden limb separation at five heights on the standing body."""
    points = positions(obj) * 1000
    edges = values(obj.data.edges, "vertices", 2)
    z = points[:, 2]
    result = []
    for height in z.min() + np.ptp(z) * np.array([0.10, 0.22, 0.35, 0.45, 0.60]):
        above = z > height
        crossing = edges[above[edges[:, 0]] != above[edges[:, 1]]]
        if not len(crossing):
            continue
        a, b = points[crossing.T]
        t = (height - a[:, 2]) / (b[:, 2] - a[:, 2])
        x, y = (a[:, :2] + t[:, None] * (b - a)[:, :2]).T
        result.append(
            {
                "zMm": float(height),
                "widthMm": float(np.ptp(x)),
                "depthMm": float(np.ptp(y)),
                "nearestMidlineMm": float(abs(x).min()),
            }
        )
    return result


def inspect_mesh(obj):
    mesh = obj.data
    points = positions(obj) * 1000
    degree = np.bincount(values(mesh.loops, "edge_index"), minlength=len(mesh.edges))
    used = np.bincount(values(mesh.loops, "vertex_index"), minlength=len(points))
    sizes = values(mesh.polygons, "loop_total")
    return {
        "vertices": len(points),
        "triangles": int(sizes.sum() - 2 * len(sizes)),
        "quads": int((sizes == 4).sum()),
        "ngons": int((sizes > 4).sum()),
        "boundary": int((degree == 1).sum()),
        "multiFaceEdges": int((degree > 2).sum()),
        "looseEdges": int((degree == 0).sum()),
        "looseVertices": int((used == 0).sum()),
        "minMm": points.min(axis=0).tolist(),
        "maxMm": points.max(axis=0).tolist(),
        "radiusMm": float(np.linalg.norm(points[:, :2], axis=1).max()),
        "uv": mesh.uv_layers.keys(),
        "groups": obj.vertex_groups.keys(),
        "materials": mesh.materials.keys(),
        "parent": obj.parent.name if obj.parent else None,
    }


def bounds(meshes):
    lo = np.min([m["minMm"] for m in meshes.values()], axis=0)
    hi = np.max([m["maxMm"] for m in meshes.values()], axis=0)
    return lo, hi
