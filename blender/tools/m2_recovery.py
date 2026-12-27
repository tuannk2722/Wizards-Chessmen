"""Extend a fresh copy of the Front rig for the return to the F54 grip."""

import re
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
import attack_6e as attack
from attack_6e import grip, lib, positions


def main():
    take = sys.argv[-1]
    assert re.fullmatch(r"[\w-]+", take)
    out = lib.ROOT / "artifacts/m2" / take / "recovery"
    out.mkdir()
    sc = lib.open_queen_runtime()
    rig = sc.objects["ARM_Queen"]
    bones = rig.pose.bones
    attack.animate(sc, rig)
    sc.frame_end = 154
    bpy.data.objects.remove(sc.objects["Probe55"], do_unlink=True)
    bpy.context.view_layer.objects.active = rig
    sc.frame_set(114)
    start = {
        s: bones["CTRL_IK_Hand_" + s].rotation_quaternion.copy() for s in grip.SIDES
    }
    for f in range(115, 155):
        sc.frame_set(f)
        body = attack.plant(bones, f)
        attack.pose_body(bones, f)
        q, rail, rot = attack.reach_posts(sc, rig, f, body, start)
        for name, prop, value in [
            ("Swing", "rotation_quaternion", q),
            ("Rail", "rotation_quaternion", rot),
            ("Rail", "location", rail * 0.001),
        ]:
            o = sc.objects[name]
            if prop == "rotation_quaternion" and o.rotation_quaternion.dot(value) < 0:
                value.negate()
            grip.key(o, prop, value, f)
    sc.name = "Queen_Return"
    parts = lib.qa.standing.PARTS
    rows, morphs = [], []
    chair = sc.objects["ThroneMesh"]
    faces = attack.triangle_indices(chair.data)
    tris = {n: attack.triangle_indices(sc.objects[n].data) for n in parts}
    for f in range(155):
        sc.frame_set(f)
        xyz = lib.qa.evaluate(sc, parts)
        pts = positions(chair) * 1000
        if f > 114:
            prop = attack.tree(pts, faces)
            if pts[:, 2].min() < -0.05:
                raise ValueError(("Board", f, pts[:, 2].min()))
            for n, p in xyz.items():
                hits = attack.tree(p, tris[n]).overlap(prop)
                if n == "Body":
                    samples = attack.contacts_in_object(p, tris[n], hits, chair)
                    if (
                        not hits
                        or (abs(samples[:, 0]) < 14).any()
                        or samples[:, 2].min() < 45
                        or any(not (samples[:, 0] * s > 0).any() for s in (-1, 1))
                    ):
                        raise ValueError(("Grip", f))
                elif hits:
                    raise ValueError(("Chair", f, n))
        xyz["ThroneMesh"] = pts
        row = {n: [p.min(0).tolist(), p.max(0).tolist()] for n, p in xyz.items()}
        for n in ("Swing", "Rail"):
            row[n] = sc.objects[n].matrix_world.copy()
        rows.append(row)
        morphs.append(
            {
                n: [k.value for k in list(keys.key_blocks)[1:]]
                for n in parts
                if (keys := sc.objects[n].data.shape_keys)
            }
        )
    sc.frame_set(133)
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "return.blend"))
    lib.qa.export_motion(sc, rows, morphs, out, props=("Swing", "Rail"))


if __name__ == "__main__":
    main()
