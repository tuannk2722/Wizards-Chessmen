"""Rebuild disposable 3B.5 meshes and verify all three exercises after roundtrip."""

import json
import sys
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen import master, mobility, posture
from export_motion import export_motion
from motion_queen import APPROVED, digest, evaluate, geometry, open_scene, standing
from pipeline.geometry.inspect_mesh import positions, triangle_indices
from pipeline.geometry.reduction import check_closed, collapse
from pipeline.rigging.skin import check_weights
from pipeline.sources import ASSETS, REPORTS, verify
from pipeline.validation.runtime import verify_runtime, verify_trial
from posture_queen import SIDES, bind, check_contacts
from props.throne import THRONE, attach_throne
from runtime_cloth import replace

OUT = REPORTS / "queen-runtime"
SOURCE = ASSETS / "characters/queen/model.blend"
SHARES = {
    "Body": 39,
    "Crown": 9,
    "Veil": 9,
    "Sleeve_L": 8,
    "Sleeve_R": 8,
    "Skirt": 19,
    "Fold": 4,
    "Drape": 4,
}


def reduce_mesh(obj, budget):
    if obj.name in ("Body", "Crown", "Veil"):
        collapse(obj, budget, sole=0.00045 if obj.name == "Body" else None)
    check_weights(obj)
    check_closed(obj)
    return triangle_indices(obj.data)


def exercise(scene, clip):
    rig = scene.objects["ARM_Queen"]
    if clip == "motion":
        rig.animation_data.action = bpy.data.actions["RuntimeFull"]
    elif clip == "arm":
        mobility.arm_exercise(rig, scene)
    else:
        attach_throne(scene)
        posture.setup(scene)
        arms = {s: posture.arm(sign) for s, sign in SIDES.items()}
        scene.frame_end = posture.LAST
        for f in range(posture.LAST + 1):
            posture.pose(scene, f, arms)
    scene.frame_set(0)


def measure(scene, clip):
    morphs, rows, contacts = [], [], {}
    parts = standing.PARTS
    if clip == "seat":
        parts = (*parts, "ThroneMesh")
        rest = {n: positions(scene.objects[n]) * 1000 for n in parts}
        faces = {}
        for n in parts:
            mesh = scene.objects[n].data
            faces[n] = triangle_indices(mesh)
    for f in range(scene.frame_end + 1):
        scene.frame_set(f)
        pts = evaluate(scene, parts)
        rows.append({n: [p.min(0), p.max(0)] for n, p in pts.items()})
        if clip == "seat":
            morphs.append(
                {
                    n: [k.value for k in list(keys.key_blocks)[1:]]
                    for n in parts
                    if (keys := scene.objects[n].data.shape_keys)
                }
            )
            errors, supports = check_contacts(pts, rest, faces, posture.timing(f)[0])
            if errors or f in (0, 92, 196):
                contacts[f] = {"errors": errors, "supports": supports}
    return rows, morphs, contacts


def prepare(level, out):
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{level}.blend"
    scene = open_scene(SOURCE)
    if geometry(scene) != APPROVED:
        raise ValueError("Unapproved geometry")
    rig = bind(scene)
    mobility.full_exercise(rig, scene)
    scene.frame_set(0)
    action = rig.animation_data.action
    action.name = "RuntimeFull"
    action.use_fake_user = True
    rig.animation_data.action = None
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    replace(scene, level)
    faces = {
        n: reduce_mesh(scene.objects[n], level * 10 * SHARES[n]) for n in standing.PARTS
    }
    counts = {n: len(t) for n, t in faces.items()}
    if abs(sum(counts.values()) - level * 1000) > level * 20:
        raise ValueError(counts)
    print(level, counts, flush=True)
    standing.verify_body({n: positions(scene.objects[n]) * 1000 for n in faces}, faces)
    bpy.context.preferences.filepaths.save_version = 0
    if level == 20:
        bpy.ops.wm.save_as_mainfile(filepath=str(path))
        from runtime_bake import bake

        bake(scene, SOURCE, out, standing.PARTS, "Queen")
    bpy.ops.wm.save_as_mainfile(filepath=str(path))
    report = {
        "source": digest(SOURCE),
        "throne": digest(THRONE),
        "geometry": APPROVED,
        "triangles": counts,
        "clips": {},
    }
    return path, report


