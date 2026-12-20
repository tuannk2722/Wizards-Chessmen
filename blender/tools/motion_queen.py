"""Build and verify the editable 3A exercise on the revised standing sculpt."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.queen import standing
from characters.queen.mobility import SECTIONS, SIDES, samples
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import REPORTS, digest, master
from pipeline.validation.bind import contacts

OUT = REPORTS / "queen-motion"
PARTS = standing.PARTS


APPROVED = "1565ad793f97616da4883efccf4e59390253055c7599c081e55ef685e488f779"


def geometry(scene):
    import hashlib

    h = hashlib.sha256()
    for n in standing.PARTS:
        mesh = scene.objects[n].data
        h.update(values(mesh.vertices, "co", 3, np.float32).tobytes())
        h.update(values(mesh.loops, "vertex_index").tobytes())
    return h.hexdigest()


def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    return bpy.context.scene


def animate():
    scene = standing.build()
    if geometry(scene) != APPROVED:
        raise ValueError("Geometry differs from the accepted 3A Queen")
    sections = standing.bind_arms(scene, full=True)
    bpy.context.preferences.filepaths.save_version = 0
    standing.preview_settings()
    scene.frame_set(0)
    return sections


def evaluate(scene, parts=PARTS):
    graph = bpy.context.evaluated_depsgraph_get()
    return {n: positions(scene.objects[n].evaluated_get(graph)) * 1000 for n in parts}


def verify(scene, sections):
    from pipeline.validation.queen_rig import check_bind

    check_bind(scene)
    if geometry(scene) != APPROVED:
        raise ValueError("Rest shape changed")
    parts = standing.PARTS
    rest, faces = {}, {}
    for name in parts:
        mesh = scene.objects[name].data
        mesh.calc_loop_triangles()
        faces[name] = values(mesh.loop_triangles, "vertices", 3)
        rest[name] = positions(scene.objects[name]) * 1000
    standing.verify_body(rest, faces)
    # Full geometry at each key pose and the midpoint of each transition.
    # Motion bounds, planted feet, ground and chapter endpoints at every sample.
    keys = {0}
    for section, (_, poses) in zip(sections, SECTIONS):
        last = 0
        for end, _ in poses:
            keys.update((section["start"] + (end + last) // 2, section["start"] + end))
            last = end
    # Above the waist, neither the skirt below the hip nor its returning
    # folds can reach the head. Keep the full surfaces for torso and leg work.
    regions = {}
    for lower in (55, 26):
        regions[lower] = {}
        for name, triangles in faces.items():
            if name in standing.CLOTH:
                triangles = triangles[(rest[name][:, 2][triangles] > lower).any(axis=1)]
            regions[lower][name] = triangles
    rows, failures = [], []
    endpoints = {s["start"] for s in sections} | {scene.frame_end}
    soles = {
        side: (rest["Body"][:, 0] * sign > 0) & (rest["Body"][:, 2] < 4)
        for side, sign in SIDES.items()
    }
    minimum = {s: rest["Body"][mask, 2].min() for s, mask in soles.items()}
    for frame, label, q in samples():
        scene.frame_set(frame)
        pts = evaluate(scene, parts)
        if frame in endpoints:
            for n in parts:
                np.testing.assert_allclose(
                    pts[n], rest[n], rtol=0, atol=0.001, err_msg=f"{n} at {frame}"
                )
        errors = {}
        for side, foot in soles.items():
            sole = pts["Body"][foot]
            lift, heel = q.get("lift" + side, 0), q.get("heel" + side, 0)
            if abs(sole[:, 2].min() - lift - minimum[side]) > 0.05:
                errors["floor_" + side] = float(sole[:, 2].min())
            if not lift and not heel:
                slip = np.linalg.norm(sole - rest["Body"][foot], axis=1).max()
                if slip > 0.05:
                    errors["slip_" + side] = float(slip)
        if abs(pts["Skirt"][:, 2].min()) > 0.02:
            errors["hem"] = float(pts["Skirt"][:, 2].min())
        if frame in keys:
            active = faces
            if frame and frame < sections[3]["start"]:
                active = regions[55 if frame < sections[1]["start"] else 26]
            hits = contacts(pts, active)
            for pair, cross in hits.items():
                a, *other = pair.split("/")
                if (
                    not other
                    or tuple(sorted((a, *other))) not in standing.join_limits()
                ):
                    errors[pair] = len(cross)
                    continue
                # Classify by the material point on the rest mesh so lifted
                # elbows and a translated pelvis cannot mask an exposed contact.
                if a in ("Body", "Sleeve_L", "Sleeve_R") and other[0] not in ("Crown",):
                    z = rest[a][active[a][np.asarray(cross)[:, 0]], 2].mean(axis=1)
                    if z.min() < 60:
                        errors[pair] = float(z.min())
        if errors:
            failures.append([frame, label, errors])
            print(failures[-1], flush=True)
        rows.append(
            {n: [xyz.min(0).tolist(), xyz.max(0).tolist()] for n, xyz in pts.items()}
        )
        if frame % 100 == 0:
            print("Checked", frame, flush=True)
    return rows, failures, sorted(keys)


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    sections = animate()
    path = OUT / "motion.pending.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    scene = open_scene(path)
    rows, failures, checked = verify(scene, sections)
    if failures:
        raise ValueError(failures[:3])
    report = {
        "source": digest(master("retopo04/rest.blend")),
        "blend": digest(path),
        "sections": sections,
        "fps": scene.render.fps,
        "frames": rows,
        "failures": failures,
        "contactFrames": checked,
        "sculpt": digest(Path(standing.__file__)),
    }
    path.replace(OUT / "motion.blend")
    (OUT / "motion.json").write_text(
        json.dumps(report, ensure_ascii=False), encoding="utf-8"
    )


if __name__ == "__main__":
    run()
