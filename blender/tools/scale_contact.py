"""Measure the F throne strike against the b7 bind mesh used for shattering."""

import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import m32_yaw as scan
from m32_framing import measure as sight

take, *flags = sys.argv[sys.argv.index("--") + 1 :]
assert re.fullmatch(r"[a-z][\w-]*", take)
out = scan.ROOT / "artifacts/m32" / take
out.mkdir()
queen, chair, body, parts = scan.load_scene(balanced=True)
scene = bpy.context.scene
scale = json.loads((scan.ROOT / "assets/scale.json").read_bytes())
lock = json.loads((scan.ROOT / "assets/characters/knight/scale.json").read_bytes())
factor = lock["knightScale"] * scale["percent"]["n"] / 100


def center(points):
    mid = Vector((lo + hi) / 2 for lo, hi in scan.bounds(points))
    mid.z = min(v.z for v in points)
    return mid


geometry = {obj.name: (scan.vertices(obj), scan.faces(obj)) for obj in parts}
offset = -center([v for points, _ in geometry.values() for v in points]) * factor
scene.frame_set(0)
seat = chair.matrix_world.translation * 1000 - center(
    [v for obj in body + [chair] for v in scan.vertices(obj)]
)
configs = {}
pending = {}
# Only orientations with first contact on the horse, after clearing the shield.
headings = {
    "far": [100, 90, 114, 115, 125, 290, 300, 320],
    "straight": [115, 123, 125],
    "diagonal": [115, 125, 135, 152, 290, 300, 315, 320],
}
for kind, reach in [("far", 76), ("straight", 70), ("diagonal", math.hypot(70, 70))]:
    config = {
        "attackReach": reach,
        "knightScale": factor,
        "bindOffset": scan.xyz(offset),
        "force": 1,
    }
    if kind != "far":
        config["seatOffset"] = scan.xyz(seat)
    configs[kind] = config
    for yaw in headings[kind]:
        pending[kind, yaw] = scan.targets_for(scan.target_matrix(config, yaw), geometry)

triangles = scan.faces(chair)
variants = {kind: [] for kind in configs}
errors = {}
for tick in range(19 * 4, 114 * 4 + 1):
    scene.frame_set(tick // 4, subframe=tick % 4 / 4)
    tree = scan.bvh(scan.vertices(chair), triangles)
    hits = {key: scan.overlap(tree, targets) for key, targets in pending.items()}
    clear = {key: pending[key] for key, pairs in hits.items() if not pairs}
    if clear:
        scan.check_body(body, clear)
    for (kind, yaw), pairs in hits.items():
        if not pairs:
            continue
        targets = pending.pop((kind, yaw))
        assert "horse" in pairs, (kind, yaw, list(pairs), tick / 4)
        config = configs[kind]
        hit, gap = scan.measure(
            chair, triangles, body, geometry["horse"], config, yaw, targets, tick
        )
        variants[kind].append({**config, **hit})
        errors[f"{kind}-{yaw}"] = gap
    if not pending:
        break
assert not pending
for kind, entries in variants.items():
    assert entries, kind
    entries.sort(key=lambda v: abs(100 - v["knightYaw"]))
    for entry in entries:
        entry["visibility"] = sight(entry, chair, body, parts)
(out / "check.json").write_text(json.dumps({"surfaceGapMm": errors}, indent=2))
asset = scan.ASSETS / "scale-knight.json"
if "--create" in flags:
    with asset.open("x", newline="\n") as f:
        f.write(
            json.dumps(variants, separators=(",", ":")).replace("],[", "],\n[") + "\n"
        )
else:
    assert json.loads(asset.read_bytes()) == variants
if "--views" in flags:
    scan.render(out, queen, parts, configs, variants)
