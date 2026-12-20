"""Rebuild the 3E lab from Front and the approved rigid throne."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.queen import grip, lift
from export_motion import export_motion
from pipeline.geometry.inspect_mesh import positions, values
from queen_checks import SizeAudit, measure
from runtime_queen import (
    REPORTS,
    THRONE,
    attach_throne,
    digest,
    prepare_rig,
    study_output,
)

OUT = REPORTS / "queen-lift"
PROPS = ("ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R")


def build(tag, out):
    scene, rig = prepare_rig(tag, out)
    grip.share_twist(rig)
    attach_throne(scene)
    throne = scene.objects["ThroneRoot"]
    throne.rotation_mode = "QUATERNION"
    sockets = {s: scene.objects["Grip_" + s].location * 1000 for s in grip.SIDES}
    scene.frame_end = max(end for _, end in lift.CLIPS.values())
    targets = []
    for name, (start, end) in lift.CLIPS.items():
        scene.timeline_markers.new(name, frame=start)
        for t, label in lift.PHASES.items():
            scene.timeline_markers.new(name + "_" + label, frame=start + t)
        for f in range(start, end + 1):
            targets.append(lift.pose(rig, throne, sockets, name, f - start, f))
    rig.animation_data.action.name = "AN_Queen_Carry"
    throne.animation_data.action.name = "AN_Throne_Carry"
    scene.frame_set(0)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / (tag + "-lift.blend")))
    return scene, targets


class CarryAudit:
    """Measure evaluated skin against the actual backrest, in millimetres."""

    def __init__(self, scene):
        self.scene = scene
        self.sizes = SizeAudit(scene)
        self.bones = scene.objects["ARM_Queen"].pose.bones
        self.full_checks = {
            start + t
            for start, _ in lift.CLIPS.values()
            for t in (0, 39, 60, 74, 86, 100, 120, 144, 158, 178, 200, 212, 240)
        }
        mesh = scene.objects["ThroneMesh"].data
        mesh.calc_loop_triangles()
        self.tri = values(mesh.loop_triangles, "vertices", 3)
        self.throne, self.clearance, self.contact = [], [], {}
        self.slip = 0
        self.errors = []
        self.axilla_frames = []
        self.rest = positions(scene.objects["Body"]) * 1000

    def check_layers(self, f, hits, faces):
        for name in ("Veil", "Sleeve_L", "Sleeve_R", "Skirt", "Fold", "Drape"):
            if name in hits:
                self.errors.append(("Self intersection", name, f))
        if "Body" in hits:
            # The compressed elbow and finger webs share the approved 3C
            # weights. Check both triangles in bind space, even during turns.
            tri = faces["Body"][np.asarray(hits["Body"])]
            centers = self.rest[tri].mean(axis=2)
            x, y, z = centers.reshape(-1, 3).T
            # At peak flexion the upper arm closes against the torso.
            # Limit that contact to the front axillary fold in the bind.
            axilla = (
                (np.abs(x) > 11)
                & (np.abs(x) < 14)
                & (y > -4)
                & (y < 0)
                & (z > 61)
                & (z < 65)
            )
            t = f % (lift.CLIPS["LiftLeft"][1] + 1)
            if axilla.any() and 74 <= t <= 168:
                self.axilla_frames.append(f)
            else:
                axilla[:] = False
            outside = ~axilla & ((np.abs(x) < 14) | (z > 55) | (z < 31))
            if outside.any():
                self.errors.append(
                    ("Body outside arms", f, centers.reshape(-1, 3)[outside][0])
                )

    def sample(self, f, pts, faces, row):
        t = f % (lift.CLIPS["LiftLeft"][1] + 1)
        row.update({n: self.scene.objects[n].matrix_world.copy() for n in PROPS})
        self.sizes.sample(f, pts["Body"], (row[n] for n in PROPS))
        root = row["ThroneRoot"]
        self.throne.append([*(root.translation * 1000), *root.to_quaternion()])
        xyz = positions(self.scene.objects["ThroneMesh"]) * 1000
        ground = float(xyz[:, 2].min())
        self.clearance.append(ground)
        if (
            ground < -0.001
            or ((t <= 62 or t >= 178) and abs(ground) > 0.001)
            or (86 <= t <= 158 and ground < 7)
        ):
            self.errors.append(("Base", f, ground))
        held = lift.LOCK[0] <= t <= lift.LOCK[1]
        if held:
            for side, sign in grip.SIDES.items():
                socket = self.scene.objects["Grip_" + side].location * 1000
                target, q = grip.target("Throne", 60, sign, socket)
                hand = self.bones["Hand_" + side]
                delta = root.inverted() @ hand.matrix
                self.slip = max(self.slip, (delta.translation * 1000 - target).length)
                rotation = (delta @ hand.bone.matrix_local.inverted()).to_quaternion()
                if abs(rotation.dot(q)) < 0.999999 or self.slip > 0.02:
                    raise ValueError(("Wrist", side, f, self.slip, rotation, q))
        # Cull triangles wholly behind the backrest before building the BVH.
        # Keep all straddlers, even if no vertex lies inside the prop.
        axis = np.asarray(root.col[1][:3], dtype=np.float32)
        limit = (xyz @ axis).max() + 0.01
        prop = BVHTree.FromPolygons(xyz.tolist(), self.tri.tolist(), all_triangles=True)
        sides = {}
        for name, p in pts.items():
            front = p @ axis <= limit
            if not front.any():
                continue
            tri = faces[name]
            ids, idx = np.unique(tri[front[tri].any(axis=1)], return_inverse=True)
            tri = idx.reshape(-1, 3)
            tree = BVHTree.FromPolygons(
                p[ids].tolist(), tri.tolist(), all_triangles=True
            )
            hits = tree.overlap(prop)
            if not hits:
                continue
            centers = p[ids[tri[np.asarray(hits)[:, 0]]]].mean(axis=1)
            if name != "Body" or t < 37 or t > 213:
                self.errors.append((name, f, len(hits)))
                continue
            distances = np.array(
                [
                    np.linalg.norm(
                        centers - np.array(row["Grip_" + s].translation) * 1000, axis=1
                    )
                    for s in grip.SIDES
                ]
            )
            if distances.min(axis=0).max() > 10:
                self.errors.append(("Outside hands", f))
            sides = {
                s: int((distances[j] < 10).sum()) for j, s in enumerate(grip.SIDES)
            }
        if held and not all(sides.get(s) for s in grip.SIDES):
            self.errors.append(("Lost contact", f, sides))
        if sides:
            self.contact[f] = sides


def run(tag):
    with study_output(OUT, tag, "lift") as out:
        rebuild(tag, out)


def rebuild(tag, out):
    scene, targets = build(tag, out)
    audit = CarryAudit(scene)
    rows, report = measure(scene, tag, targets, lift.CLIPS, audit)
    if audit.errors:
        raise ValueError(("Carry contacts", len(audit.errors), audit.errors[:20]))
    stem = tag + "-lift"
    report.update(
        throneSource=digest(THRONE),
        sizes=audit.sizes.report(),
        throne=audit.throne,
        clearanceMm=audit.clearance,
        contacts=audit.contact,
        axillaFrames=audit.axilla_frames,
        maxSlipMm=audit.slip,
    )
    report["sha"] = export_motion(scene, rows, None, out, stem, props=PROPS)
    (out / (stem + ".json")).write_text(json.dumps(report), encoding="utf8")


if __name__ == "__main__":
    tag = sys.argv[-1]
    if tag not in ("20", "Master"):
        raise ValueError("Expected 20 or Master")
    run(tag)
