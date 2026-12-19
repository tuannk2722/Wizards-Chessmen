"""Joint-driven clothing on the Queen. All driver inputs are rig-local."""
from math import radians

from mathutils import Vector
from pipeline.rigging.controls import axis, drive


def cloth_layout(layout, dims):
    for part in ("SkirtUpper", "SkirtKnee", "SkirtHem", "SkirtBack"):
        parent, head, tail = dims[part]
        auto = layout.add("MCH_" + part, "Pelvis", axis(head))
        manual = layout.control(part, auto, head, 3, "Cloth")
        layout.attach(part, parent, (head, tail), manual)
    for side in ("L", "R"):
        for part in ("Mantle", "Cuff", "Flare"):
            name = part + "_" + side
            parent, head, tail = dims[name]
            if part == "Flare":
                parent = "CTRL_Cuff_" + side
            auto = layout.add("MCH_" + name, parent, axis(head))
            manual = layout.control(name, auto, head, 3.6 if part == "Cuff" else 2, "Cloth")
            layout.attach(name, dims[name][0], (head, tail), manual)


def rotation(name, i):
    return "CTRL_" + name, f".rotation_euler[{i}]"


def cloth_drivers(rig, dims):
    pose = rig.pose.bones
    for side, sign in (("L", 1), ("R", -1)):
        suffix = "_" + side
        upper = "UpperArm" + suffix
        shoulder = rotation(upper, 1)
        roll = rotation(upper, 0)
        elbow = rotation("Forearm" + suffix, 2)
        drive(pose["MCH_Lift" + suffix], "location", f"max(0,s*{sign})*{sign*.0039/radians(68)}",
              {"s": shoulder}, 0)
        mantle = pose["MCH_Mantle" + suffix]
        mantle.rotation_mode = "XYZ"
        drive(mantle, "rotation_euler", "-r", {"r": roll}, 0)
        cuff = pose["MCH_Cuff" + suffix]
        cuff.rotation_mode = "XYZ"
        drive(cuff, "rotation_euler", f"-{radians(43)}*smoothstep({radians(32)},{radians(65)},s*{sign})",
              {"s": shoulder}, 0)
        # Express an outward offset in the local axes of the bell.
        flare = pose["MCH_Flare" + suffix]
        amount = f"(-d/{radians(43)})*smoothstep({radians(15)},{radians(80)},e*{-sign})*{.0036*sign}"
        # Inverse of Ry(shoulder) Rx(roll) Rz(elbow) Rx(drape).
        lateral = "(-sin(e)*cos(s)+cos(e)*sin(r)*sin(s))"
        axes = ("cos(e)*cos(s)+sin(e)*sin(r)*sin(s)",
                f"cos(d)*{lateral}+sin(d)*cos(r)*sin(s)",
                f"-sin(d)*{lateral}+cos(d)*cos(r)*sin(s)")
        for i, component in enumerate(axes):
            drive(flare, "location", f"({component})*{amount}", {
                "d": (cuff.name, ".rotation_euler[0]"), "e": elbow, "s": shoulder, "r": roll}, i)

    # Use the common hip pitch for the front panel and preserve the hem plane.
    hips = {"a": rotation("Thigh_L", 0), "b": rotation("Thigh_R", 0)}
    hip = "((a+b)*0.5)"
    fold = f"(min(1,max(0,-{hip}/{radians(73)}))**2)"
    center = sum((Vector(dims["Thigh_" + side][1]) for side in ("L", "R")), Vector()) * .5
    knee = sum((Vector(dims["Shin_" + side][1]) for side in ("L", "R")), Vector()) * .5
    for part, dy, dz in [("SkirtUpper", -.0037, .0027), ("SkirtKnee", .0003, -.0033),
                         ("SkirtHem", .0036, 0), ("SkirtBack", .011, 0)]:
        auto = pose["MCH_" + part]
        auto.rotation_mode = "XYZ"
        if part in ("SkirtUpper", "SkirtKnee"):
            drive(auto, "rotation_euler", hip, hips, 0)
            offset = Vector(dims[part][1]) - center
        else:
            offset = knee - center
        y, z = offset.y, offset.z
        forward = f"{y}*(cos({hip})-1)-({z})*sin({hip})+({dy})*{fold}"
        inputs = hips.copy()
        if part != "SkirtBack":
            # Give the knee room as either planted-foot control moves forward.
            for side in ("L", "R"):
                inputs["ik" + side] = ("CTRL_IK_Foot_" + side, '["IK"]')
                inputs["y" + side] = ("CTRL_IK_Foot_" + side, ".location[1]")
                inputs["z" + side] = ("CTRL_IK_Foot_" + side, ".location[2]")
            forward += "-min(.009,max(0,ikL*(.6*zL-yL),ikR*(.6*zR-yR)))"
        drive(auto, "location", forward, inputs, 1)
        drive(auto, "location", f"{z}*(cos({hip})-1)+({y})*sin({hip})+({dz})*{fold}", hips, 2)
