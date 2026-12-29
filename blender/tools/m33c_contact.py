"""Measure locked throne vs pawn in mm. Sample the reverse contact on the seated crown."""
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import m32_yaw as scan
from m32_framing import measure as sight

take, *flags = sys.argv[sys.argv.index("--") + 1:]
assert re.fullmatch(r"[a-z][\w-]*", take)
out = scan.ROOT / "artifacts/m33c" / take
out.mkdir(parents=True)
balanced = "--balance" in flags
balance = json.loads((scan.ROOT / "assets/scale.json").read_bytes()) if balanced else None
pawn_scale = balance["percent"]["p"] / 100 if balanced else 1
cell = balance["cellMm"] if balanced else 70
assert math.isfinite(pawn_scale) and pawn_scale > 0
queen, chair, body, _ = scan.load_scene(balanced=balanced)
scene = bpy.context.scene
for obj in set(scene.objects) - queen:
    bpy.data.objects.remove(obj, do_unlink=True)
lock = json.loads((scan.ROOT / "assets/m33a.json").read_bytes())
source = scan.ROOT / "artifacts/m33a" / lock["take"] / "pawn.glb"
scan.checked(source, lock["sha256"][source.name])
before = set(scene.objects)
bpy.ops.import_scene.gltf(filepath=str(source), import_pack_images=False)
pawn, = set(scene.objects) - before
points = scan.vertices(pawn)
mesh = (points, scan.faces(pawn))
assert len(mesh[1]) == 6000


def center(points):
    mid = Vector((lo + hi) / 2 for lo, hi in scan.bounds(points))
    mid.z = min(v.z for v in points)
    return mid


bind = -center(points) * pawn_scale
scene.frame_set(0)
seated = [v for obj in body + [chair] for v in scan.vertices(obj)]
mid = center(seated)
crown = max(seated, key=lambda p: p.z) - mid
print("Crown mm", scan.xyz(crown), "pawn offset", scan.xyz(bind), flush=True)
# Face the blow. Test the actual sole over the off-centre crown.
sole = scan.bvh([p * pawn_scale + bind for p in points], mesh[1])
for heading in [180] + [180 + sign * d for d in range(5, 181, 5) for sign in (-1, 1)]:
    point = Matrix.Rotation(math.radians(heading), 3, "Z") @ Vector((crown.x, crown.y, 0))
    gap = sole.find_nearest(point)[3]
    if gap < 0.001:
        break
print("Facing", heading)
print("Sole gap", gap, flush=True)
seat = scan.xyz(chair.matrix_world.translation * 1000 - mid)
configs = {
    # The shorter pawn cannot define the framing of a standing queen.
    key: dict(framing={"height": .055, "distance": .33 if r < 90 else .36}, attackReach=r, knightScale=pawn_scale, bindOffset=scan.xyz(bind),
              **({"seatOffset": seat} if key != "far" else {}))
    for key, r in (("far", 69), ("straight", cell), ("diagonal", math.hypot(cell, cell)))
}
yaw = 180
pending = {
    k: scan.targets_for(scan.target_matrix(c, yaw), {pawn.name: mesh})
    for k, c in configs.items()
}
contacts, errors, render = {}, {}, {}
triangles = scan.faces(chair)
for tick in range(19 * 4, 114 * 4 + 1):
    scene.frame_set(tick // 4, subframe=tick % 4 / 4)
    tree = scan.bvh(scan.vertices(chair), triangles)
    scan.check_body(body, pending)
    for kind, targets in list(pending.items()):
        if not scan.overlap(tree, targets):
            continue
        c = configs[kind]
        hit, errors[kind] = scan.measure(
            chair, triangles, body, mesh, c, yaw, pending.pop(kind), tick, pawn.name
        )
        render[kind] = [hit]
        view = sight({**c, **hit}, chair, body, [pawn], pawn.name)
        contacts[kind] = {**c, **hit, "force": 1, "visibility": view}
        contacts[kind]["targetYaw"] = contacts[kind].pop("knightYaw")
        del contacts[kind]["knightScale"]
    if not pending:
        break
assert not pending, pending.keys()
assert gap < 0.01
data = {"thronePawn": contacts, "crown": scan.xyz(crown), "queenYaw": heading}
(out / "check.json").write_text(json.dumps({"gap": gap, "throne": errors}, indent=2))
asset = scan.ASSETS / ("scale-pawn.json" if balanced else "m33c.json")
if "--create" in flags:
    with asset.open("x", newline="\n") as f:
        f.write(json.dumps(data, separators=(",", ":")).replace("],[", "],\n[") + "\n")
else:
    assert data == json.loads(asset.read_bytes())
if "--views" in flags:
    # Check the reverse orientation independently, using the same locked F0.
    scene.frame_set(0)
    base = bpy.data.objects.new("Seated", None)
    scene.collection.objects.link(base)
    for obj in queen:
        if not obj.parent:
            obj.parent = base
    base.matrix_world = (Matrix.Rotation(math.radians(heading), 4, "Z")
                         @ Matrix.Translation(-mid / 1000))
    pawn.matrix_world = Matrix.Translation(bind / 1000) @ Matrix.Scale(pawn_scale, 4)
    bpy.context.view_layer.update()
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = scene.render.resolution_y = 400
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.display.shading.color_type = "OBJECT"
    scene.display.shading.show_cavity = True
    pawn.color = (.96, .8, .58, 1)
    for obj in body + [chair]:
        obj.color = (.46, .06, .08, 1)
    cam = bpy.data.objects.new("Crown", bpy.data.cameras.new("Crown"))
    scene.collection.objects.link(cam)
    scene.camera = cam
    cam.data.type = "ORTHO"
    for name, direction in {
        "front": (0, -1, .1), "left": (-1, 0, .1), "right": (1, 0, .1),
        "back": (0, 1, .1), "diagonal": (.8, -1, .6), "detail": (1, .2, .08)
    }.items():
        close = name == "detail"
        aim = Vector((0, 0, .082 if close else .075))
        cam.data.ortho_scale = .046 if close else .18
        cam.location = aim + Vector(direction).normalized() * .35
        cam.rotation_euler = (aim - cam.location).to_track_quat("-Z", "Y").to_euler()
        for label, lift in [("before", 9.119), ("touch", 0), ("after", (.8 * 1.036 - 1) * crown.z)]:
            pawn.location.z = (bind.z + crown.z + lift) / 1000
            for obj in body + [chair]:
                obj.hide_render = lift < 0
            scene.render.filepath = str(out / "views" / "reverse" / f"{name}-{label}.jpg")
            bpy.ops.render.render(write_still=True)
    for obj in body + [chair]:
        obj.hide_render = False
    for obj in queen:
        if obj.parent == base:
            obj.parent = None
    bpy.data.objects.remove(base, do_unlink=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    pawn.matrix_world = Matrix.Identity(4)
    scan.render(out, queen, [pawn], configs, render)
