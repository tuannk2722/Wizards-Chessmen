"""Build the editable 3B exercise on the accepted Queen with a fixed throne."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path[:0] = [
    str(Path(__file__).resolve().parent),
    str(Path(__file__).resolve().parents[1]),
]
from characters.queen.binding import SIDES
from characters.queen.posture import (
    ANKLE_Y,
    LAST,
    SECTIONS,
    STRIDE,
    arm,
    pose,
    setup,
    timing,
)
from motion_queen import APPROVED, digest, evaluate, geometry, open_scene, standing
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.sources import ASSETS, REPORTS, master
from pipeline.validation.bind import contacts

OUT = REPORTS / "queen-posture"
THRONE = ASSETS / "props/throne/model.blend"
PARTS = standing.PARTS


def ensure_approved(path=THRONE):
    # Blender rewrites file metadata on save. Pin the surface and grip transforms.
    import hashlib

    if (
        digest(path)
        == "d31c85a006d7d79827a5476e1cd7a9eb91344351a78a22a3d6a4c14bc7fa4010"
    ):
        return
    names = ["ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R"]
    with bpy.data.libraries.load(str(path)) as (_, data):
        data.objects = names.copy()
    objs = dict(zip(names, data.objects, strict=True))
    try:
        h = hashlib.sha256()
        mesh = objs["ThroneMesh"].data
        h.update(values(mesh.vertices, "co", 3, np.float32).tobytes())
        h.update(values(mesh.loops, "vertex_index").tobytes())
        for name, obj in objs.items():
            if name != "ThroneRoot" and obj.parent != objs["ThroneRoot"]:
                raise ValueError("Detached throne part")
            h.update(np.asarray(obj.matrix_world, dtype="f").tobytes())
        if (
            h.hexdigest()
            != "534db6f181ae571dea2df3e3644eecc3dcb8b1156e0d8f11d05406e03e276e80"
        ):
            raise ValueError("Throne geometry needs a support review")
    finally:
        for obj in data.objects:
            if obj:
                bpy.data.objects.remove(obj, do_unlink=True)


def bind(scene):
    standing.bind_arms(scene)
    rig = scene.objects["ARM_Queen"]
    # Reuse the bind and its drivers. Remove the short exercise in this scene only.
    scene.frame_set(0)
    short = rig.animation_data.action
    rig.animation_data.action = None
    bpy.data.actions.remove(short)
    scene.timeline_markers.clear()
    if geometry(scene) != APPROVED:
        raise ValueError("Geometry differs from the accepted 3A Queen")
    return rig


def attach_throne(scene):
    ensure_approved()
    with bpy.data.libraries.load(str(THRONE)) as (_, data):
        data.objects = ["ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R"]
    for obj in data.objects:
        scene.collection.objects.link(obj)


def animate():
    scene = standing.build()
    rig = bind(scene)
    attach_throne(scene)
    scene.frame_start, scene.frame_end = 0, LAST
    scene.render.fps = 30
    for frame, label in SECTIONS:
        scene.timeline_markers.new(label, frame=frame)
    setup(scene)
    arms = {side: arm(sign) for side, sign in SIDES.items()}
    for frame in range(LAST + 1):
        pose(scene, frame, arms)
    rig.animation_data.action.name = "AN_Queen_SitStand_QA"
    scene.frame_set(0)
    standing.preview_settings()
    bpy.context.preferences.filepaths.save_version = 0
    return scene


def check_contacts(pts, rest, faces, time):
    errors = {}
    supports = []
    joins = standing.join_limits()
    for pair, hits in contacts(pts, faces).items():
        a, *other = pair.split("/")
        if not other:
            errors[pair] = len(hits)
            continue
        b = other[0]
        vi = faces[a][np.asarray(hits)[:, 0]]
        xyz = pts[a][vi].mean(axis=1)
        x, y, z = xyz.T
        rx, _ry, rz = rest[a][vi].mean(axis=1).T
        allowed = np.zeros(len(hits), bool)
        if b == "ThroneMesh":
            if a == "Skirt" and time < 36:
                allowed = (abs(x) < 13) & (z > 19.8) & (z < 21.6) & (y > -4) & (y < 10)
            if a == "Sleeve_L" and time < 30:
                allowed = (x > 14) & (x < 19) & (z > 28.6) & (z < 31) & (abs(y) < 5)
            if allowed.any():
                supports.append(pair)
        elif pair == "Body/Skirt":
            # The fingertips touch the lap, the other thumb grazes the outer fold.
            hand = (
                (abs(rx) > 14) & (rz < 45) & (time < 30) & (z > 24) & (z < 35) & (y < 0)
            )
            if (hand & (x < 0)).any():
                supports.append("Hand_R/Lap")
            allowed = hand | (rz > 60)
        elif pair in ("Sleeve_R/Skirt", "Sleeve_L/Skirt"):
            allowed = (rz > 60) | ((time < 30) & (rz < 50) & (z > 30) & (z < 36))
        elif tuple(sorted((a, b))) in joins:
            allowed[:] = True
            if a == "Body" or a.startswith("Sleeve_"):
                allowed = rz > 60
        if not allowed.all():
            bad = xyz[~allowed]
            errors[pair] = [len(bad), bad.min(0).tolist(), bad.max(0).tolist()]
    if time < 1:
        for pair in ("Sleeve_L/ThroneMesh", "Skirt/ThroneMesh", "Hand_R/Lap"):
            if pair not in supports:
                errors[pair] = "detached"
    return errors, supports


def verify(scene):
    from pipeline.validation.queen_rig import check_bind

    check_bind(scene)
    if geometry(scene) != APPROVED:
        raise ValueError("Rest shape changed")
    names = (*PARTS, "ThroneMesh")
    faces, rest = {}, {}
    for name in names:
        obj = scene.objects[name]
        obj.data.calc_loop_triangles()
        faces[name] = values(obj.data.loop_triangles, "vertices", 3)
        rest[name] = positions(obj) * 1000
    soles = [
        (sign * rest["Body"][:, 0] > 0) & (rest["Body"][:, 2] < 0.1)
        for sign in SIDES.values()
    ]
    rows, failures, morphs, supports = [], [], [], []
    last = previous = None
    for frame in range(LAST + 1):
        scene.frame_set(frame)
        pts = evaluate(scene, PARTS)
        pts["ThroneMesh"] = positions(scene.objects["ThroneMesh"]) * 1000
        np.testing.assert_array_equal(pts["ThroneMesh"], rest["ThroneMesh"])
        if frame == 0:
            first = pts
        if frame in (92, LAST):
            for name in PARTS:
                ref = (
                    first[name]
                    if frame == LAST
                    else rest[name] + (0, ANKLE_Y - STRIDE, 0)
                )
                np.testing.assert_allclose(
                    pts[name], ref, atol=0.001, rtol=0, err_msg=name
                )
        time, *_, steps, heights = timing(frame)
        if (
            previous is not None
            and last is not None
            and all(np.array_equal(last[n], pts[n]) for n in PARTS)
        ):
            errors, contact = previous
        else:
            errors, contact = check_contacts(pts, rest, faces, time)
        last = pts
        previous = errors.copy(), contact
        supports.append(contact)
        for side, sole, step, height in zip(SIDES, soles, steps, heights):
            target = rest["Body"][sole] + (0, ANKLE_Y - step, height)
            slip = float(np.abs(pts["Body"][sole] - target).max())
            if slip > 0.015:
                errors[side] = slip
        if abs(pts["Body"][:, 2].min()) > 0.01 or pts["Skirt"][:, 2].min() < -0.01:
            errors["floor"] = True
        if errors:
            failures.append([frame, errors])
            print("Contact", frame, errors, flush=True)
        if frame % 10 == 0:
            print("Verified", frame, flush=True)
        rows.append({n: [v.min(0).tolist(), v.max(0).tolist()] for n, v in pts.items()})
        morphs.append(
            {
                n: [
                    k.value
                    for k in list(scene.objects[n].data.shape_keys.key_blocks)[1:]
                ]
                for n in PARTS
                if scene.objects[n].data.shape_keys
            }
        )
    return rows, failures, morphs, supports


def run():
    OUT.mkdir(parents=True, exist_ok=True)
    animate()
    path = OUT / "motion.pending.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    scene = open_scene(path)
    rows, failures, morphs, supports = verify(scene)
    if failures:
        raise ValueError(failures[:3])
    report = {
        "source": digest(master("retopo04/rest.blend")),
        "sculpt": digest(Path(standing.__file__)),
        "geometry": APPROVED,
        "throne": digest(THRONE),
        "blend": digest(path),
        "fps": scene.render.fps,
        "frames": rows,
        "morphs": morphs,
        "supports": supports,
        "sections": [{"name": n, "start": f} for f, n in SECTIONS],
        "failures": failures,
    }
    path.replace(OUT / "motion.blend")
    (OUT / "motion.json").write_text(
        json.dumps(report, ensure_ascii=False), encoding="utf-8"
    )


if __name__ == "__main__":
    run()
