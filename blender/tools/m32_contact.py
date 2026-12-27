"""Check M3.2 in mm. Use -- contactN or -- nearN straight|diagonal."""

import hashlib
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[2]
take, *mode = sys.argv[sys.argv.index("--") + 1 :]
assert mode in ([], ["straight"], ["diagonal"])
assert re.fullmatch(r"near[\w-]*" if mode else r"contact[\w-]*", take)
out = ROOT / "artifacts/m32" / take
lock = json.loads((ROOT / "assets/animations/m2.json").read_bytes())
raw = (ROOT / "artifacts/m2" / lock["take"] / "demo/manifest.json").read_bytes()
assert hashlib.sha256(raw).hexdigest() == lock["sha256"]["demo/manifest.json"]
manifest = json.loads(raw)
if mode:
    config = json.loads((ROOT / "assets/animations/m32-near.json").read_bytes())[
        mode[0]
    ]
    distance = 70 if mode[0] == "straight" else math.hypot(70, 70)
    assert math.isclose(config["attackReach"], distance)
else:
    config = json.loads((ROOT / "assets/animations/m32.json").read_bytes())
    assert 0 < config["attackReach"] <= 70
reach, yaw, scale = config["attackReach"], config["knightYaw"], config["knightScale"]
assert scale == 0.87
assert not out.exists(), "Choose a new take"
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30


def load(path, digest):
    file = ROOT / path
    assert hashlib.sha256(file.read_bytes()).hexdigest() == digest
    before = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(file), import_pack_images=False)
    return set(scene.objects) - before


def vertices(obj):
    obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    return [(obj.matrix_world @ v.co) * 1000 for v in obj.data.vertices]


def xyz(point):
    return [point.x, point.z, -point.y]


def faces(obj):
    return [p.vertices[:] for p in obj.data.polygons]


# The game uses the locked return export, including the original r12 attack.
queen = load(
    f"artifacts/m2/{lock['take']}/recovery/motion.glb",
    lock["sha256"]["recovery/motion.glb"],
)
chair = scene.objects["ThroneMesh"]
body = [obj for obj in queen if obj.type == "MESH" and obj.find_armature()]
assert len(body) == 8
knight = load("artifacts/m31/pieces/knight.glb", manifest["knight"])
# Blender adds auxiliary bone shapes on import. Only the skinned meshes
# participate. At impact the K01 weight has reached zero (M2 fracture pose).
for obj in knight:
    if obj.type == "ARMATURE":
        obj.data.pose_position = "REST"
parts = sorted(
    (obj for obj in knight if obj.type == "MESH" and obj.find_armature()),
    key=lambda obj: obj.name,
)
assert len(parts) == 12 and sum(len(obj.data.polygons) for obj in parts) == 48000
scene.frame_set(19)
assert chair.matrix_world.translation.length < 1e-6
if mode:
    # The seated game model is centred on the union of the eight layers
    # and the throne. Retain that exact offset for the entire standing clip.
    scene.frame_set(0)
    points = [p for o in body + [chair] for p in vertices(o)]
    mid = Vector((min(a) + max(a)) * 0.5 for a in zip(*points))
    mid.z = min(v.z for v in points)
    seat = chair.matrix_world.translation * 1000 - mid
    assert math.dist(xyz(seat), config["seatOffset"]) < 0.001
    anchor = bpy.data.objects.new("Square", None)
    scene.collection.objects.link(anchor)
    for obj in queen:
        if not obj.parent:
            obj.parent = anchor
    anchor.location = seat / 1000
    scene.frame_set(19)
points = [v for obj in parts for v in vertices(obj)]
offset = Vector((min(a) + max(a)) * -scale / 2 for a in zip(*points))
offset.z = -min(v.z for v in points) * scale
transform = (
    Matrix.Translation((0, -reach / 1000, 0))
    @ Matrix.Rotation(math.radians(yaw), 4, "Z")
    @ Matrix.Translation(offset / 1000)
    @ Matrix.Scale(scale, 4)
)
for obj in knight:
    if not obj.parent:
        obj.matrix_world = transform @ obj.matrix_world
