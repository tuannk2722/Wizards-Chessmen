"""Reopen mounted actions and inspect the evaluated surface, not control targets."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.motion import CLIPS
from check_knight_rig import EXTRA, SUPPORTS, pair, surfaces
from knight_review import folder
from pipeline.geometry.inspect_mesh import positions
from pipeline.sources import verify
from review_camera import review_camera

POSES = [
    [0, 6, 12, 19],
    [18, 31, 51, 66],
    [22, 28, 33, 43],
    [15, 26, 74, 83],
    [47, 50, 53, 64],
    [8, 15, 25, 36],
]


def check_hooves(scene, rig, objs, dest):
    """The four hooves share a mesh, so pairwise object tests miss crossings."""
    horse = objs["horse"]
    x, y, z = (positions(horse) * 1000).T
    mesh = horse.data
    mesh.calc_loop_triangles()
    triangles = np.empty(len(mesh.loop_triangles) * 3, np.int32)
    mesh.loop_triangles.foreach_get("vertices", triangles)
    triangles = triangles.reshape(-1, 3)
    # Partition in bind space. A hoof keeps its identity through the half-turn.
    parts = {}
    for side in (1, -1):
        for end in (-1, 1):
            mask = (z < 10) & (side * (x + 1.3) > 0) & (end * y > 0)
            ids = np.flatnonzero(mask)
            faces = triangles[mask[triangles].all(axis=1)]
            if not len(faces):
                raise ValueError("Empty hoof region")
            parts[side, end] = ids, np.searchsorted(ids, faces).tolist()

    def tree(points, side, end):
        ids, faces = parts[side, end]
        return BVHTree.FromPolygons(points[ids].tolist(), faces, all_triangles=True)

    report = {}
    for clip, start, last in [("K04_Kick", 0, None), ("K05_Rear", 41, 69)]:
        action = bpy.data.actions[clip]
        rig.animation_data.action = action
        frames = report[clip] = {}
        stop = last if last is not None else round(action.frame_range[1])
        for half in range(2 * start, 2 * stop + 1):
            scene.frame_set(half // 2, subframe=0.5 * (half % 2))
            deps = bpy.context.evaluated_depsgraph_get()
            p = positions(horse.evaluated_get(deps)) * 1000
            hits = frames[half / 2] = {}
            for name, end in (("fore", -1), ("hind", 1)):
                hits[name] = len(tree(p, 1, end).overlap(tree(p, -1, end)))
            if clip == "K04_Kick":
                shaft = BVHTree.FromObject(objs["knight_spear"], deps)
                skirt = BVHTree.FromObject(objs["knight_rider.fabric"], deps)
                hits["spear"] = len(shaft.overlap(skirt))
    (dest / "hooves.json").write_text(json.dumps(report, indent=2))
    if any(any(h.values()) for frames in report.values() for h in frames.values()):
        raise ValueError("Review hoof or spear intersections in hooves.json")


def run(out, level, mode):
    meta = json.loads(
        (out / (("preview" if level == "glb" else level) + ".json")).read_text()
    )
    if level == "glb":
        path = verify(out / "knight.glb", meta["glbSha256"])
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.render.fps = 30
        bpy.ops.import_scene.gltf(filepath=str(path), bone_heuristic="BLENDER")
    else:
        path = verify(out / (level + ".blend"), meta["blendSha256"])
        bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    (rig,) = [o for o in scene.objects if o.type == "ARMATURE"]
    rig.animation_data.use_nla = False
    # The glTF importer creates a hidden mesh for custom bone shapes.
    objs = {
        o.name: o
        for o in scene.objects
        if o.type == "MESH"
        and any(m.type == "ARMATURE" and m.object == rig for m in o.modifiers)
    }
    if len(objs) != 12 or set(bpy.data.actions.keys()) != set(CLIPS):
        raise ValueError((objs.keys(), bpy.data.actions.keys()))
    report = {}
    dest = out / (level + mode)
    dest.mkdir()
    cam = review_camera(scene, 540 if mode == "sequence" else 380, (0.86, 0.72, 0.50))
    scene.display.render_aa = "5"
    scene.display.shading.cavity_type = "BOTH"
    scene.display.shading.show_specular_highlight = False

    def render(name, axis, centre, size):
        cam.location = centre + Vector(axis).normalized() * 0.3
        cam.rotation_euler = (-Vector(axis)).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = size * 0.001
        scene.render.filepath = str(dest / (name + ".png"))
        bpy.ops.render.render(write_still=True)

    counter = 0
    for index, (clip, frames) in enumerate(zip(CLIPS, POSES)):
        rig.animation_data.action = bpy.data.actions[clip]
        if mode == "sequence":
            frames = range(round(rig.animation_data.action.frame_range[1]) + 1)
        report[clip] = {}
        for j, f in enumerate(frames):
            scene.frame_set(f)
            deps = bpy.context.evaluated_depsgraph_get()
            root = rig.pose.bones["KnightRoot"].head.copy()
            centre = root + Vector((0, 0, 0.044))
            side = (1, 0, 0.04)
            if mode == "sequence":
                axis = (
                    (-0.94, -0.44, 0.15) if index not in (0, 5) else (0.82, -0.58, 0.15)
                )
                if index == 2:
                    centre = Vector((0, -0.03, 0.046))
                render(f"{counter:04}", axis, centre, 155 if index == 2 else 116)
                counter += 1
                continue
            if mode == "poses":
                render(f"p{4 * index + j:02}", side, centre, 108)
                if j == 2:
                    for label, axis in {
                        "front": (0, -1, 0.05),
                        "back": (0, 1, 0.04),
                        "diagonal": (-1, -1, 0.2),
                        "right": (-1, 0, 0.04),
                        "left": (1, 0, 0.04),
                        "board": (0.5, -1, 1),
                    }.items():
                        render(f"{index}-{label}", axis, centre, 116)
                    for label, axis, bone, size in [
                        ("belt", (1, 1, 0.1), "Pelvis", 45),
                        ("grip", (-1, -1, 0.15), "Spear", 25),
                        ("shield", (-0.3, -1, 1), "Shield", 28),
                        ("feet", (0, -1, -0.6), "Saddle", 56),
                    ]:
                        focus = rig.pose.bones[bone].head.copy()
                        if label == "feet":
                            focus.z -= 0.012
                            objs["horse"].hide_render = True
                        # Keep the hands visible after the knight turns away.
                        root_rot = rig.pose.bones["KnightRoot"].matrix.to_quaternion()
                        render(f"{index}-{label}", root_rot @ Vector(axis), focus, size)
                        objs["horse"].hide_render = False
                for n, o in objs.items():
                    o.hide_render = n != "horse"
                render(f"h{4 * index + j:02}", side, centre - Vector((0, 0, 0.012)), 94)
                for o in objs.values():
                    o.hide_render = False
                continue
            found = surfaces(objs, deps)
            lost = {pair(*p) for p in SUPPORTS} - found.keys()
            extra = found.keys() - {pair(*p) for p in SUPPORTS + EXTRA}
            print(clip, f, "lost", lost, "extra", extra, flush=True)
            report[clip][f] = {
                "contacts": found,
                "lost": sorted(lost),
                "extra": sorted(extra),
                "bones": {
                    b.name: list(b.head * 1000)
                    for b in rig.pose.bones
                    if b.bone.use_deform
                },
                "floor": float(
                    positions(objs["horse"].evaluated_get(deps))[:, 2].min() * 1000
                ),
            }
            (dest / "report.json").write_text(json.dumps(report, indent=2))
    if mode == "check" and level == "preview":
        # Include the rider and equipment, even on approach and recovery.
        rig.animation_data.action = bpy.data.actions["K03_Fence_Jump"]
        clearance = []
        for step in range(169):
            scene.frame_set(step // 2, subframe=(step % 2) * 0.5)
            deps = bpy.context.evaluated_depsgraph_get()
            for n, obj in objs.items():
                p = positions(obj.evaluated_get(deps)) * 1000
                # Rail spans Z=8..10, posts extend to Z=12. Expand the
                # slab by .5 mm to include neighbouring surface samples.
                near = p[(np.abs(p[:, 1] + 30) <= 1.5) & (np.abs(p[:, 0]) <= 23.5)]
                if len(near):
                    clearance.append((float(near[:, 2].min()) - 12, step / 2, n))
        (dest / "rail.json").write_text(json.dumps(sorted(clearance), indent=2))
        if not clearance or min(clearance)[0] <= 0:
            raise ValueError("Review rail clearance")
        check_hooves(scene, rig, objs, dest)
    if mode == "check" and any(
        row["lost"] or row["extra"]
        for frames in report.values()
        for row in frames.values()
    ):
        raise ValueError("Review the contact pairs in report.json")


if __name__ == "__main__":
    take, level, mode = sys.argv[sys.argv.index("--") + 1 :]
    if level not in ("master", "preview", "glb") or mode not in (
        "poses",
        "check",
        "sequence",
    ):
        raise ValueError((level, mode))
    run(folder(take).parents[1] / "knight-motion" / take, level, mode)