def relink_normal(path):
    open_scene(path)
    image = bpy.data.images["QueenTrial"]
    if not image.packed_file:
        raise ValueError("Missing packed normal map")
    image.filepath_raw = "//normal.png"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), relative_remap=False)


@contextmanager
def study_output(out, tag, study):
    """Keep the last reviewed set if a rebuild fails or differs from approval."""
    stem = f"{tag}-{study}"
    lock = json.loads((SOURCE.parent / "studies.json").read_text())
    payload = stem + ".glb"
    expected = lock[payload]
    out.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=out) as temp:
        folder = Path(temp)
        yield folder
        verify_trial(folder / payload, expected, f"queen-{study}/{payload}")
        report = json.loads((folder / (stem + ".json")).read_text(encoding="utf8"))
        if report["sha"] != digest(folder / payload) or report["source"] != digest(
            SOURCE
        ):
            raise ValueError(f"Stale report: {stem}")
        names = [payload, stem + ".json", stem + ".blend"]
        if tag == "20":
            names.extend(["20.blend", "normal.png"])
            for name in ("20.blend", stem + ".blend"):
                relink_normal(folder / name)
        for name in names:
            if not (folder / name).is_file():
                raise FileNotFoundError(folder / name)
        for name in names:
            (folder / name).replace(out / name)


def prepare_rig(tag, out):
    if tag not in ("20", "Master"):
        raise ValueError(tag)
    out.mkdir(parents=True, exist_ok=True)
    if tag == "20":
        lock = json.loads((SOURCE.parent / "runtime-3b5.json").read_text())
        path, report = prepare(20, out)
        if report["triangles"] != lock["triangles"]:
            raise ValueError("Unexpected reduction")
        verify(out / "normal.png", lock["sha256"]["normal.png"])
        scene = open_scene(path)
        rig = scene.objects["ARM_Queen"]
    else:
        scene = open_scene(SOURCE)
        if geometry(scene) != APPROVED:
            raise ValueError("Wrong bind")
        rig = bind(scene)
    bpy.ops.object.mode_set(mode="OBJECT")
    master.extend(rig)
    scene.render.fps = 30
    scene.frame_start = 0
    scene.timeline_markers.clear()
    return scene, rig


def build(level, out):
    path, report = prepare(level, out)
    for clip, length in (("seat", 197), ("arm", 151), ("motion", 908)):
        scene = open_scene(path)
        exercise(scene, clip)
        rows, morphs, contacts = measure(scene, clip)
        if len(rows) != length:
            raise ValueError(len(rows))
        stem = f"{level}-{clip}"
        print(stem, len(contacts), flush=True)
        if clip == "seat":
            bpy.ops.wm.save_as_mainfile(filepath=str(out / (stem + ".blend")))
            report["contacts"] = contacts
        sha = export_motion(scene, rows, morphs, out, stem)
        report["clips"][clip] = {
            "frames": length,
            "sha256": sha,
            "bytes": (out / (stem + ".glb")).stat().st_size,
        }
    (out / f"{level}.json").write_text(json.dumps(report), encoding="utf8")
    return report


def run(level):
    if level != 20:
        build(level, OUT)
        return
    # Compare before replacing the approved review set. BLEND headers and
    # packed paths vary across rebuilds, so pin the exported payloads.
    lock = json.loads((SOURCE.parent / "runtime-3b5.json").read_text(encoding="utf8"))
    OUT.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=OUT) as temp:
        folder = Path(temp)
        report = build(level, folder)
        payloads = ["20-motion.glb", "20-arm.glb", "20-seat.glb", "normal.png"]
        verify_runtime(
            folder,
            lock,
            level=level,
            geometry=report["geometry"],
            triangles=report["triangles"],
            payloads=payloads,
        )
        # Keep the editable QA scenes portable after moving out of staging.
        # Relink only after export to preserve the approved GLB encoding.
        for name in ("20.blend", "20-seat.blend"):
            relink_normal(folder / name)
        for name in [*payloads, "20.blend", "20-seat.blend", "20.json"]:
            (folder / name).replace(OUT / name)


if __name__ == "__main__":
    for level in sys.argv[sys.argv.index("--") + 1 :]:
        if level not in ("10", "20", "40"):
            raise ValueError(level)
        run(int(level))
