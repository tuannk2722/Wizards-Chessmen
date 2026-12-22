"""Build and round-trip the 3C interaction lab, without publishing game assets."""

import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen import grip
from export_motion import export_motion
from props.throne import attach_throne
from queen_checks import SizeAudit
from runtime_queen import (
    REPORTS,
    SOURCE,
    digest,
    evaluate,
    prepare_rig,
    standing,
    study_output,
)

OUT = REPORTS / "queen-grip"


def order_ball(mesh, tag):
    """Reproduce the approved UV sphere face order without touching vertex data."""
    import bmesh

    # Blender's UV sphere builder can start each meridian at a different
    # latitude across processes. Store the original traversal in ring numbers
    # (north to south, 1..12). The two approved exports used different starts.
    rings = (4, 11, 1, 8, 5, 12, 2, 9, 6, 3, 10, 7)
    starts = {
        "20": (
            4,
            2,
            11,
            3,
            12,
            4,
            3,
            5,
            4,
            6,
            5,
            7,
            6,
            8,
            7,
            9,
            1,
            10,
            2,
            11,
            3,
            12,
            4,
            3,
        ),
        "Master": (
            5,
            10,
            2,
            11,
            3,
            12,
            4,
            3,
            5,
            4,
            6,
            5,
            7,
            6,
            8,
            7,
            9,
            1,
            10,
            2,
            11,
            3,
            12,
            4,
        ),
    }[tag]
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        faces = list(bm.faces)
        if len(faces) != len(starts) * len(rings):
            raise ValueError("Unexpected sphere resolution")
        rank = {}
        for sector, first in enumerate(starts):
            offset = sector * len(rings)
            band = faces[offset : offset + len(rings)]
            by_height = sorted(band, key=lambda f: -f.calc_center_median().z)
            for latitude, face in enumerate(by_height, 1):
                rank[face] = offset + (
                    rings.index(latitude) - rings.index(first)
                ) % len(rings)
        bm.faces.sort(key=rank.__getitem__)
        bm.to_mesh(mesh)
    finally:
        bm.free()


def objects(scene, tag):
    attach_throne(scene)
    root = scene.objects["ThroneRoot"]
    items = {"Throne": root}
    for name, (_, dims, _) in grip.PROPS.items():
        if dims is None:
            continue
        if name == "Ball":
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=24, ring_count=12)
            order_ball(bpy.context.object.data, tag)
        elif name in ("Rod", "Handle"):
            bpy.ops.mesh.primitive_cylinder_add(
                radius=0.5, depth=1, vertices=32, rotation=(1.570796327, 0, 0)
            )
            bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
        else:
            bpy.ops.mesh.primitive_cube_add(size=1)
        obj = bpy.context.object
        obj.name = name
        obj.dimensions = Vector(dims) * 0.001
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        obj.rotation_mode = "QUATERNION"
        obj.rotation_quaternion = grip.orientation(name)
        items[name] = obj
    return items


def build(scene, rig, tag, out):
    grip.share_twist(rig)
    items = objects(scene, tag)
    clips = {"Hands": [0, grip.STUDY]}
    f = grip.STUDY + 1
    for name in grip.PROPS:
        clips[name] = [f, f + grip.LENGTH]
        f += grip.LENGTH + 1
    scene.frame_end = f - 1
    for i, name in enumerate(grip.POSES, 1):
        scene.timeline_markers.new(name, frame=i * grip.STEP)
    for name, (start, end) in clips.items():
        scene.timeline_markers.new(name, frame=start)
        prop = None if name == "Hands" else name
        for f in range(start, end + 1):
            t = f - start
            if t in (0, end - start) or 58 <= t <= 79:
                for n, obj in items.items():
                    if n != prop:
                        p = Vector((0, 0, -200))
                    elif n == "Throne":
                        p = Vector((0, -40, 0))
                    else:
                        p = grip.placement(n, t)
                    grip.key(obj, "location", p * 0.001, f)
            sockets = {
                s: scene.objects["Grip_" + s].location * 1000
                + items["Throne"].location * 1000
                for s in grip.SIDES
            }
            grip.animate(rig, prop, t, f, sockets)
    rig.animation_data.action.name = "AN_Queen_Hands"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (tag + "-grip.blend")))
    return clips


def run(tag):
    with study_output(OUT, tag, "grip") as out:
        rebuild(tag, out)


def rebuild(tag, out):
    scene, rig = prepare_rig(tag, out)
    clips = build(scene, rig, tag, out)
    export(scene, tag, clips, out)


