"""5C QA. Inspect both hands and their supports on each seated Front study."""

import argparse
import json
import sys
from math import cos, radians, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from cheek_queen import (
    OUT,
    PARTS,
    cheek,
    digit_samples,
    evaluate,
    hand_masks,
    open_scene,
    positions,
    surface,
    triangle_indices,
)
from pipeline.validation.bind import contacts
from review_camera import review_camera

BODY = "Body"


def render(scene, tag, folder):
    cam = review_camera(scene, 384, (0.88, 0.71, 0.46))
    bones = scene.objects["ARM_Queen"].pose.bones

    def shot(deg, mode):
        for name in PARTS:
            scene.objects[name].hide_render = (
                mode in ("bare", "arm")
                and name not in (BODY, "Crown")
                or mode == "unveiled"
                and name == "Veil"
                or mode in ("cuff", "bottom", "hem")
                and name == "ThroneMesh"
            )
        a = radians(deg)
        target = Vector((0, 0, 41))
        span, slope = 94, 0.12
        if mode in ("arm", "cheek", "unveiled"):
            target, span = Vector((9 * sign, -2, 47)), 48
        if mode == "chin":
            target = bones["Head"].head * 1000 + Vector((0, -5, 0))
            span, slope = 28, 0.1
        if mode == "support":
            target = bones["Forearm_" + side].head * 1000
            span, slope = 36, 0.16
        if mode == "cuff":
            target = bones["Hand_" + side].head * 1000
            span, slope = 32, 0.95
        if mode in ("bottom", "hem"):
            target = Vector((0, 0, 6))
            span, slope = 65, -8 if mode == "bottom" else -0.5
        target *= 0.001
        cam.data.ortho_scale = span * 0.001
        cam.location = target + Vector((sin(a), -cos(a), slope)) * 0.22
        cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(folder / f"{clip}-{tag}-{frame}-{deg}-{mode}.png")
        bpy.ops.render.render(write_still=True)

    for clip, (start, _) in cheek.CLIPS.items():
        side = clip[-1]
        sign = 1 if side == "L" else -1
        diagonal = sign * 45
        for frame in (0, 35, 45, 48, 55, 65, 72, 78.5, 90, 111.5, 120, 135, cheek.LAST):
            scene.frame_set(start + int(frame), subframe=frame % 1)
            key = frame in (48, 90, 135)
            for angle in (0, diagonal, 90, -90, 180) if key else (diagonal,):
                shot(angle, "full")
                shot(angle, "cheek")
            shot(diagonal, "arm")
            if key:
                shot(0, "bare")
                shot(sign * 90, "arm")
                shot(diagonal, "support")
                shot(0, "cuff")
            if frame in (48, 65, 78.5, 90, 111.5, 120, 135):
                shot(0, "chin")
                shot(-diagonal, "chin")
            if frame == 90:
                for angle in (0, -sign * 90, 180):
                    shot(angle, "arm")
                shot(sign * 90, "unveiled")
                shot(sign * 90, "support")
                shot(0, "bottom")
                shot(0, "hem")


