"""Build an isolated 70 mm review take from the approved, packed 48k scene."""

import json
import shutil
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Quaternion, Vector

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.lance import fair, points, turn
from characters.knight.proportions import ramp
from check_knight_rig import EXTRA, SUPPORTS, pair, surfaces
from knight_review import folder
from pipeline.export.authoring import save_model
from pipeline.export.motion import export_skinned
from pipeline.sources import ROOT, digest, verify
from runtime_knight import variants

BASE = ROOT / "artifacts/knight-runtime/r6/48"
# Owner's 110% room setting, applied once after fitting the rider and horse.
REVIEW_SCALE = 1.10
MOUNT = 1.08
RIDER = 1.19
PELVIS = np.array([-1.296415, 4.388179, 44.2])
IDLE = "K01_Paw_Ground"


def shape(name, p):
    """Work in the bind pose, in mm. Share the contact regions across layers."""
    x, y, z = p.T
    u = x - PELVIS[0]
    q = p * MOUNT
    if name == "horse":
        # Keep hoof IK unchanged relative to the leg lengths. Round the barrel
        # below the panel, blend out across the throat, croup and tail.
        barrel = ramp(y, -16, -5) * ramp(y, 22, 13)
        chest = ramp(y, -22, -13) * ramp(y, 24, 18)
        ribs = ramp(z, 12, 23) * ramp(z, 47, 35)
        # Taper the lower volume between the four limb sockets. The deep
        # fold at K03 landing needs the original hock and knee profiles.
        middle = ramp(y, -7, 0) * ramp(y, 15, 6)
        taper = middle + (1 - middle) * ramp(z, 20, 31)
        q[:, 0] += (
            u
            * taper
            * (
                ribs * (0.105 * chest + 0.12 * barrel)
                + 0.055 * ramp(z, 32, 45) * ramp(-y, 3, 14)
            )
        )
        # Keep the flanks, tuck only the underside between the limbs.
        q[:, 2] += 0.65 * middle * ramp(z, 29, 18) * ramp(z, 12, 17)
        # Bring the narrow shanks over the sole centres. Protect the hooves,
        # tail and carved coat at the top of the leg.
        shank = ramp(z, 3, 14) * ramp(z, 22, 15)
        shank *= ramp(abs(y - 3), 8, 12) * ramp(y, 23, 21)
        q[:, 0] += 1.15 * np.clip(u / 3, -1, 1) * shank
        return q
    upper = (p - PELVIS) * RIDER + PELVIS * MOUNT
    if name in ("knight_shield", "knight_spear") or "sleeve" in name:
        return upper
    # Thighs, greaves, boots, treads and straps share a longer drop
    # and wider stance. Keep the inner saddle fitted to the back.
    leg = ramp(abs(u), 4, 11) * ramp(z, 50, 43)
    lower = upper.copy()
    lower[:, 0] += u * 0.065 * leg
    lower[:, 2] += (z - PELVIS[2]) * 0.085 * leg
    if name == "seat":
        # Wrap the rigid panel uniformly across each horizontal section.
        lower[:, 1] = q[:, 1] + (lower[:, 1] - q[:, 1]) * ramp(z, 27, 39)
        lower[:, 2] = q[:, 2] + (lower[:, 2] - q[:, 2]) * ramp(z, 28, 39)
        lower[:, 0] = PELVIS[0] * MOUNT + u * (1.255 - 0.04 * ramp(z, 42, 32))
    return lower


