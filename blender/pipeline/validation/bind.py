"""Read-only measurements on evaluated Blender meshes. All lengths in mm."""

from itertools import combinations

import numpy as np
from mathutils.bvhtree import BVHTree


def contacts(points, faces):
    trees = {}
    hits = {}
    for name, xyz in points.items():
        triangles = faces[name]
        tree = BVHTree.FromPolygons(
            xyz.tolist(), triangles.tolist(), all_triangles=True
        )
        trees[name] = tree
        pairs = [
            (a, b)
            for a, b in tree.overlap(tree)
            if a < b and set(triangles[a]).isdisjoint(triangles[b])
        ]
        if pairs:
            hits[name] = pairs
    for a, b in combinations(trees, 2):
        pairs = trees[a].overlap(trees[b])
        if pairs:
            hits[a + "/" + b] = pairs
    return hits


def lengths(points, edges):
    return np.linalg.norm(points[edges[:, 0]] - points[edges[:, 1]], axis=1)


def strain(reference, xyz, edges, regions):
    initial = lengths(reference, edges)
    if initial.min() <= 0 or not np.isfinite(xyz).all():
        raise ValueError("Invalid mesh coordinates or collapsed source edge")
    delta = np.abs(lengths(xyz, edges) / initial - 1) * 100
    result = {}
    for name, mask in regions.items():
        selected = delta[mask[edges].all(axis=1)]
        if not len(selected):
            raise ValueError(f"Empty region: {name}")
        result[name] = {
            "vertices": int(mask.sum()),
            "edges": len(selected),
            "p95": float(np.percentile(selected, 95)),
            "worst": float(selected.max()),
        }
    return result


def measure(points, reference, faces, edges, regions, target=None):
    collisions = contacts(points, faces)
    markers = {}
    for pair, hits in collisions.items():
        part = pair.split("/")[0]
        indices = np.unique(np.asarray(hits)[:, 0])
        centers = points[part][faces[part][indices]].mean(axis=1)
        markers[pair] = centers.astype(float).round(3).tolist()
    errors = {}
    if target:
        for name, xyz in points.items():
            # Shoulder cuts append vertices after the verified original prefix.
            comparable = xyz[: len(target[name])]
            errors[name] = float(
                np.sqrt(((comparable - target[name]) ** 2).sum(axis=1).mean())
            )
    return {
        "intersections": {k: len(v) for k, v in collisions.items()},
        "markersMm": markers,
        "strainPct": {
            n: strain(reference[n], xyz, edges[n], regions[n])
            for n, xyz in points.items()
        },
        "boundsMm": {
            n: [xyz.min(0).tolist(), xyz.max(0).tolist()] for n, xyz in points.items()
        },
        "referenceRmsMm": errors,
    }
