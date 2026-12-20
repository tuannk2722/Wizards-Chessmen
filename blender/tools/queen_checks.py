"""Checks shared by Queen studies using Front skin attributes and foot targets."""

import numpy as np
from characters.queen import gait, grip, standing
from mathutils import Vector
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.validation.bind import contacts
from runtime_queen import SOURCE, digest, evaluate


class SizeAudit:
    """Track the same skin samples in each pose, independent of camera and roll."""

    def __init__(self, scene):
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
        # Two times RMS radius of a narrow band. This is a relative size
        # indicator, not a circular fit or a bounding box in world coordinates.
        return 2 * np.sqrt(((points - points.mean(0)) ** 2).sum() / len(points))

    def edges(self, points):
        a, b = self.web.T
        return np.linalg.norm(points[a] - points[b], axis=1)

    def sample(self, frame, points, matrices):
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


def measure(scene, tag, targets, clips, interaction=None):
    bones = scene.objects["ARM_Queen"].pose.bones
    rows, samples, flags, clashes = [], [], {}, {}
    faces = {}
    for n in standing.PARTS:
        mesh = scene.objects[n].data
        mesh.calc_loop_triangles()
        faces[n] = values(mesh.loop_triangles, "vertices", 3)
    anchors = {}
    drift = 0
    for f, feet in enumerate(targets):
        scene.frame_set(f)
        pts = evaluate(scene, standing.PARTS)
        rows.append({n: [p.min(0), p.max(0)] for n, p in pts.items()})
        if f == 0:
            x, _, z = pts["Body"].T
            soles = {s: (x * sign > 0) & (z < 1) for s, sign in gait.SIDES.items()}
            # Crop only for the expensive Master collision checks. Keep triangles
            # crossing the boundary and use rest membership as the figure turns.
            lower = {}
            for n in ("Body", *standing.CLOTH):
                tri = faces[n]
                ids, idx = np.unique(
                    tri[(pts[n][:, 2][tri] < 43).any(axis=1)], return_inverse=True
                )
                lower[n] = (ids, idx.reshape(-1, 3))
        sample = {"hem": float(pts["Skirt"][:, 2].min())}
        if sample["hem"] < -0.001 or min(v[2] for v in feet.values()) > 1e-5:
            raise ValueError(("Ground", f, sample))
        if any(f == start for start, _ in clips.values()):
            anchors.clear()
        for side, (ankle, shoe, lift) in feet.items():
            bone = bones["Foot_" + side]
            actual = bone.head * 1000
            rot = (
                bone.matrix.to_quaternion()
                @ bone.bone.matrix_local.to_quaternion().inverted()
            )
            aim = Vector((0, -9.09, -5))
            err = max(
                (actual - ankle).length,
                (actual + rot @ aim - ankle - shoe @ aim).length,
            )
            ground = float(pts["Body"][soles[side], 2].min())
            sample[side] = [ground, lift, err]
            # Lock all sole points while the entire foot is supporting weight.
            # The toe and heel rolls intentionally move the other end of the shoe.
            if lift < 1e-5 and abs((shoe @ aim).z - aim.z) < 1e-4:
                sole = pts["Body"][soles[side]]
                delta = np.linalg.norm(sole - anchors.setdefault(side, sole), axis=1)
                drift = max(drift, float(delta.max()))
            else:
                anchors.pop(side, None)
            if (
                err > 0.01
                or abs(ground - lift) > 0.12
                or ground < -0.015
                or drift > 0.005
            ):
                raise ValueError((f, side, sample, actual, ankle))
        samples.append(sample)
        if interaction:
            interaction.sample(f, pts, faces, rows[-1])
        if tag == "Master" and interaction:
            # Check the complete Master on key poses. The prop, planted feet,
            # skin and joint tolerances are still checked on every frame.
            if f not in interaction.full_checks:
                continue
            check, checked_faces = pts, faces
        elif tag == "Master":
            check = {n: pts[n][ids] for n, (ids, _) in lower.items()}
            checked_faces = {n: tri for n, (_, tri) in lower.items()}
        else:
            check, checked_faces = pts, faces
        hits = contacts(check, checked_faces)
        if interaction:
            interaction.check_layers(f, hits, checked_faces)
        if hits:
            flags[f] = {k: len(v) for k, v in hits.items()}
            for pair, pairs in hits.items():
                if not pair.startswith("Body/"):
                    continue
                h = check["Body"][
                    checked_faces["Body"][np.asarray(pairs)[:, 0]], 2
                ].mean(axis=1)
                if h.min() < 38:
                    clashes.setdefault(f, {})[pair] = float(h.min())
        if f % 30 == 0:
            print(tag, f, sample, flush=True)
    if clashes:
        raise ValueError(("Lower body exposed", clashes))
    return rows, {
        "clips": clips,
        "source": digest(SOURCE),
        "flags": flags,
        "feet": samples,
        "clashes": clashes,
        "flatSlipMm": drift,
    }