def measure(pts, faces, rest, hands, side, thumb, thumb_root):
    """Count actual face pairs separately from approximate vertex-to-face gaps."""
    other = "R" if side == "L" else "L"
    sign = 1 if side == "L" else -1
    sleeve, support = "Sleeve_" + side, "Sleeve_" + other
    hand, palm, fingers = hands[side]
    free = hands[other][0]
    x, y, z = rest[BODY].T
    # The back of the jaw sits inside the collar even at rest. Follow the
    # exposed front in projection, as the chin can flatten without a collision.
    front = (abs(x) < 1.5) & (y < -7.25)
    chin = front & (z > 72) & (z < 74)
    lip = front & (z > 74.75) & (z < 75.35)
    jaw_z = pts[BODY][chin, 2]
    lower_rim = jaw_z[jaw_z <= jaw_z.min() + 0.25]
    head = z > 72
    cheek_zone = head & (z < 83) & (sign * x > 2.6) & (y < -2)
    # Region surrounding the forearm pivot on each sleeve, before skinning.
    elbow = (rest[sleeve][:, 2] >= 53) & (rest[sleeve][:, 2] <= 61)
    fore = rest[support][:, 2] < 60
    skirt = pts["Skirt"]
    lap = (skirt[:, 1] < 0) & (skirt[:, 2] > 24) & (skirt[:, 2] < 36)
    belly = (skirt[:, 2] >= 34) & (skirt[:, 2] < 46) & (skirt[:, 1] < 4)
    face = surface(pts[BODY], faces[BODY], cheek_zone)
    elbow_surface = surface(pts[sleeve], faces[sleeve], elbow)

    def gap(samples, tree):
        return min((tree.find_nearest(p)[3] for p in samples), default=None)

    counts = {
        "chinHeightMm": float(pts[BODY][lip, 2].mean() - lower_rim.mean()),
        "chinCollar": 0,
        "cheek": 0,
        "palmCheek": 0,
        "fingersCheek": 0,
        "handHead": 0,
        "veil": 0,
        "palmVeil": 0,
        "thumbBaseVeil": 0,
        "outsideThumbVeil": 0,
        "sleeveVeil": 0,
        "sleeveSelf": 0,
        "sleeveRail": 0,
        "elbow": 0,
        "elbowLap": 0,
        "otherHandElbow": 0,
        "otherArmElbow": 0,
        "lap": 0,
        "otherHandBelly": 0,
        "otherHandRail": 0,
        "otherSleeveRail": 0,
        "otherSleeveBelly": 0,
        "palmSamples": int(palm.sum()),
        "palmCheekMm": gap(pts[BODY][palm], face),
        "fingersCheekMm": gap(pts[BODY][fingers], face),
        "otherHandElbowMm": gap(pts[BODY][free], elbow_surface),
    }
    hits = {}
    for pair, pairs in contacts(pts, faces).items():
        a, _, b = pair.partition("/")
        b = b or a
        i, j = np.asarray(pairs).T
        vi, vj = faces[a][i], faces[b][j]
        xyz = pts[a][vi].mean(1)
        src = rest[a][vi].mean(1)
        # Keep the full scan, including seams, self intersections and any
        # pair outside the named supports, regardless of expected contact.
        hits[pair] = [
            len(pairs),
            xyz.min(0).tolist(),
            xyz.max(0).tolist(),
            src.min(0).tolist(),
            src.max(0).tolist(),
        ]

        def count(region_a, region_b=None, *, vi=vi, vj=vj, same=a == b):
            valid = region_a[vi].sum(1) >= 2
            if region_b is not None:
                valid &= region_b[vj].sum(1) >= 2
                if same:
                    valid |= (region_b[vi].sum(1) >= 2) & (region_a[vj].sum(1) >= 2)
            return int(valid.sum())

        if pair == BODY:
            counts["handHead"] = count(hand, head)
            counts["cheek"] = count(hand, cheek_zone)
            counts["palmCheek"] = count(palm, cheek_zone)
            counts["fingersCheek"] = count(fingers, cheek_zone)
        elif pair == "Body/Veil":
            counts["veil"] = count(hand)
            counts["palmVeil"] = count(palm)
            # At the web of the thumb a coarse triangle can be in both masks.
            # Require all corners on the thumb side and an actual thumb weight.
            base = thumb[vi].all(1) & thumb_root[vi].any(1)
            counts["thumbBaseVeil"] = int(((palm[vi].sum(1) >= 2) & base).sum())
            counts["outsideThumbVeil"] = count(hand & ~thumb)
        elif pair == "Body/Skirt":
            counts["chinCollar"] = count(chin)
            counts["lap"] = count(free, lap)
            counts["otherHandBelly"] = count(free, belly)
        elif pair == "Body/ThroneMesh":
            counts["otherHandRail"] = count(free)
        elif pair == "Body/" + sleeve:
            counts["otherHandElbow"] = count(free, elbow)
        elif pair == "Veil/" + sleeve:
            counts["sleeveVeil"] = len(pairs)
        elif pair == sleeve:
            counts["sleeveSelf"] = len(pairs)
        elif pair == sleeve + "/ThroneMesh":
            counts["sleeveRail"] = len(pairs)
            counts["elbow"] = count(elbow)
        elif pair == support + "/ThroneMesh":
            counts["otherSleeveRail"] = len(pairs)
        elif pair == sleeve + "/Skirt":
            counts["elbowLap"] = count(elbow, lap)
        elif pair == support + "/Skirt":
            counts["otherSleeveBelly"] = count(fore, belly)
        elif pair == "Sleeve_L/Sleeve_R":
            counts["otherArmElbow"] = (
                count(elbow, fore) if side == "L" else count(fore, elbow)
            )
    return counts, hits