def align_sleeve(rig, obj, q):
    # The carved elbow is behind and below the joint in the old bind mesh.
    # Bring both layers back over the humerus, easing out before the cuff.
    shoulder, elbow, wrist = [
        shape("sleeve", np.array([rig.data.bones[n + "_R"].head_local]) * 1000)[0]
        for n in ("UpperArm", "Forearm", "Hand")
    ]
    upper, lower = elbow - shoulder, wrist - elbow
    upper /= np.linalg.norm(upper)
    lower /= np.linalg.norm(lower)
    forward = lower - upper * (upper @ lower)
    forward /= np.linalg.norm(forward)
    p = q - elbow
    t, u = p @ upper, p @ forward
    s = p @ (upper + lower) / np.linalg.norm(upper + lower)
    normal = np.cross(upper, forward)
    width = ramp(abs(p @ normal), 4, 2.8)
    if obj.name.endswith("figure"):
        groups = {obj.vertex_groups[k].index for k in ("UpperArm_R", "Forearm_R")}
        arm = np.array(
            [
                sum(g.weight for g in v.groups if g.group in groups)
                for v in obj.data.vertices
            ]
        )
        width *= ramp(arm, 0.15, 0.85)
    mask = width * ramp(t, -8, -4) * ramp(u, -5, -3) * ramp(t, 8, 6) * ramp(s, 7.3, 0)
    q += np.outer(mask * (1.2 + 0.14 * (u + 1) * ramp(u, 3, 1)), forward)
    q -= np.outer(mask * ramp(t, -3, 2) * 0.43, upper)
    # Follow the ulna into the cuff without moving the gripping fingers.
    mid = width * ramp(s, -0.5, 3) * ramp(s, 7.4, 4.5)
    q += np.outer(mid * ramp(u, 0, 2.5) * ramp(t, 7, 5) * 0.6, np.cross(normal, lower))
    if obj.name.endswith("sleeveR"):
        fair(obj, q, ramp(s, 7, 4) * ramp(s, -5, -3))
    else:
        # Fair only the short transition under the cuff. Leave the palm,
        # fingers and all load-bearing points at the original grip.
        at_wrist = (q - wrist) @ lower
        blend = ramp(at_wrist, -5, -2) * ramp(at_wrist, 0.7, -1)
        fair(obj, q, blend * ramp(np.linalg.norm(q - wrist, axis=1), 6, 3.5))
    return q


def shaft(p, length):
    # Take length out of the two plain sections. Leave the hand, collars,
    # pommel and leaf undistorted along the axis. Keep the new palm diameter.
    axis = np.linalg.svd(p - p.mean(0), full_matrices=False)[2][0]
    axis *= np.sign(axis[2])
    d = (p - PELVIS) @ axis
    a = d.min()
    total = np.ptp(d)
    start = np.array([0, 5, 17, 28, total - 19, total])
    removed = (RIDER - length) * total
    shift = np.interp(d - a, start, [0.04, 0.04, 0, 0, -0.96, -0.96])
    # Orient the leaf's broad face toward the player. Rotate about the
    # fitted shaft above the grip to keep the palm and butt unchanged.
    pivot = p.mean(0)
    roll = np.array(Quaternion(Vector(axis), 0.95).to_matrix())
    spun = (p - pivot) @ roll.T + pivot
    p = p + (spun - p) * ramp(d - a, 30, 39)[:, None]
    # Add 2.5 mm at board scale to the plain upper shaft alone. Translate
    # the entire socket and leaf rigidly, keeping the grip and butt fixed.
    extension = np.interp(d - a, [29, total - 20], [0, 2.5 / (0.87 * REVIEW_SCALE)])
    return shape("knight_spear", p) + np.outer(removed * shift + extension, axis)


def resize(rig, objects, length):
    # Grow forward from the rear stance line. Scaling about the scene origin
    # pushes the landing hooves back into the rail on the fixed 60 mm jump.
    hind_y = np.mean([rig.data.bones["HoofHind_" + side].head_local.y for side in "LR"])
    offset = np.array([0.0, 1000 * MOUNT * hind_y * (1 - REVIEW_SCALE), 0.0])
    for name, obj in objects.items():
        p = points(obj)
        q = shaft(p, length) if name == "knight_spear" else shape(name, p)
        if name in ("knight_rider.figure", "knight_rider.sleeveR"):
            q = align_sleeve(rig, obj, q)
        obj.data.vertices.foreach_set(
            "co", (0.001 * (REVIEW_SCALE * q + offset)).astype(np.float32).ravel()
        )
        obj.data.update()
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bones = rig.data.edit_bones
    # Snapshot first as connected joints can move their neighbours.
    rest = {b.name: np.array([b.head, b.tail]) * 1000 for b in bones}
    for b in bones:
        p = rest[b.name]
        if b.name == "Pelvis" or any(a.name == "Pelvis" for a in b.parent_recursive):
            q = shape(
                "knight_rider.figure"
                if b.name.startswith(("Foot", "Shin", "Thigh"))
                else "sleeve",
                p,
            )
        else:
            q = MOUNT * p
        b.head, b.tail = [Vector(v) * 0.001 for v in REVIEW_SCALE * q + offset]
    bpy.ops.object.mode_set(mode="OBJECT")
    # K04 pivots about a planted hoof, so its root offset follows the mount.
    # Scale the body and IK target translations once. KnightRoot still
    # travels 60 mm in the source jump and is removed by the game mixer.
    for action in bpy.data.actions:
        for f in curves(action):
            if f.data_path.endswith(".location") and (
                "KnightRoot" not in f.data_path or action.name == "K04_Kick"
            ):
                for key in f.keyframe_points:
                    key.co.y *= MOUNT * REVIEW_SCALE
                f.update()
    return offset


