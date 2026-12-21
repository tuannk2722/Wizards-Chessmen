"""Master Rig for the accepted King. Rest landmarks and clothing controls."""

from itertools import pairwise

import bpy
import numpy as np
from mathutils import Vector
from pipeline.geometry.inspect_mesh import positions
from pipeline.rigging.controls import Layout, follow
from pipeline.rigging.master import extend
from pipeline.rigging.skin import skin
from pipeline.sources import master

from .binding import DIGITS, SIDES, digit_paths, weights


def landmarks(source):
    with bpy.data.libraries.load(str(master(source))) as (library, data):
        data.objects = [n for n in library.objects if n.startswith(("R2.", "R4."))]
    guides = {obj.name: np.array(obj.location) * 1000 for obj in data.objects}
    for obj in data.objects:
        bpy.data.objects.remove(obj, do_unlink=True)
    return guides


def layout_for(guides):
    layout = Layout()

    def link(name, parent, a, b, group="FK", radius=3, control=None):
        ends = Vector(a) * 0.001, Vector(b) * 0.001
        owner = control or ("CTRL_" + parent if parent else None)
        ctrl = layout.control(name, owner, ends[0], radius, group)
        layout.attach(name, parent, ends, ctrl)

    link("Root", None, (0, 0, 0), (0, 0, 5), "Body", 12)
    link("Pelvis", "Root", (0, 2, 59), (0, 1, 69), "Body", 8)
    link("Spine", "Pelvis", (0, 1, 69), (0, 1, 76), "Body", 6)
    link("Chest", "Spine", (0, 1, 76), (0, 3, 86), "Body", 7)
    link("Neck", "Chest", (0, 3, 86), (0, 2, 91), "Body", 2)
    link("Head", "Neck", (0, 2, 91), (0, 1, 104), "Body", 5)
    link("SkirtKnee", "Pelvis", (0, -9, 33), (0, -10, 20), "Cloth", 5)
    link("SkirtHem", "Root", (0, 0, 10), (0, 0, 2), "Cloth", 7)
    link("CloakBack", "Chest", (0, 14, 65), (0, 14, 12), "Cloth", 6)
    for side, sign in SIDES.items():
        s = "_" + side
        hip = (4.25 * sign, 2, 59)
        knee, ankle = (guides[f"R2.{side}.{n}"] for n in ("knee", "ankle"))
        link("Thigh" + s, "Pelvis", hip, knee)
        link("Shin" + s, "Thigh" + s, knee, ankle)
        link("Foot" + s, "Shin" + s, ankle, (sign * 6, -5, 1))
        link("RobeKnee" + s, "SkirtKnee", knee, knee + (0, 0, -9), "Cloth", 2)
        shoulder = (10.9 * sign, 3.2, 83)
        elbow, wrist = (guides[f"R4.{side}.{n}"] for n in ("elbow", "wrist"))
        paths = digit_paths(guides, side)
        link("Shoulder" + s, "Chest", (5 * sign, 3, 84), shoulder)
        link("UpperArm" + s, "Shoulder" + s, shoulder, elbow)
        link("Forearm" + s, "UpperArm" + s, elbow, wrist)
        link("Hand" + s, "Forearm" + s, wrist, paths["Middle"][0], radius=2)
        ends = Vector(elbow) * 0.001, Vector(wrist) * 0.001
        half = layout.add("MCH_Elbow" + s, "UpperArm" + s, ends)
        layout.attach("Elbow" + s, "UpperArm" + s, ends, half)
        link(
            "Mantle" + s,
            "Shoulder" + s,
            (sign * 12, 4, 85),
            (sign * 17, 4, 80),
            "Cloth",
        )
        link(
            "Cloak" + s,
            "UpperArm" + s,
            (sign * 17, 3, 79),
            (sign * 24, 4, 68),
            "Cloth",
            4,
            "UpperArm" + s,
        )
        link("Cuff" + s, "Forearm" + s, (sign * 24, 1, 61), wrist, "Cloth", 4)
        for digit, path in paths.items():
            parent = "Hand" + s
            for i, (start, end) in enumerate(pairwise(path), 1):
                name = f"{digit}_{i:02d}{s}"
                link(
                    name,
                    parent,
                    start,
                    end,
                    "Fingers",
                    0.55,
                    parent if i == 1 else None,
                )
                parent = name
    return layout


def bind(scene, spec):
    guides = landmarks(spec["source"])
    layout = layout_for(guides)
    rig = layout.create(scene, "ARM_King", scene.objects[spec["root"]])
    extend(rig, SIDES, DIGITS, heel_y=0.006, knee_pole=0.032, elbow_pole=0.028)
    for side in SIDES:
        # The front panel follows forward knee travel in FK and IK. Leave
        # clearance for the shin without lifting the whole hem off the floor.
        cloth = rig.pose.bones["RobeKnee_" + side]
        pin = cloth.constraints.new("COPY_LOCATION")
        pin.target = rig
        pin.subtarget = "Shin_" + side
        pin.use_x = pin.use_z = False
        pin.influence = 0.54
        # Bisect the actual solved rotation in both IK and FK.
        half = rig.pose.bones["MCH_Elbow_" + side]
        follow(rig, half, "Forearm_" + side).influence = 0.5
    for names in spec["collections"].values():
        for name in names:
            obj = scene.objects[name]
            xyz = positions(obj).astype(float) * 1000
            groups = weights(name, xyz, guides)
            if not set(groups) <= layout.targets.keys():
                raise ValueError(name)
            np.testing.assert_allclose(sum(groups.values()), 1, atol=1e-7, rtol=0)
            skin(obj, rig, xyz, groups, dict.fromkeys(groups, np.eye(4)))
            print(name, len(obj.vertex_groups), flush=True)
    bpy.context.view_layer.update()
    return rig
