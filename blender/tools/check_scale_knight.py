"""Check both exports and render the approved and revised mount identically."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from check_knight_motion import run
from check_knight_rig import EXTRA, SUPPORTS, capture, pair, surfaces
from knight_review import folder
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import verify
from review_camera import review_camera
from scale_knight import BASE, IDLE


def check_grips(hits, bones):
    # Hands, elbows and knees share a mesh. A valid object pair can still
    # hide the shaft cutting through a leg or the shield crossing an arm.
    result = {}
    for prop, key in (("Spear", "gripExtentMm"), ("Shield", "shieldGripExtentMm")):
        center = np.array(bones[prop].head) * 1000
        contact = hits[pair("knight_rider.figure", "knight_" + prop.lower())]
        bounds = np.array([contact["low"], contact["high"]])
        result[key] = float(np.abs(bounds - center).max())
        if result[key] > 5:
            raise ValueError(f"{prop} contact outside the grip: {contact}")
    return result


def self_crossings(obj, above=None):
    p = positions(obj).astype(float) * 1000
    faces = triangle_indices(obj.data)
    if above is not None:
        faces = faces[p[faces, 2].max(axis=1) > above]
    tree = BVHTree.FromPolygons(p.tolist(), faces.tolist(), all_triangles=True)
    return sum(
        i < j and set(faces[i]).isdisjoint(faces[j]) for i, j in tree.overlap(tree)
    )


def check_idle(out):
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    objects = {o.name: o for o in scene.objects if o.type == "MESH"}
    rig.animation_data.action = bpy.data.actions[IDLE]
    rows = []
    for f in range(int(rig.animation_data.action.frame_range[1]) + 1):
        scene.frame_set(f)
        deps = bpy.context.evaluated_depsgraph_get()
        hits = surfaces(objects, deps)
        # Object-pair tests miss folds within the armpits themselves. In
        # upright K01 the belt separates this region from the seated legs.
        folds = {
            part: self_crossings(
                objects["knight_rider." + part].evaluated_get(deps), 54
            )
            for part in ("figure", "sleeveL", "sleeveR")
        }
        rows.append(
            {
                "f": f,
                "upperBodyCrossings": folds,
                "missing": sorted({pair(*p) for p in SUPPORTS} - hits.keys()),
                "extra": sorted(hits.keys() - {pair(*p) for p in SUPPORTS + EXTRA}),
                **check_grips(hits, rig.pose.bones),
            }
        )
    (out / "paw.json").write_text(json.dumps(rows, indent=2))
    if any(row["missing"] or row["extra"] for row in rows):
        raise ValueError("Review idle contacts")
    if any(any(row["upperBodyCrossings"].values()) for row in rows):
        raise ValueError("Inspect upper body and sleeve folds in paw.json")


def folds(path):
    """Compare self-overlap on the same topology, including non-contact poses."""
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    rows = {}
    for clip, frames in [
        (IDLE, [0, 12, 19]),
        ("K03_Fence_Jump", [14, 21, 24, 30, 35, 39, 43]),
    ]:
        rig.animation_data.action = bpy.data.actions[clip]
        for f in frames:
            scene.frame_set(f)
            dg = bpy.context.evaluated_depsgraph_get()
            row = rows[f"{clip}-{f}"] = {}
            for o in scene.objects:
                if o.type != "MESH":
                    continue
                obj = o.evaluated_get(dg)
                row[o.name] = self_crossings(obj)
                if clip == IDLE and f == 0 and o.name == "knight_spear":
                    p = positions(obj).astype(float) * 1000
                    axis = np.linalg.svd(p - p.mean(0), full_matrices=False)[2][0]
                    row["shaftSpanMm"] = float(np.ptp(p @ axis) * 0.87)
                    row["elevationDeg"] = float(np.degrees(np.arcsin(abs(axis[2]))))
    return rows


def render(path, dest, full):
    dest.mkdir()
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    objects = {o.name: o for o in scene.objects if o.type == "MESH"}
    rig.animation_data.action = bpy.data.actions[IDLE]
    scene.frame_set(0)
    cam = review_camera(scene, 480, (0.86, 0.72, 0.5))
    scene.display.shading.cavity_type = "BOTH"
    scene.display.render_aa = "5"

    def shot(name, axis, center=(0, 0, 53), size=122):
        cam.location = Vector(center) * 0.001 + Vector(axis).normalized() * 0.28
        cam.rotation_euler = (-Vector(axis)).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(dest / (name + ".png"))
        bpy.ops.render.render(write_still=True)

    for key, view in {
        "front": (0, -1, 0),
        "right": (-1, 0, 0),
        "left": (1, 0, 0),
        "back": (0, 1, 0),
        "board": (0, -1, 1.9626),
        "angle": (-1, -1, 0.4),
    }.items():
        shot(key, view)
    if not full:
        return
    capture(scene, objects, cam, dest, 0)
    shot("fist", (-1, -0.6, 0.18), (-19, -6, 56), 35)
    grip = rig.pose.bones["Hand_R"].head * 1000
    for label, axis in [
        ("profile", (-1, 0, 0)),
        ("top", (0, 0, 1)),
        ("knuckles", (-1, -0.45, 0.1)),
    ]:
        shot("wrist-" + label, axis, grip, 24)
    shot("shield", (-0.25, -1, 0.8), (12, -11, 57), 28)
    rig.animation_data.action = bpy.data.actions["K03_Fence_Jump"]
    for f in [14, 21, 24, 30, 35, 39, 43]:
        scene.frame_set(f)
        center = rig.pose.bones["KnightRoot"].head * 1000 + Vector((0, 0, 57))
        shot(f"jump-{f}", (-1, -0.38, 0.15), center, 142)


def transition(out):
    """Replay the game weights on both baked poses after GLB import."""
    result = json.loads((out / "metrics/result.json").read_text(encoding="utf8"))
    path = verify(out / "knight.glb", result["candidateSHA256"])
    track = result["pieces"]["candidate"]["jumps"]["w"]["track"]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(path), bone_heuristic="BLENDER")
    (rig,) = [o for o in scene.objects if o.type == "ARMATURE"]
    rig.animation_data.use_nla = False
    objects = {
        o.name: o
        for o in scene.objects
        if o.type == "MESH" and o.find_armature() == rig
    }
    bones = rig.pose.bones

    def sample(action, frame):
        rig.animation_data.action = bpy.data.actions[action]
        scene.frame_set(int(frame), subframe=frame - int(frame))
        return {b.name: b.matrix_basis.copy() for b in bones}

    rest = sample(IDLE, 0)
    samples = [sample("K03_Fence_Jump", s["frame"]) for s in track]
    rig.animation_data.action = None
    data = []
    dest = out / "transition"
    dest.mkdir()
    cam = review_camera(scene, 320, (0.86, 0.72, 0.50))
    scene.display.render_aa = "5"
    cam.data.ortho_scale = 0.142
    axis = Vector((-1, -0.42, 0.1))
    cam.location = Vector((0, 0, 0.057)) + axis.normalized() * 0.28
    cam.rotation_euler = (-axis).to_track_quat("-Z", "Y").to_euler()
    for i, (row, jump) in enumerate(zip(track, samples, strict=True)):
        for b in bones:
            b.matrix_basis = rest[b.name].lerp(jump[b.name], row["weight"])
        bones["KnightRoot"].location = (0, 0, 0)
        bpy.context.view_layer.update()
        hits = surfaces(objects, bpy.context.evaluated_depsgraph_get())
        lost = {pair(*p) for p in SUPPORTS} - hits.keys()
        extra = hits.keys() - {pair(*p) for p in SUPPORTS + EXTRA}
        data.append(
            {
                "ms": round(row["seconds"] * 1000),
                **check_grips(hits, bones),
                "missing": sorted(lost),
                "extra": sorted(extra),
                "hits": hits,
            }
        )
        if lost or extra:
            print("Inspect", i, lost, extra, flush=True)
        scene.render.filepath = str(dest / f"{i:03}.png")
        bpy.ops.render.render(write_still=True)
    (dest / "contacts.json").write_text(json.dumps(data, indent=2))
    if any(row["missing"] or row["extra"] for row in data):
        raise ValueError("Review transition contacts")


if __name__ == "__main__":
    take, mode = sys.argv[sys.argv.index("--") + 1 :]
    out = folder(take).parents[1] / "scale-review" / take
    for piece in ("knight", "bishop", "rook"):
        path = out.parents[2] / "assets/characters" / piece / "scale.json"
        if take == json.loads(path.read_bytes())["take"]:
            raise ValueError("Use a new take")
    if mode == "check":
        for kind in ("preview", "glb"):
            run(out, kind, "check")
            if kind == "preview":
                check_idle(out)
    elif mode == "folds":
        data = {
            "before": folds(BASE / "preview.blend"),
            "after": folds(out / "preview.blend"),
        }
        with (out / "folds.json").open("x") as report:
            json.dump(data, report, indent=2)
    elif mode == "transition":
        transition(out)
    elif mode in ("views", "poses"):
        if mode == "views":
            render(BASE / "preview.blend", out / "before", True)
        render(out / "preview.blend", out / "blender", mode == "views")
    else:
        raise ValueError(mode)