scene.frame_set(19)


def bounds(points):
    return [(min(axis), max(axis)) for axis in zip(*points)]


def target(verts, obj):
    return bounds(verts), BVHTree.FromPolygons(verts, faces(obj), all_triangles=True)


targets = {obj.name: target(vertices(obj), obj) for obj in parts}
triangles = faces(chair)
assert len(triangles) == 6900


def pose_at(frame):
    if mode:
        anchor.location = seat / 1000
    scene.frame_set(int(frame), subframe=frame % 1)
    if mode and frame <= 19:
        # Cancel only the baked approach, keeping the actor's lean.
        anchor.location += seat / 1000 - chair.matrix_world.translation
        bpy.context.view_layer.update()
        assert (chair.matrix_world.translation * 1000 - seat).length < 0.001


def sample(frame):
    pose_at(frame)
    verts = vertices(chair)
    tree = BVHTree.FromPolygons(verts, triangles, all_triangles=True)
    return verts, {k: hit for k, (_, v) in targets.items() if (hit := tree.overlap(v))}


def overlaps(layers, obstacles):
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in layers:
        mesh = obj.evaluated_get(graph)
        box = bounds((mesh.matrix_world @ Vector(p)) * 1000 for p in mesh.bound_box)
        tree = None
        for name, (other, obstacle) in obstacles.items():
            if any(a > d or b < c for (a, b), (c, d) in zip(box, other)):
                continue
            if tree is None:
                tree = BVHTree.FromPolygons(
                    vertices(obj), faces(obj), all_triangles=True
                )
            if pairs := tree.overlap(obstacle):
                yield obj.name, name, len(pairs)


def check_clearance(frame):
    # Even when the throne is clear, the queen can clip the shield as
    # she stands. Test all eight evaluated layers against nearby meshes.
    assert not (hits := list(overlaps(body, targets))), (frame, hits)


# Check that a change in yaw during the seated lead-in cannot carry the
# queen or her chair through the edge of her square.
radius = 0

# Search each quarter frame from the beginning of the in-place turn. Refine
# the first triangle overlap before evaluating the velocity at its edge.
for tick in range((14 if mode else 19) * 4, 114 * 4 + 1):
    if sample(tick / 4)[1]:
        break
    if mode and tick <= 19 * 4:
        radius = max(
            radius,
            max(math.hypot(p.x, p.y) for obj in body + [chair] for p in vertices(obj)),
        )
        assert radius < 35, radius
    check_clearance(tick / 4)
else:
    raise ValueError("Miss")
lo, hi = (tick - 1) / 4, tick / 4
for _ in range(12):
    mid = (lo + hi) / 2
    if sample(mid)[1]:
        hi = mid
    else:
        lo = mid
verts, contacts = sample(hi)
check_clearance(hi)
assert list(contacts) == ["horse"]
_, horse = targets["horse"]
indices = {i for face, _ in contacts["horse"] for i in triangles[face]}
index = min(indices, key=lambda i: horse.find_nearest(verts[i])[3])
point, _, _, gap = horse.find_nearest(verts[index])
direction = (verts[index] - sample(hi - 0.1)[0][index]).normalized()
report = {
    "knightScale": scale,
    "bindOffset": xyz(offset),
    "knightYaw": yaw,
    "attackReach": reach,
    "impactFrame": hi,
    "impactPoint": xyz(point),
    "impactDir": xyz(direction),
    "vertexGap": gap,
    "surface": "horse",
    "sweep": {str(i / 4): list(sample(i / 4)[1]) for i in range(tick - 1, tick + 5)},
}
print(report, flush=True)
assert 93 < hi < (95 if mode else 94) and gap < 0.1
assert abs(report["impactFrame"] - config["impactFrame"]) < 0.001
for key in ("bindOffset", "impactPoint", "impactDir"):
    assert math.dist(report[key], config[key]) < 0.001, key

