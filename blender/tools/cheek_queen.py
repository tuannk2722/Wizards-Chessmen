"""5C. Disposable seated acting study on the approved Queen rig, using 3B controls."""

import json
import sys
from math import degrees
from pathlib import Path
from time import perf_counter

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.path[:0] = [str(path) for path in Path(__file__).resolve().parents[:2]]
from characters.queen import cheek, standing
from export_motion import export_motion
from motion_queen import digest, evaluate, open_scene
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.sources import ROOT
from props.throne import THRONE, attach_throne
from runtime_queen import SOURCE, prepare_rig

OUT = ROOT / "artifacts/stage5/cheek"
PARTS = (*standing.PARTS, "ThroneMesh")


def hand_masks(bones, points, side):
    """Follow the same skin samples through every pose. Units are rest-space mm."""

    def joint(name):
        return np.asarray(bones[name + "_" + side].head_local) * 1000

    sign = 1 if side == "L" else -1
    wrist = joint("Hand")
    index, little = joint("Index_01"), joint("Little_01")
    axis = (index + little) / 2 - wrist
    length = np.linalg.norm(axis)
    normal = sign * np.cross(little - index, axis)
    normal /= np.linalg.norm(normal)
    width = np.cross(axis / length, normal)
    delta = points - wrist
    along = delta @ (axis / length)
    hand = (sign * points[:, 0] > 15) & (points[:, 2] < 46) & (along >= 0)
    # Exclude the wrist crease, digits and dorsal surface. The palm normal
    # points towards the curled fingers on the mirrored Front hands.
    palm = (
        hand
        & (along >= 0.12 * length)
        & (along <= length)
        & (abs(delta @ width) < 0.55 * np.linalg.norm(little - index))
        & (delta @ normal > 0.15)
    )
    return hand, palm, hand & (along > length)


def surface(points, triangles, region):
    faces = triangles[region[triangles].any(1)]
    ids, mapping = np.unique(faces.ravel(), return_inverse=True)
    return BVHTree.FromPolygons(
        points[ids].tolist(), mapping.reshape(-1, 3).tolist(), all_triangles=True
    )


def hand_pose(rig, side):
    sign = 1 if side == "L" else -1
    bones = rig.pose.bones
    wrist, index, little = [
        bones[n + "_" + side].head for n in ("Hand", "Index_01", "Little_01")
    ]
    normal = sign * (little - index).cross((little + index) * 0.5 - wrist).normalized()
    toward = (bones["Head"].head - wrist).normalized()

    center = (index + little) * 0.5
    head = bones["Head"]
    in_face = head.bone.matrix_local @ head.matrix.inverted() @ center
    return {
        "facing": normal.dot(toward),
        "outward": sign * normal.x,
        "tilt": degrees((center - wrist).angle(Vector((0, 0, 1)))),
        "sideMm": sign * in_face.x * 1000,
    }


def digit_samples(bones, points, hand, side):
    # Group skin in bind space by the closest phalanx, independently per LOD.
    names = ("Thumb", "Index", "Middle", "Ring", "Little")
    joints = [bones[f"{name}_0{i}_{side}"] for name in names for i in (1, 2, 3)]
    centers = np.array([b.head_local.lerp(b.tail_local, 0.55) * 1000 for b in joints])
    ids = np.flatnonzero(hand)
    nearest = np.argmin(((points[ids, None, :] - centers) ** 2).sum(2), axis=1)
    thumb = np.zeros_like(hand)
    thumb[ids[nearest < 3]] = True
    tips = {name: ids[nearest == i * 3 + 2] for i, name in enumerate(names)}
    return tips, thumb


def scan(points, rest, faces, rig, side, masks):
    hand, palm, _ = masks[side]
    sign = 1 if side == "L" else -1
    x, y, z = rest["Body"].T

    def region(mask):
        return surface(points["Body"], faces["Body"], mask)

    cheek_surface = region((z > 72) & (z < 83) & (sign * x > 2.6) & (y < -2))
    sleeve = "Sleeve_" + side
    elbow = surface(
        points[sleeve],
        faces[sleeve],
        (rest[sleeve][:, 2] >= 53) & (rest[sleeve][:, 2] <= 61),
    )
    other = region(masks["R" if side == "L" else "L"][0])

    def mesh(n):
        return BVHTree.FromPolygons(
            points[n].tolist(), faces[n].tolist(), all_triangles=True
        )

    digits, _ = digit_samples(rig.data.bones, rest["Body"], hand, side)
    return {
        **hand_pose(rig, side),
        "tipGapsMm": {
            n: min(cheek_surface.find_nearest(p)[3] for p in points["Body"][ids])
            for n, ids in digits.items()
        },
        "handGap": min(cheek_surface.find_nearest(v)[3] for v in points["Body"][hand]),
        "palmPairs": len(region(palm).overlap(cheek_surface)),
        "veilPairs": len(region(hand).overlap(mesh("Veil"))),
        "elbowRail": len(elbow.overlap(mesh("ThroneMesh"))),
        "elbowHand": len(elbow.overlap(other)),
        "lap": len(other.overlap(mesh("Skirt"))),
    }


