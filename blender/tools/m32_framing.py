"""Bake camera visibility from the locked GLBs. Default to verifying the asset."""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from m32_yaw import ASSETS, faces, load_scene, vec, vertices, xyz

ANGLES = [
    (35, 28),
    (35, 36),
    (35, 42),
    (42, 36),
    (48, 36),
    (55, 42),
    (65, 28),
    (65, 32),
    (65, 36),
    (35, 54),
    (35, 60),
    (42, 60),
    (50, 55),
    (65, 60),
]
TIMES = [-12, -1, -0.35, -0.01, 3]
UP = Vector((0, 0, 1))


def surface(objects, transform):
    points, indices = [], []
    for obj in objects:
        base = len(points)
        points.extend(transform @ p for p in vertices(obj))
        indices.extend((a + base, b + base, c + base) for a, b, c in faces(obj))
    return BVHTree.FromPolygons(points, indices, all_triangles=True), points


def first(eye, point, trees):
    direction = (point - eye).normalized()
    label, distance = None, 1000
    for name, tree in trees.items():
        d = tree.ray_cast(eye, direction, distance)[3]
        if d is not None and d < distance:
            label, distance = name, d
    return label


def disc(eye, point, trees, label):
    # A 4 mm radius patch around the moving edge or the fixed horse hit.
    direction = (point - eye).normalized()
    u = direction.cross(UP).normalized()
    v = u.cross(direction)
    return sum(
        first(eye, point + u * x + v * y, trees) == label
        for x in range(-4, 5)
        for y in range(-4, 5)
        if x * x + y * y <= 16
    )


def measure(c, chair, body, parts, primary='horse'):
    scene = bpy.context.scene
    r, hit = c["attackReach"], vec(c["impactPoint"])
    tf = (
        Matrix.Translation((0, -r, 0))
        @ Matrix.Rotation(math.radians(c["knightYaw"]), 4, "Z")
        @ Matrix.Translation(vec(c["bindOffset"]))
        @ Matrix.Scale(c["knightScale"], 4)
    )
    horse, hp = surface([o for o in parts if o.name == primary], tf)
    other = [o for o in parts if o.name != primary]
    rider, rp = surface(other, tf) if other else (None, [])
    qt = Matrix.Translation(vec(c.get("seatOffset", [0, 0, 0])))
    framing = c.get("framing", {})
    height = 1000 * framing.get("height", hit.z / 1000)
    distance = max(1000 * framing.get("distance", 0.28), 3 * r, 3.25 * max(p.z for p in hp + rp))
    f = c["impactFrame"]
    scene.frame_set(int(f), subframe=f % 1)
    # Track the actual rigid contact, even when it falls inside a triangle.
    local = chair.matrix_world.inverted() @ ((qt.inverted() @ hit) / 1000)
    probes, views = [], {}
    for dt in TIMES:
        scene.frame_set(int(f + dt), subframe=(f + dt) % 1)
        prop, cp = surface([chair], qt)
        queen, qp = surface(body, qt)
        trees = {"queen": queen, "chair": prop}
        if dt < 0:
            trees.update(horse=horse)
            if rider is not None:
                trees.update(rider=rider)
        edge = qt @ ((chair.matrix_world @ local) * 1000)
        probes.append([dt, *[round(x, 2) for x in xyz(edge)]])
        t = max(0, -dt / 15)
        focus = Vector((0, -r * 0.5, height)).lerp(
            hit, 0.17 * (1 - 3 * t * t + 2 * t * t * t)
        )
        for a, e in ANGLES:
            for sign in (-1, 1):
                key = (sign * a, e)
                az, el = map(math.radians, key)
                eye = focus + distance * Vector(
                    (
                        math.sin(az) * math.cos(el),
                        -math.cos(az) * math.cos(el),
                        math.sin(el),
                    )
                )

                def visible(points, labels, eye=eye, trees=trees):
                    # Fraction of sampled sightlines on which the actor
                    # remains in front of all other actors and props.
                    return (
                        sum(
                            first(eye, points[i * len(points) // 80], trees) in labels
                            for i in range(80)
                        )
                        / 80
                    )

                row = views.setdefault(
                    key,
                    {"edge": [], "horse": [], "queen": [], "knight": [], "swing": []},
                )
                if dt in (-1, -0.35, -0.01):
                    row["edge"].append(disc(eye, edge, trees, "chair"))
                    row["horse"].append(disc(eye, hit, trees, "horse"))
                else:
                    row["swing"].append(visible(cp, {"chair"}))
                if dt not in (-1, -0.35):
                    row["queen"].append(visible(qp, {"queen"}))
                    if dt < 0:
                        row["knight"].append(visible(hp + rp, {"horse", "rider"}))

    def percent(values):
        return round(100 * sum(values) / len(values))

    return {
        "probes": probes,
        "views": [
            [
                a,
                e,
                *v["edge"],
                *v["horse"],
                percent(v["queen"]),
                percent(v["knight"]),
                *[round(100 * x) for x in v["swing"]],
            ]
            for (a, e), v in views.items()
        ],
    }


def read(name):
    return json.loads((ASSETS / name).read_bytes())


if __name__ == "__main__":
    output = ASSETS / "m32-views.json"
    create = "--create" in sys.argv
    if create:
        assert not output.exists()
    _, chair, body, parts = load_scene()
    scene = bpy.context.scene
    bases = {"far": read("m32.json"), **read("m32-near.json")}
    result = {}
    for kind, variants in read("m32-yaw.json").items():
        result[kind] = {}
        for variant in [{}, *variants]:
            c = {**bases[kind], **variant}
            print(kind, c["knightYaw"], flush=True)
            result[kind][str(c["knightYaw"])] = measure(c, chair, body, parts)
    if create:
        with output.open("x", encoding="utf-8", newline="\n") as file:
            file.write(
                json.dumps(result, separators=(",", ":")).replace("],[", "],\n[") + "\n"
            )
    else:
        assert result == read(output.name), "Recheck visibility before changing camera data"
