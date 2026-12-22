"""Audit authored sources in a disposable Blender process."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.geometry.inspect_mesh import bounds, inspect_mesh, sections
from pipeline.sources import INDEX, M3B, REPORTS, master


def inspect_file(key):
    bpy.ops.wm.open_mainfile(
        filepath=str(master(key)), load_ui=False, use_scripts=False
    )
    scene = bpy.context.scene
    if scene.unit_settings.scale_length != 1:
        raise ValueError(key)
    parts = {obj.name: inspect_mesh(obj) for obj in scene.objects if obj.type == "MESH"}
    if "/rest-masters/" in key or key == "retopo04/rest.blend":
        for name, part in parts.items():
            if name.endswith("figure") or name in ("horse", "pawn_body_01"):
                part["sections"] = sections(scene.objects[name])
    lo, hi = bounds(parts)
    print(key, len(parts), (hi - lo).round(3), flush=True)
    return {
        "meshes": parts,
        "sizeMm": (hi - lo).tolist(),
        "floorMm": float(lo[2]),
        "centerMm": ((hi + lo)[:2] / 2).tolist(),
        "triangles": sum(p["triangles"] for p in parts.values()),
        # Hidden, unparented guides are not evaluated by the depsgraph.
        "landmarks": {
            o.name: list(o.matrix_world.translation if o.parent else o.location)
            for o in scene.objects
            if o.type == "EMPTY"
        },
    }


def audit():
    info = json.loads(master("m3b/lineup/manifest.json").read_text())
    report = {}
    inventory = json.loads((INDEX / "parts.json").read_text())
    if inventory.keys() != info.keys():
        raise ValueError("Incomplete inventory")
    for name, categories in inventory.items():
        names = [part for parts in categories.values() for part in parts]
        key = f"m3b/centered/{name}.blend"
        data = report[key] = inspect_file(key)
        ref = info[name]
        if (
            sorted(data["meshes"]) != sorted(names)
            or data["triangles"] != ref["triangles"]
            or not np.allclose(data["sizeMm"], ref["xyz"], atol=0.001, rtol=0)
            or abs(data["floorMm"]) > 0.001
            or max(map(abs, data["centerMm"])) > 0.001
            or max(m["radiusMm"] for m in data["meshes"].values()) > 30
        ):
            raise ValueError(
                f"Check dimensions, pivot or topology: {key} {data['centerMm']}"
            )
    for name in M3B:
        if name.startswith("rest-masters/"):
            report[name] = inspect_file("m3b/" + name)
    for pose in ("rest", "seat", "flex"):
        key = f"retopo04/{pose}.blend"
        report[key] = inspect_file(key)
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / "audit.json").write_text(json.dumps(report, indent=2), encoding="utf-8")


audit()
