"""Check planted soles, robe clearance, hilt contact and motion endpoints."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import intersect_ray_tri

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from motion_king import OUT, motion
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import digest
from props.king_throne import CLEAR, HALF_DEPTH, RAIL


def tree(points, faces):
    return BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True)


def intersections(a, b):
    """Vertices of the intersection segment, not the corners of long faces."""
    for edges, target in ((a, b), (b, a)):
        triangle = list(map(Vector, target))
        for start, end in zip(edges, np.roll(edges, 1, axis=0)):
            direction = Vector(end - start)
            hit = intersect_ray_tri(*triangle, direction, Vector(start), True)
            if (
                hit is not None
                and (hit - Vector(start)).length <= direction.length + 1e-5
            ):
                yield hit


def supports(scene, points, body, rest, seated, coarse=False):
    """Follow the same palms and panels into contact and through release."""
    throne = tree(
        points("KingThroneMesh"), triangle_indices(scene.objects["KingThroneMesh"].data)
    )
    cloak = points("Cloak")
    x, y, z = (positions(scene.objects["Cloak"]) * 1000).T
    surfaces = {
        "back": cloak[(abs(x) < CLEAR) & (y > 12) & (z > 70)],
        "seat": cloak[(abs(x) < CLEAR - 2) & (y > 14) & (abs(z - 42) < 2)],
    }
    for side, sign in motion.SIDES.items():
        palm = body[(rest[:, 0] * sign > 24) & (rest[:, 2] < 57)]
        surfaces[side] = palm
    gaps = {
        k: min((throne.find_nearest(Vector(v))[3] for v in pts), default=None)
        for k, pts in surfaces.items()
    }
    if not seated and any(v is not None and v < 0.5 for v in gaps.values()):
        raise ValueError(("Failed to release", gaps))
    if seated:
        faces = triangle_indices(scene.objects["Body"].data)
        contact = tree(body, faces).overlap(throne)
        x, y, z = body[faces[[a for a, _ in contact]]].reshape(-1, 3).T
        if coarse and contact:
            chair = points("KingThroneMesh")
            panels = triangle_indices(scene.objects["KingThroneMesh"].data)
            hits = []
            for i, j in contact:
                section = list(intersections(body[faces[i]], chair[panels[j]]))
                if not section:
                    raise ValueError("Unresolved chair intersection")
                hits.extend(section)
            x, y, z = np.array(hits).T
            for side, sign in motion.SIDES.items():
                if np.any(x * sign > 0):
                    gaps[side] = 0
        if np.any(
            (abs(x) < CLEAR - 0.3)
            | (abs(y - motion.THRONE_Y + HALF_DEPTH) > 1)
            | (abs(z - RAIL) > 0.6)
        ):
            raise ValueError("Body crosses chair outside the palm contact patch")
    if seated and any(v is None or v > 0.03 for v in gaps.values()):
        raise ValueError(("Missing support", gaps))
    return gaps


def check(out=OUT):
    report = json.loads((out / "motion.json").read_text())
    blend = out / "motion.blend"
    if digest(blend) != report["blend"]:
        raise ValueError("Scene changed")
    bpy.ops.wm.open_mainfile(filepath=str(blend), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    scene.use_preview_range = False
    rig = scene.objects["ARM_King"]
    body = scene.objects["Body"]
    rest = positions(body) * 1000
    lower = np.flatnonzero((abs(rest[:, 0]) < 10) & (rest[:, 2] < 55))
    faces = triangle_indices(body.data)
    indices = np.full(len(rest), -1, dtype=int)
    indices[lower] = np.arange(len(lower))
    sub = indices[faces]
    sub = sub[(sub >= 0).all(axis=1)]
    robe = triangle_indices(scene.objects["Robe"].data)
    soles = {
        side: np.flatnonzero((rest[:, 0] * sign > 0) & (rest[:, 2] < 3.5))
        for side, sign in motion.SIDES.items()
    }
    fingers = {}
    for digit in motion.DIGITS:
        groups = {
            g.index
            for g in body.vertex_groups
            if g.name.startswith(digit + "_") and g.name.endswith("_R")
        }
        fingers[digit] = [
            v.index
            for v in body.data.vertices
            if any(g.group in groups and g.weight > 0.4 for g in v.groups)
        ]
    floors = []
    drift = []
    gaps = {}
    chair = {}
    last = {}
    crossings = {}
    count = 0
    for f, name, p in motion.samples(rig):
        if not p.feet and f not in (935, 970, 1000, 1020, 1055):
            continue
        scene.frame_set(f)
        graph = bpy.context.evaluated_depsgraph_get()

        def points(n, graph=graph):
            return positions(scene.objects[n].evaluated_get(graph)) * 1000

        xyz = points("Body")
        if f in (437, 480, 529, 592, 633):
            chair[f] = supports(scene, points, xyz, rest, f in (437, 633), out != OUT)
        if name == "Handle":
            sword = tree(
                points("SwordMesh"), triangle_indices(scene.objects["SwordMesh"].data)
            )
            gaps[f] = {
                digit: min(sword.find_nearest(Vector(v))[3] for v in xyz[ids])
                for digit, ids in fingers.items()
            }
            if out != OUT:
                for digit, ids in fingers.items():
                    patch = faces[np.isin(faces, ids).sum(axis=1) >= 2]
                    if tree(xyz, patch).overlap(sword):
                        gaps[f][digit] = 0
                    elif gaps[f][digit] > 0.02:
                        # Include edge and interior samples on the coarse pads.
                        bary = (
                            np.array(
                                [
                                    (i, j, 16 - i - j)
                                    for i in range(17)
                                    for j in range(17 - i)
                                ]
                            )
                            / 16
                        )
                        samples = (bary @ xyz[patch]).reshape(-1, 3)
                        gaps[f][digit] = min(
                            gaps[f][digit],
                            min(sword.find_nearest(Vector(v))[3] for v in samples),
                        )
            print("hilt", f, gaps[f], flush=True)
            continue
        floor = []
        for side, (target, shoe, _) in p.feet.items():
            pts = xyz[soles[side]]
            if side in last:
                clip, prev, rotation, coords = last[side]
                if (
                    clip == name
                    and (prev - target).length < 0.00001
                    and rotation.rotation_difference(shoe).angle < 0.00001
                ):
                    drift.append(float(np.linalg.norm(pts - coords, axis=1).max()))
            last[side] = name, target, shoe, pts
            floor.append(float(pts[:, 2].min()))
        floors.append(min(floor))
        # Keep seat compression outside the leg clearance test.
        if f >= 755 or f % 4 == 0 or f in (437, 496, 504, 529, 633, 683):
            count += 1
            hits = tree(xyz[lower], sub).overlap(tree(points("Robe"), robe))
            if hits:
                pts = xyz[lower][sub[[i for i, j in hits]].ravel()]
                crossings[f] = [len(hits), pts.min(0).tolist(), pts.max(0).tolist()]
                print("crossing", f, crossings[f], flush=True)
        if f % 80 == 0:
            print("checked", f, min(floors), max(floors), max(drift), flush=True)
    data = {
        "floorMm": [min(floors), max(floors)],
        "driftMm": max(drift),
        "samples": count,
        "contacts": gaps,
        "chairMm": chair,
        "crossings": crossings,
    }
    (out / "contacts.json").write_text(json.dumps(data, indent=2))
    if (
        crossings
        or max(drift) > 0.01
        or max(map(abs, floors)) > 0.01
        or max(max(gaps[f].values()) for f in (970, 1000, 1020)) > 0.02
    ):
        raise ValueError(data)
    print("contacts", count, data["floorMm"], max(drift))


if __name__ == "__main__":
    if "--" in sys.argv:
        from runtime_king import OUT as runtime

        check(runtime / str(int(sys.argv[sys.argv.index("--") + 1])))
    else:
        check()
