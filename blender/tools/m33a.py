"""Build a fresh pawn study from the pinned M3B sculpt, in metres."""

import json
import re
import subprocess
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight import atlas
from m31_pieces import source, views
from pipeline.geometry.inspect_mesh import positions, triangle_indices, values
from pipeline.geometry.reduction import check_closed, collapse
from pipeline.sources import ROOT, digest
from runtime_knight import finish, prepass, variants


def compare(level):
    sha = source("pawn")
    obj = bpy.data.objects["pawn_body_01"]
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    obj.data.materials.clear()
    obj.vertex_groups.clear()
    high = obj.data.copy()
    full = positions(obj) * 1000
    prepass(obj, values(obj.data.vertices, "co", 3, np.float32))
    collapse(obj, level, bound=False, sole=0.00003)
    obj.select_set(True)
    mesh = obj.data
    check_closed(obj)
    # Re-centre the reduced silhouette, keeping the flat sole on the board.
    xyz = positions(obj)
    offset = (xyz.min(0) + xyz.max(0)) * 0.5
    offset[2] = xyz[:, 2].min()
    mesh.vertices.foreach_set("co", (xyz - offset).ravel())
    mesh.update()
    bpy.ops.object.shade_smooth()
    mesh.set_sharp_from_angle(angle=1.22)
    low = positions(obj) * 1000
    tree = BVHTree.FromPolygons(
        low.tolist(), triangle_indices(mesh).tolist(), all_triangles=True
    )
    distances = np.array([tree.find_nearest(p)[3] for p in full])
    width = np.abs(low[:, :2])
    info = {
        "source": sha,
        "triangles": len(mesh.loop_triangles),
        "p99Mm": float(np.percentile(distances, 99)),
        "maxMm": float(distances.max()),
        "sizeMm": np.ptp(low, axis=0).tolist(),
        "diagonalMm": float(width.sum(1).max()),
        "radiusMm": float(np.linalg.norm(width, axis=1).max()),
        "flatVertices": int((low[:, 2] < 0.001).sum()),
    }
    print(info, flush=True)
    return obj, high, info


def prepare(dest, level):
    dest.mkdir(parents=True)
    info = {}
    source("pawn")
    views(dest / "source", 0.059)
    for n in sorted({6000, 9000, 12000} - {level}) + [level]:
        obj, high, info[n] = compare(n)
    (dest / "geometry.json").write_text(json.dumps(info, indent=2))
    obj.name = "Pawn"
    views(dest / "reduced", 0.059)
    atlas.SIZE = 1024
    atlas.unwrap([obj])
    pixels = np.zeros((atlas.SIZE, atlas.SIZE, 7), np.float32)
    report = atlas.layer(obj, high, pixels)
    if not np.isfinite(pixels).all() or report["duplicates"]:
        raise ValueError(report)
    np.save(dest / "samples.npy", pixels[::-1])
    subprocess.run(
        [
            "python",
            "-c",
            "from knight_patina import paint; from pathlib import Path; import sys; paint(Path(sys.argv[1]))",
            dest,
        ],
        cwd=Path(__file__).parent,
        check=True,
    )
    finish(dest)
    bpy.ops.wm.save_as_mainfile(filepath=str(dest / "model.blend"))
    export(dest / "pawn.glb", [obj])
    variants(dest / "pawn.glb")
    (dest / "model.json").write_text(
        json.dumps(
            {"level": level, "bake": report, "sha256": digest(dest / "pawn.glb")},
            indent=2,
        )
    )


def export(path, objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        use_selection=True,
        export_animations=False,
        export_tangents=True,
        export_skins=False,
    )


if __name__ == "__main__":
    take, mode, *args = sys.argv[sys.argv.index("--") + 1 :]
    if not re.fullmatch("[a-z][a-z0-9-]{0,30}", take):
        raise ValueError("Invalid take")
    lock = json.loads((ROOT / "assets/m33a.json").read_bytes())
    if take == lock["take"]:
        raise ValueError("M3.3A đã khóa. Dùng tên lượt mới.")
    dest = ROOT / "artifacts/m33a" / take
    if mode == "model":
        prepare(dest, int(args[0]) if args else lock["triangles"])
    elif mode == "fracture":
        from characters.pawn.fracture import fracture

        bpy.ops.wm.open_mainfile(
            filepath=str(dest / "model.blend"), load_ui=False, use_scripts=False
        )
        dest = dest / "fracture"
        dest.mkdir()
        fracture(bpy.data.objects["Pawn"], dest, export)
    elif mode == "review":
        from characters.pawn.review import review

        if not re.fullmatch("[a-z][a-z0-9-]{0,30}", args[0]):
            raise ValueError("Invalid run")
        review(dest, dest / args[0])
    else:
        raise ValueError(mode)