def verify(clip, contacts):
    for f in cheek.HOLD:
        row = contacts[f]
        braced = (
            row["elbowHand"]
            if clip.startswith("Lewis")
            else row["elbowRail"] and row["lap"]
        )
        if (
            row["facing"] < 0.9
            or not row["palmPairs"]
            or row["tilt"] > 25
            or row["sideMm"] < 4
            or max(row["tipGapsMm"].values()) > 0.4
            or not braced
        ):
            raise ValueError(("Invalid cheek support", clip, f, row))
    for f in (62, 125):
        if contacts[f]["handGap"] < 0.5:
            raise ValueError(("Hand did not release", clip, f, contacts[f]))


def measure(scene):
    rows, morphs, contacts = [], [], {}
    rest = {n: positions(scene.objects[n]) * 1000 for n in PARTS}
    faces = {n: triangle_indices(scene.objects[n].data) for n in PARTS}
    rig = scene.objects["ARM_Queen"]
    masks = {s: hand_masks(rig.data.bones, rest["Body"], s) for s in "LR"}
    for clip, (start, end) in cheek.CLIPS.items():
        contacts[clip] = {}
        for frame in range(start, end + 1):
            f = frame - start
            scene.frame_set(frame)
            pose = hand_pose(rig, clip[-1])
            if 23 <= f <= 165 and pose["outward"] > 0.1:
                raise ValueError(("Palm turned away", clip, f, pose))
            points = evaluate(scene, PARTS)
            if frame == 0:
                first = points
            if f == 0 or f == cheek.LAST:
                for n in PARTS:
                    np.testing.assert_allclose(points[n], first[n], atol=0.001, rtol=0)
            if f == cheek.HOLD[0]:
                hold = points
            if cheek.HOLD[0] < f <= cheek.HOLD[1]:
                for n in PARTS:
                    np.testing.assert_allclose(points[n], hold[n], atol=0.001, rtol=0)
            np.testing.assert_array_equal(points["ThroneMesh"], rest["ThroneMesh"])
            rows.append(
                {n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in points.items()}
            )
            morphs.append(
                {
                    n: [k.value for k in list(keys.key_blocks)[1:]]
                    for n in PARTS
                    if (keys := scene.objects[n].data.shape_keys)
                }
            )
            if f in (
                0,
                48,
                62,
                66,
                69,
                72,
                76,
                80,
                *cheek.HOLD,
                110,
                114,
                119,
                125,
                135,
                180,
            ):
                contacts[clip][f] = scan(points, rest, faces, rig, clip[-1], masks)
        print(clip, contacts[clip][82], flush=True)
        verify(clip, contacts[clip])
    return rows, morphs, contacts


def build(tag):
    start = perf_counter()
    scene, _rig = prepare_rig(tag, OUT / "base")
    attach_throne(scene)
    ready = perf_counter()
    cheek.animate(scene)
    standing.preview_settings()
    keyed = perf_counter()
    path = OUT / f"{tag}.blend"
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    scene = open_scene(path)
    rows, morphs, contacts = measure(scene)
    measured = perf_counter()
    sha = export_motion(scene, rows, morphs, OUT, tag)
    report = {
        "source": digest(SOURCE),
        "throne": digest(THRONE),
        "blend": digest(path),
        "sha": sha,
        "fps": 30,
        "frames": rows,
        "sections": cheek.BEATS,
        "clips": cheek.CLIPS,
        "contacts": contacts,
        "seconds": {
            "setup": ready - start,
            "keys": keyed - ready,
            "verify": measured - keyed,
            "export": perf_counter() - measured,
        },
    }
    (OUT / (tag + ".json")).write_text(
        json.dumps(report, ensure_ascii=False), encoding="utf8"
    )
    print(tag, report["seconds"], flush=True)


if __name__ == "__main__":
    for tag in sys.argv[sys.argv.index("--") + 1 :]:
        build(tag)