def curves(action):
    return action.layers[0].strips[0].channelbag(action.slots[0]).fcurves


def square_stance(rig, action):
    # The looping paw clip begins with the left forefoot already drawn
    # back. Ease from a centred four-foot rest to its original wind-up.
    horse = bpy.data.objects["horse"]
    for name in (
        "HorseBody",
        "CTRL_FootFore_L",
        "CTRL_FootFore_R",
        "CTRL_FootHind_L",
        "CTRL_FootHind_R",
    ):
        bone = rig.pose.bones[name]
        neutral = Vector((0, 0, 0))
        paw = name == "CTRL_FootFore_L"
        if name.startswith("CTRL_"):
            group = horse.vertex_groups[name.replace("CTRL_Foot", "Hoof")].index
            sole = min(
                v.co.z
                for v in horse.data.vertices
                if any(g.group == group and g.weight > 0.999 for g in v.groups)
            )
            neutral = bone.bone.matrix_local.to_quaternion().inverted() @ Vector(
                (0, 0, -sole)
            )
        for prop, goal in (
            ("location", neutral),
            ("rotation_quaternion", Quaternion()),
        ):
            channels = [
                curves(action).find(bone.path_from_id(prop), index=i)
                for i in range(len(goal))
            ]
            for keys in zip(*(c.keyframe_points for c in channels), strict=True):
                t = keys[0].co.x
                if paw:
                    # Recover the reach during lift. End the second scrape
                    # directly under the shoulder, without a return slide.
                    w = float(ramp(t, 0, 6) * ramp(t, 43, 39))
                elif name == "HorseBody":
                    w = float(ramp(min(t, action.frame_range[1] - t), 0, 12))
                else:
                    w = 0.0
                value = type(goal)(tuple(k.co.y for k in keys))
                v = goal.lerp(value, w) if prop == "location" else goal.slerp(value, w)
                for k, component in zip(keys, v):
                    k.co.y = component
            for c in channels:
                c.update()


def guard(rig, angle, neck, tail):
    # Local quaternion offsets on the entire rest action. K03 inherits
    # the same new bind geometry and keeps its own anticipation and recoil.
    for action in bpy.data.actions:
        # Spread at the elbow and counterturn the closed fist. Keeps the butt
        # outside the wider tasset, and offsets the leaf in the 63° view.
        adjust(rig, action, "Forearm_R", turn(0, 0, -7))
        adjust(rig, action, "Hand_R", turn(0, 0, 8))
    action = bpy.data.actions[IDLE]
    square_stance(rig, action)
    for name, pitch in {
        "HorseNeck": -neck,
        "Poll": -3,
        "HorseHead": -neck * 0.45,
        "Tail": -tail,
        "TailMid": -3,
        "TailTip": 6,
    }.items():
        adjust(rig, action, name, turn(pitch))
    # Leave room below each pauldron. Bring the shield across the front
    # at the elbow so the hand, grip and straps travel with the forearm.
    adjust(rig, action, "UpperArm_L", turn(-10, 9, 0.07))
    adjust(rig, action, "Forearm_L", turn(3.81, -9.45, -14.13))
    # Let the right elbow out while retaining the local wrist rotation.
    adjust(rig, action, "UpperArm_R", turn(-7.8, -15.06, -0.74))
    adjust(rig, action, "Forearm_R", turn(2.19 - angle, 20.15, 3.59))
    adjust(rig, action, "Hand_R", turn(-31, 15, -31))
    rig.animation_data.action = action
    bpy.context.scene.frame_set(0)


