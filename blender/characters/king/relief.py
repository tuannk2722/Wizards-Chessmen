"""Repair isolated crossing triangles in the M3B carvings."""

import numpy as np
from mathutils.bvhtree import BVHTree
from pipeline.geometry.inspect_mesh import triangle_indices, values


def surface(mesh):
    points = values(mesh.vertices, "co", 3, np.float32) * 1000
    faces = triangle_indices(mesh)
    tree = BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True)
    bad = [
        (a, b)
        for a, b in tree.overlap(tree)
        if a < b and set(faces[a]).isdisjoint(faces[b])
    ]
    return points, faces, bad


def relax_carving(mesh):
    # Relax only intersecting folds and their one-ring neighbours, keeping
    # the rest of the relief and the existing UV coordinates unchanged.
    xyz, faces, bad = surface(mesh)
    if not bad:
        return
    hit = np.zeros(len(xyz), bool)
    hit[faces[bad]] = True
    edges = values(mesh.edges, "vertices", 2)
    group = np.unique(edges[hit[edges].any(axis=1)])
    links = edges[np.isin(edges, group).any(axis=1)]
    a, b = np.vstack([links, links[:, ::-1]]).T
    weights = np.where(hit[group, None], 0.6, 0.18)
    degree = np.bincount(a)[group, None]
    for _ in range(4):
        total = np.zeros_like(xyz)
        np.add.at(total, a, xyz[b])
        xyz[group] += (total[group] / degree - xyz[group]) * weights
    changed = values(mesh.vertices, "co", 3, np.float32)
    changed[group] = xyz[group] * 0.001
    mesh.vertices.foreach_set("co", changed.ravel())
    mesh.update()
