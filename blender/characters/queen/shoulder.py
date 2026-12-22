"""Local shoulder refinement on a working copy of the model, before skinning."""

import bmesh
import numpy as np
from characters.queen.binding import ramp
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pipeline.validation.static import corners


def refine(obj):
    # Split across the arm, preserving per-corner UVs. Keep the original vertices
    # for comparison with the frozen seat/flex samples after the cuts.
    mesh = obj.data
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        original = np.array([tuple(v.co) for v in bm.verts])
        for sign in (-1, 1):
            for offset in range(9, 19):
                x = sign * offset * 0.001
                edges = [
                    e
                    for e in bm.edges
                    if all(0.058 < v.co.z < 0.080 for v in e.verts)
                    and (e.verts[0].co.x - x) * (e.verts[1].co.x - x) < 0
                ]
                faces = list({f for e in edges for f in e.link_faces})
                bmesh.ops.bisect_plane(
                    bm,
                    geom=edges + faces,
                    plane_co=(x, 0, 0),
                    plane_no=(1, 0, 0),
                    dist=1e-8,
                )
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
        if not all(e.is_manifold for e in bm.edges):
            raise ValueError("Shoulder cuts opened the body")
        bm.to_mesh(mesh)
    finally:
        bm.free()
    mesh.update()
    points, tris, uv = corners(obj)
    np.testing.assert_allclose(points[: len(original)], original * 1000, atol=1e-5)
    if not np.isfinite(uv).all():
        raise ValueError("Bad UV after refinement")
    # Relax the narrow folds, leaving the waist, face and sleeve rims fixed.
    u, z = abs(points[:, 0]), points[:, 2]
    mask = ramp(u, 8, 10) * ramp(u, 18.2, 17) * ramp(z, 61, 63) * ramp(z, 76, 74)
    relax(points, tris, mask, 0.22, 0.45)
    mesh.vertices.foreach_set("co", (points * 0.001).ravel())
    mesh.update()
    return len(original)


def relax(points, tris, mask, strength, limit):
    a, b = tris.ravel(), np.roll(tris, -1, axis=1).ravel()
    degree = np.bincount(a)
    for _ in range(2):
        average = np.array([np.bincount(a, weights=c[b]) / degree for c in points.T]).T
        points += strength * mask[:, None] * np.clip(average - points, -limit, limit)


def fit_rim(xyz, triangles, body, waist):
    # Follow the full open loop, tapering into the next rows. Preserve a
    # narrow clearance instead of welding the two independently moving layers.
    edges = np.sort(
        np.column_stack((triangles.ravel(), np.roll(triangles, -1, axis=1).ravel())),
        axis=1,
    )
    edges, counts = np.unique(edges, axis=0, return_counts=True)
    boundary = xyz[np.unique(edges[counts == 1])]
    rim = boundary[boundary[:, 2] > 50] if waist else boundary[abs(boundary[:, 0]) < 22]
    if not len(rim):
        raise ValueError("Missing garment rim")
    nearest = np.array([body.find_nearest(Vector(point))[0] for point in rim])
    offsets = (nearest - rim) * (0.35 if waist else 0.48)
    distances = np.linalg.norm(xyz[:, None, :] - rim[None, :, :], axis=2)
    kernels = np.exp(-(distances**2) / 1.5)
    delta = kernels @ offsets / np.maximum(1e-6, kernels.sum(axis=1))[:, None]
    xyz += delta * ramp(distances.min(axis=1), 2, 0)[:, None]


def tailor(scene):
    body = scene.objects["Body"]
    original_count = refine(body)
    points, triangles, _ = corners(body)
    surface = BVHTree.FromPolygons(
        points.tolist(), triangles.tolist(), all_triangles=True
    )
    for name in ("Body", "Sleeve_L", "Sleeve_R", "Skirt"):
        obj = scene.objects[name]
        xyz, faces, _ = corners(obj)
        if name != "Body":
            fit_rim(xyz, faces, surface, name == "Skirt")
        if name != "Skirt":
            # Shape the underside across both sides of the seam, at rest.
            width, z = abs(xyz[:, 0]), xyz[:, 2]
            z += (
                1.25
                * ramp(width, 12, 19.7)
                * ramp(width, 26, 20)
                * ramp(z, 66, 62)
                * ramp(z, 56, 61)
            )
            if name.startswith("Sleeve_"):
                relax(xyz, faces, ramp(width, 20, 23) * ramp(width, 31, 27), 0.2, 0.35)
        obj.data.vertices.foreach_set("co", (xyz * 0.001).ravel())
        obj.data.update()
    return original_count