def adjust(rig, action, name, rotation):
    bone = rig.pose.bones[name]
    basis = bone.bone.matrix_local.to_quaternion()
    delta = basis.inverted() @ rotation @ basis
    channels = [
        curves(action).find(bone.path_from_id("rotation_quaternion"), index=i)
        for i in range(4)
    ]
    for keys in zip(*(f.keyframe_points for f in channels), strict=True):
        q = delta @ Quaternion(tuple(k.co.y for k in keys))
        for k, v in zip(keys, q):
            k.co.y = v
    for f in channels:
        f.update()


def measure(objects):
    deps = bpy.context.evaluated_depsgraph_get()
    parts = {n: points(o.evaluated_get(deps)) for n, o in objects.items()}
    p = np.vstack(list(parts.values()))
    p -= (p.max(0) + p.min(0)) / 2
    hits = surfaces(objects, deps)
    return {
        "size": (np.ptp(p, axis=0) * 0.87).tolist(),
        "radius": float(np.linalg.norm(p[:, :2], axis=1).max() * 0.87),
        "missing": sorted({pair(*p) for p in SUPPORTS} - hits.keys()),
        "extra": sorted(hits.keys() - {pair(*p) for p in SUPPORTS + EXTRA}),
        "bounds": {k: [v.min(0).tolist(), v.max(0).tolist()] for k, v in parts.items()},
    }


def run(take, preset):
    out = folder(take).parents[1] / "scale-review" / take
    raw = json.loads((BASE / "preview.json").read_text())
    spec = json.loads((ROOT / "assets/characters/knight/runtime.json").read_text())
    verify(BASE / "knight.glb", spec["sha256"]["knight.glb"])
    verify(ROOT / "assets/masters/m3b/centered/knight.blend", spec["source"])
    src = verify(BASE / "preview.blend", raw["blendSha256"])
    if raw["glbSha256"] != spec["sha256"]["knight.glb"]:
        raise ValueError("Wrong reference")
    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    rig = scene.objects["ARM_Knight"]
    obs = {o.name: o for o in scene.objects if o.type == "MESH"}
    rig.animation_data.action = bpy.data.actions[IDLE]
    scene.frame_set(0)
    original = measure(obs)
    length, angle, neck, tail = {
        "long": (1.0, 19, 6, 8),
        "ready": (0.94, 16, 9, 14),
        "high": (0.94, 32, 12, 18),
    }[preset]
    offset = resize(rig, obs, length)
    guard(rig, angle, neck, tail)
    result = measure(obs)
    print(preset, {k: v for k, v in result.items() if k != "bounds"}, flush=True)
    out.mkdir(parents=True, exist_ok=False)
    shutil.copytree(BASE / "textures", out / "textures")
    for img in bpy.data.images:
        if img.type == "IMAGE":
            img.filepath_raw = str(out / "textures" / bpy.path.basename(img.filepath))
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    path = out / "preview.blend"
    save_model(path)
    glb = out / "knight.glb"
    bpy.ops.object.select_all(action="SELECT")
    export_skinned(
        filepath=str(glb),
        export_format="GLB",
        use_selection=True,
        export_def_bones=True,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_frame_range=False,
        export_armature_object_remove=True,
        export_tangents=True,
        export_optimize_animation_size=False,
    )
    variants(glb)
    meta = dict(
        {
            k: raw[k]
            for k in (
                "clips",
                "turn",
                "triangles",
                "textures",
                "sourceSha256",
                "horseSha256",
            )
        },
        baseSha256=digest(src),
        blendSha256=digest(path),
        glbSha256=digest(glb),
        original=original,
        candidate=result,
        reviewScale=REVIEW_SCALE,
        bindOffsetMm=offset.tolist(),
        preset=preset,
    )
    (out / "preview.json").write_text(json.dumps(meta, indent=2))


if __name__ == "__main__":
    run(*sys.argv[sys.argv.index("--") + 1 :])