if mode:
    report["mode"] = mode[0]
    report["seatOffset"] = xyz(seat)
    report["seatedRadius"] = radius
else:
    # b8xe5 fixture. Rotate board offsets from e5 into the attack frame.
    # The diagonal planner has already shifted the Crimson pawn on d5.
    r5 = json.loads((ROOT / "assets/m31.json").read_bytes())
    (pawn,) = load("artifacts/m31/pieces/pawn.glb", r5["inputs"]["pawn.glb"])
    pawn.hide_render = True
    points = vertices(pawn)
    mid = Vector((lo + hi) / 2 for lo, hi in bounds(points))
    mid.z = min(v.z for v in points)
    board = Matrix.Translation((0, -reach, 0)) @ Matrix.Rotation(-math.pi / 4, 4, "Z")
    pawns = {}
    for square, x, z, angle in (
        ("d5", -73.5, 3.5, 0),
        ("d4", -70, 70, math.pi),
        ("e4", 0, 70, math.pi),
    ):
        pose = board @ Matrix.Translation((x, -z, 0)) @ Matrix.Rotation(angle, 4, "Z")
        pawns[square] = target([pose @ (p - mid) for p in points], pawn)
    hits = []
    for tick in range(19 * 4, 154 * 4 + 1):
        scene.frame_set(tick // 4, subframe=tick % 4 / 4)
        for layer, square, count in overlaps(body + [chair], pawns):
            assert square == "d5" and layer == chair.name, (tick / 4, layer, square)
            hits.append((tick / 4, count))
    assert hits
    report["d5ThronePairs"] = hits
    print("b8xe5", len(hits), "hits on d5 only, peak", max(hits, key=lambda h: h[1]))
out.mkdir(parents=True)
(out / "impact.json").write_text(json.dumps(report, indent=2))

# Isolate contact from the game camera and effects. In the third sample
# remove the target as the runtime does, without simulating Rapier here.
scene.render.engine = "BLENDER_WORKBENCH"
scene.render.resolution_x = scene.render.resolution_y = 480
scene.render.resolution_percentage = 100
scene.render.image_settings.file_format = "JPEG"
scene.display.render_aa = "5"
scene.display.shading.color_type = "OBJECT"
scene.display.shading.show_cavity = True
for obj in scene.objects:
    if obj.type == "MESH":
        obj.color = (0.96, 0.8, 0.58, 1) if obj in parts else (0.46, 0.06, 0.08, 1)
cam = bpy.data.objects.new("Contact", bpy.data.cameras.new("Contact"))
scene.collection.objects.link(cam)
scene.camera = cam
cam.data.type = "ORTHO"
for name, view in {
    "front": (0, -1, 0.16),
    "left": (-1, 0, 0.16),
    "right": (1, 0, 0.16),
    "back": (0, 1, 0.16),
    "diagonal": (0.8, -1, 0.75),
    "detail": (0.24, -1, 0.19),
}.items():
    center = point / 1000 if name == "detail" else Vector((0, -0.042, 0.05))
    cam.data.ortho_scale = 0.049 if name == "detail" else 0.17
    direction = Vector(view).normalized()
    cam.location = center + direction * 0.35
    cam.rotation_euler = (-direction).to_track_quat("-Z", "Y").to_euler()
    samples = [("before", hi - 1), ("touch", hi), ("after", hi + 1)]
    if mode and name in {"right", "diagonal"}:
        samples.extend((f"f{f}", f) for f in [14, 19, 24, 35, 54, 154])
    for label, frame in samples:
        pose_at(frame)
        for obj in parts:
            obj.hide_render = frame > hi
        scene.render.filepath = str(out / "views" / f"{name}-{label}.jpg")
        bpy.ops.render.render(write_still=True)