class GraspAudit:
    """Measure the active hand against the rigid surface in object space (mm)."""

    def __init__(self, scene):
        import numpy as np

        body = scene.objects["Body"]
        regions = {"Hand": []}
        digits = ("Thumb", *grip.DIGITS)
        regions.update({digit: [] for digit in digits})
        regions.update({"ThumbPad": [], "IndexPad": []})
        groups = {g.index: g.name for g in body.vertex_groups}
        for v in body.data.vertices:
            name = groups[max(v.groups, key=lambda g: g.weight).group]
            if not name.endswith("_L"):
                continue
            part = name.split("_")[0]
            if part in ("Hand", *digits):
                regions[part].append(v.index)
                if part in ("Thumb", "Index") and "_03_" in name:
                    regions[part + "Pad"].append(v.index)
        self.regions = {key: np.array(ids) for key, ids in regions.items()}
        self.frames = {}

    def sample(self, name, frame, body, matrix):
        import numpy as np

        half = np.array(grip.PROPS[name][1]) / 2
        center = np.array(matrix.translation) * 1000
        rotation = np.array(matrix.to_3x3())
        gaps = {}
        pads = []
        for region, ids in self.regions.items():
            local = (body[ids] - center) @ rotation
            if name == "Ball":
                d = np.linalg.norm(local, axis=1) - half[0]
            elif name == "Box":
                d = (np.abs(local) - half).max(axis=1)
            else:
                d = np.maximum(
                    np.hypot(local[:, 0], local[:, 2]) - half[0],
                    np.abs(local[:, 1]) - half[1],
                )
            closest = d.argmin()
            gaps[region] = round(float(d[closest]), 4)
            if region in ("ThumbPad", "IndexPad"):
                pads.append(local[closest])
        row = {"gapsMm": gaps}
        if name != "Rod":
            a, b = pads
            norm = np.linalg.norm(a) * np.linalg.norm(b)
            row["padCosine"] = round(float(a @ b / norm), 4) if norm else 0
            if name == "Box":
                row["padXmm"] = [round(float(p[0]), 4) for p in pads]
        self.frames[frame] = row


def export(scene, tag, clips, out):
    from pipeline.geometry.inspect_mesh import positions, triangle_indices
    from pipeline.validation.bind import contacts

    props = (
        "ThroneRoot",
        "ThroneMesh",
        "Grip_L",
        "Grip_R",
        *(n for n in grip.PROPS if n != "Throne"),
    )
    rows = []
    bones = scene.objects["ARM_Queen"].pose.bones
    sizes = SizeAudit(scene)
    grasp = GraspAudit(scene)
    flags = {}
    prop_contacts = {}
    meshes = {n: triangle_indices(scene.objects[n].data) for n in standing.PARTS}
    for name, (start, end) in clips.items():
        print(tag, name, flush=True)
        prop = (
            None
            if name == "Hands"
            else scene.objects["ThroneMesh" if name == "Throne" else name]
        )
        if prop is not None:
            meshes["Probe"] = triangle_indices(prop.data)
        previous = {}
        for f in range(start, end + 1):
            scene.frame_set(f)
            t = f - start
            pts = evaluate(scene, standing.PARTS)
            row = {n: [p.min(0), p.max(0)] for n, p in pts.items()}
            row.update({n: scene.objects[n].matrix_world.copy() for n in props})
            rows.append(row)
            sizes.sample(f, pts["Body"], (row[n] for n in props))
            if name in ("Ball", "Box", "Rod"):
                grasp.sample(name, f, pts["Body"], row[name])
            for side in grip.SIDES:
                wrist = bones["Hand_" + side].head.copy()
                if t == 0:
                    previous[side] = wrist
                if t == end - start and (previous[side] - wrist).length > 0.00001:
                    raise ValueError(("Loop", name, side))
                if (
                    name != "Hands"
                    and 58 <= t <= 79
                    and (side == "L" or name in ("Throne", "Block"))
                ):
                    socket = row["Grip_" + side].translation * 1000
                    aim, _ = grip.target(name, t, grip.SIDES[side], socket)
                    if (wrist * 1000 - aim).length > 0.02:
                        raise ValueError(("Slip", name, f, wrist * 1000, aim))
            if tag == "20" and (t % 4 == 0 or 38 <= t <= 93):
                if prop is not None:
                    pts["Probe"] = positions(prop) * 1000
                hits = contacts(pts, meshes)
                if "Probe" in pts:
                    pairs = {k: len(v) for k, v in hits.items() if k.endswith("/Probe")}
                    if pairs:
                        prop_contacts[f] = pairs
                if hits:
                    flags[f] = {k: len(v) for k, v in hits.items()}
    stem = tag + "-grip"
    sha = export_motion(scene, rows, None, out, stem, props=props)
    report = {
        "clips": clips,
        "poses": list(grip.POSES),
        "step": grip.STEP,
        "source": digest(SOURCE),
        "sha": sha,
        "flags": flags,
        "sizes": sizes.report(),
        "grasp": grasp.frames,
        "contacts": prop_contacts,
    }
    (out / (stem + ".json")).write_text(json.dumps(report), encoding="utf8")


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if not args or set(args) - {"20", "Master"}:
        raise ValueError("Expected 20 and/or Master")
    for tag in args:
        run(tag)