def intersections(scene, tag, folder):
    faces = {n: triangle_indices(scene.objects[n].data) for n in PARTS}
    rest = {n: positions(scene.objects[n]) * 1000 for n in PARTS}
    bones = scene.objects["ARM_Queen"].data.bones
    hands = {side: hand_masks(bones, rest[BODY], side) for side in ("L", "R")}
    frames = {0, 48, 65, 72, 78.5, *cheek.HOLD, 90, 111.5, 120, 135, cheek.LAST}
    if tag == "20":
        frames.update(
            (18, 24, 32, 40, 56, 62, 66, 69, 75, 80, 110, 114, 119, 125, 150, 166)
        )
    summary, contact_counts = {}, {}
    for clip, (start, _) in cheek.CLIPS.items():
        summary[clip], contact_counts[clip] = {}, {}
        side = clip[-1]
        _, thumb = digit_samples(bones, rest[BODY], hands[side][0], side)
        body = scene.objects[BODY]
        group = body.vertex_groups["Thumb_01_" + side].index
        thumb_root = np.array(
            [
                any(g.group == group and g.weight > 0 for g in v.groups)
                for v in body.data.vertices
            ]
        )
        for f in sorted(frames):
            scene.frame_set(start + int(f), subframe=f % 1)
            pts = evaluate(scene, PARTS)
            counts, hits = measure(pts, faces, rest, hands, side, thumb, thumb_root)
            if counts["chinCollar"] or not counts["chinHeightMm"] >= 1.5:
                raise ValueError(("Obscured chin", clip, f, counts))
            if (
                counts["outsideThumbVeil"]
                or counts["palmVeil"] != counts["thumbBaseVeil"]
            ):
                raise ValueError(("Unexpected veil contact", clip, f, counts))
            if cheek.HOLD[0] <= f <= cheek.HOLD[1] and not counts["palmCheek"]:
                raise ValueError(("No pressure on outer cheek", clip, f, counts))
            summary[clip][f] = hits
            contact_counts[clip][f] = counts
        print(tag, clip, contact_counts[clip][90], flush=True)
    for name, data in (("intersections", summary), ("contacts", contact_counts)):
        (folder / f"{tag}-{name}.json").write_text(
            json.dumps(data, allow_nan=False), encoding="utf8"
        )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("levels", nargs="+", choices=("Master", "20"))
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--measure-only", action="store_true")
    mode.add_argument("--render-only", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    folder = OUT / "blender"
    folder.mkdir(parents=True, exist_ok=True)
    for tag in args.levels:
        scene = open_scene(OUT / f"{tag}.blend")
        if scene.frame_start != 0 or scene.frame_end != max(
            b for _, b in cheek.CLIPS.values()
        ):
            raise ValueError(f"Unexpected 5C timeline: {tag}")
        if not args.render_only:
            intersections(scene, tag, folder)
        if not args.measure_only:
            render(scene, tag, folder)
