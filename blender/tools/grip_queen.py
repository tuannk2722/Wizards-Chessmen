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
from characters.queen import grip, master
from export_motion import export_motion
from runtime_queen import (
    APPROVED,
    REPORTS,
    SOURCE,
    attach_throne,
    bind,
    digest,
    evaluate,
    geometry,
    open_scene,
    prepare,
    standing,
    verify,
)

OUT = REPORTS / "queen-grip"


def objects(scene):
    attach_throne(scene)
    root = scene.objects["ThroneRoot"]
    items = {"Throne": root}
    for name, (_, dims, _) in grip.PROPS.items():
        if dims is None:
            continue
        if name == "Ball":
            bpy.ops.mesh.primitive_uv_sphere_add(radius=0.5, segments=24, ring_count=12)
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


def build(scene, rig, tag):
    bpy.ops.object.mode_set(mode="OBJECT")
    master.extend(rig)
    grip.share_twist(rig)
    items = objects(scene)
    scene.render.fps = 30
    scene.frame_start = 0
    scene.timeline_markers.clear()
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
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / (tag + "-grip.blend")))
    return clips


def run(tag):
    OUT.mkdir(parents=True, exist_ok=True)
    if tag == "20":
        lock = json.loads((SOURCE.parent / "runtime.json").read_text())
        path, report = prepare(20, OUT)
        if report["triangles"] != lock["triangles"]:
            raise ValueError("Unexpected reduction")
        verify(OUT / "normal.png", lock["sha256"]["normal.png"])
        scene = open_scene(path)
        rig = scene.objects["ARM_Queen"]
    else:
        scene = open_scene(SOURCE)
        if geometry(scene) != APPROVED:
            raise ValueError("Wrong bind")
        rig = bind(scene)
    clips = build(scene, rig, tag)
    export(scene, tag, clips)


class SizeAudit:
    """Track the same skin samples in each pose, independent of camera and roll."""

    def __init__(self, scene):
        import numpy as np
        from pipeline.geometry.inspect_mesh import positions, values

        obj = scene.objects["Body"]
        rest = positions(obj) * 1000
        mesh = obj.data
        digit, arc = np.empty((2, len(rest)), np.float32)
        for name, data in zip(("Digit", "Arc"), (digit, arc), strict=True):
            mesh.attributes[name].data.foreach_get("value", data)
        self.bands = {}
        self.joints = []
        bones = scene.objects["ARM_Queen"].pose.bones
        for side, sign in grip.SIDES.items():
            for segment in ("UpperArm", "Forearm", "Hand"):
                bone = bones[f"{segment}_{side}"]
                self.joints.append((bone, bone.bone.length))
            for j, label in enumerate(("Thumb", *grip.DIGITS), 1):
                mask = (digit == j) & (rest[:, 0] * sign > 0)
                for k, (lo, hi) in enumerate(((0.54, 0.66), (0.72, 0.84))):
                    idx = np.flatnonzero(mask & (arc >= lo - 1e-5) & (arc < hi))
                    if len(idx) < 4:
                        raise ValueError(("Missing digit section", side, label, k))
                    self.bands[f"{label}_{side}_{k}"] = (idx, self.width(rest[idx]))
                for k in range(1, 4):
                    bone = bones[f"{label}_{k:02d}_{side}"]
                    self.joints.append((bone, bone.bone.length))
        edges = values(mesh.edges, "vertices", 2)
        self.web = edges[((digit == 1) & (arc < 0.6))[edges].any(axis=1)]
        self.lengths = self.edges(rest)
        self.max_segment_mm = 0
        self.max_scale_error = 0
        self.results = {}

    @staticmethod
    def width(points):
        import numpy as np

        # Two times RMS radius of a narrow band. This is a relative size
        # indicator, not a circular fit or a bounding box in world coordinates.
        return 2 * np.sqrt(((points - points.mean(0)) ** 2).sum() / len(points))

    def edges(self, points):
        import numpy as np

        a, b = self.web.T
        return np.linalg.norm(points[a] - points[b], axis=1)

    def sample(self, frame, points, matrices):
        import numpy as np

        change = max(
            abs((bone.tail - bone.head).length - base) for bone, base in self.joints
        )
        self.max_segment_mm = max(self.max_segment_mm, 1000 * change)
        scale = max(abs(x - 1) for m in matrices for x in m.to_scale())
        self.max_scale_error = max(self.max_scale_error, scale)
        if self.max_segment_mm > 0.001 or scale > 1e-5:
            raise ValueError(("Unexpected resize", frame, self.max_segment_mm, scale))
        ratios = {
            name: round(float(self.width(points[idx]) / base), 5)
            for name, (idx, base) in self.bands.items()
        }
        web = self.edges(points) / self.lengths
        self.results[frame] = {
            "widthRatio": ratios,
            "thumbEdgeRatio": [
                round(float(v), 4) for v in np.percentile(web, [5, 50, 95])
            ],
        }

    def report(self):
        return {
            "maxSegmentDeltaMm": self.max_segment_mm,
            "maxPropScaleError": self.max_scale_error,
            "frames": self.results,
        }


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


def export(scene, tag, clips):
    from pipeline.geometry.inspect_mesh import positions, values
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
    meshes = {}
    for n in standing.PARTS:
        mesh = scene.objects[n].data
        mesh.calc_loop_triangles()
        meshes[n] = values(mesh.loop_triangles, "vertices", 3)
    for name, (start, end) in clips.items():
        print(tag, name, flush=True)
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
                if name != "Hands":
                    prop = scene.objects["ThroneMesh" if name == "Throne" else name]
                    prop.data.calc_loop_triangles()
                    faces = values(prop.data.loop_triangles, "vertices", 3)
                    xyz = positions(prop) * 1000
                    # Record contacts with rigid probes separately from cloth layering.
                    pts["Probe"] = xyz
                    meshes["Probe"] = faces
                hits = contacts(pts, meshes)
                if "Probe" in pts:
                    pairs = {k: len(v) for k, v in hits.items() if k.endswith("/Probe")}
                    if pairs:
                        prop_contacts[f] = pairs
                if hits:
                    flags[f] = {k: len(v) for k, v in hits.items()}
    stem = tag + "-grip"
    sha = export_motion(scene, rows, None, OUT, stem, props=props)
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
    (OUT / (stem + ".json")).write_text(json.dumps(report), encoding="utf8")


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if not args or set(args) - {"20", "Master"}:
        raise ValueError("Expected 20 and/or Master")
    for tag in args:
        run(tag)
