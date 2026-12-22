"""Run manually in a Queen 6B work file. No auto-run, handlers or installed add-on."""

from math import atan2
from typing import ClassVar

import bpy
from mathutils import Quaternion

CHANNELS = ("Grip", "Oppose", "Spread", "Thumb", "Index", "Middle", "Ring", "Little")


def update(rig):
    rig.update_tag()
    bpy.context.view_layer.update()


def fingers(rig, side):
    return [
        rig.pose.bones[b.name]
        for b in rig.data.collections["Fingers"].bones
        if b.name.endswith("_" + side)
    ]


def mirror(rig, source):
    # Front finger controllers have parallel XYZ axes, reflected across X.
    dest = "L" if source == "R" else "R"
    bones = rig.pose.bones
    for b in fingers(rig, source):
        x, y, z = b.rotation_euler
        bones[b.name[:-1] + dest].rotation_euler = x, -y, -z
    hand = bones["CTRL_Hand_" + source]
    for key in CHANNELS:
        bones["CTRL_Hand_" + dest][key] = hand[key]
    update(rig)


def switch(rig, end, *, sync_only=False):
    """Match the evaluated pose at the current time, without modifying the Action."""
    p = rig.pose.bones
    parts = ("Thigh", "Shin") if end.startswith("Foot") else ("UpperArm", "Forearm")
    a, b = [name + end[-2:] for name in parts]
    target = p["CTRL_IK_" + end]
    pole = p["CTRL_Pole_" + b]
    before = {n: p[n].matrix.copy() for n in (a, b, end)}
    old = target["IK"]
    if sync_only and not old:
        raise ValueError("Chỉ đồng bộ khi đang ở IK")
    saved = {}

    def remember(bone):
        saved.setdefault(bone.name, (bone.location.copy(), bone.rotation_euler.copy()))

    def match(ctrl, follower, matrix):
        remember(ctrl)
        m = matrix @ follower.matrix.inverted() @ ctrl.matrix
        local = rig.convert_space(
            pose_bone=ctrl, matrix=m, from_space="POSE", to_space="LOCAL"
        )
        ctrl.rotation_euler = local.to_euler("XYZ", ctrl.rotation_euler)
        if ctrl == target or ctrl == pole:
            ctrl.location = local.translation

    try:
        if old:
            for name, matrix in before.items():
                match(p["CTRL_" + name], p["MCH_FK_" + name], matrix)
                update(rig)
            # Front cloth and elbow drivers read FK angles even in IK mode.
            # Update those as part of the IK edit, before switching the limb.
            if end.startswith("Hand") and not sync_only:
                for name, axes in ((a, (1,)), (b, (0, 1, 2))):
                    ctrl = p["CTRL_" + name]
                    if any(
                        abs(ctrl.rotation_euler[i] - saved[ctrl.name][1][i]) > 0.0001
                        for i in axes
                    ):
                        raise ValueError("Đồng bộ vải sau khi chỉnh IK rồi chuyển lại")
            if not sync_only:
                target["IK"] = 0.0
            update(rig)
        else:
            match(target, p["MCH_IK_" + end], before[end])
            # Initialize axial roll too. A pole alone only fixes the bend plane.
            for name in (a, b):
                for prefix in ("MCH_IK_", "MCH_Aim_"):
                    h = p.get(prefix + name)
                    if not h:
                        continue
                    remember(h)
                    parent = h.parent
                    base = before[a] if parent.name == "MCH_IK_" + a else parent.matrix
                    local = (
                        h.bone.matrix_local.inverted()
                        @ parent.bone.matrix_local
                        @ base.inverted()
                        @ before[name]
                    )
                    h.rotation_euler = local.to_euler("XYZ", h.rotation_euler)
            u, v, w = (matrix.translation for matrix in before.values())
            axis = (w - u).normalized()

            def radial(point):
                delta = point - u
                return (delta - axis * delta.dot(axis)).normalized()

            bend = radial(v)
            direction = bend if bend.length else radial(pole.head)
            target["IK"] = 1.0
            for _ in range(3):
                m = pole.matrix.copy()
                m.translation = u + direction * 0.03
                match(pole, pole, m)
                update(rig)
                actual = radial(p[b].head)
                angle = atan2(axis.dot(actual.cross(bend)), actual.dot(bend))
                direction = Quaternion(axis, angle) @ direction
        mm = max((p[n].head - m.translation).length * 1000 for n, m in before.items())
        delta = max(
            (p[n].matrix.col[i].xyz - m.col[i].xyz).length
            for n, m in before.items()
            for i in range(3)
        )
        if not (mm < 0.01 and delta < 0.001):
            raise ValueError(f"{end} lệch {mm:.5f} mm, sai số trục {delta:.6f}")
        return mm, delta
    except Exception:
        target["IK"] = old
        for name, (loc, rot) in saved.items():
            p[name].location, p[name].rotation_euler = loc, rot
        update(rig)
        raise


class QUEEN_OT_pose(bpy.types.Operator):
    bl_idname = "pose.queen_work"
    bl_label = "Thử tư thế Hậu"
    bl_options: ClassVar = {"REGISTER", "UNDO"}
    part: bpy.props.StringProperty()

    def execute(self, context):
        rig = context.object
        if self.part in ("L", "R"):
            mirror(rig, self.part)
        else:
            try:
                switch(
                    rig,
                    self.part.removeprefix("sync_"),
                    sync_only=self.part.startswith("sync_"),
                )
            except ValueError as exc:
                self.report({"ERROR"}, str(exc))
                return {"CANCELLED"}
        return {"FINISHED"}


class QUEEN_PT_pose(bpy.types.Panel):
    bl_label = "Hậu · 6B"
    bl_space_type = "VIEW_3D"
    bl_region_type = "UI"
    bl_category = "6B"

    @classmethod
    def poll(cls, context):
        return (
            context.mode == "POSE"
            and context.object.name == "ARM_Queen"
            and "6B" in context.scene
        )

    def draw(self, context):
        rig = context.object
        ui = self.layout
        for group in ("Body", "FK", "IK", "Fingers", "Cloth"):
            ui.prop(rig.data.collections[group], "is_visible", text=group)
        ui.label(text="Thử tại khung hiện tại, không ghi khóa")
        for side, label in (("L", "Trái"), ("R", "Phải")):
            box = ui.box()
            box.label(text=label)
            row = box.row()
            for limb, text in (("Hand", "Tay"), ("Foot", "Chân")):
                end = limb + "_" + side
                mode = "FK" if rig.pose.bones["CTRL_IK_" + end]["IK"] else "IK"
                row.operator("pose.queen_work", text=text + " → " + mode).part = end
            hand = rig.pose.bones["CTRL_Hand_" + side]
            if rig.pose.bones["CTRL_IK_Hand_" + side]["IK"]:
                box.operator(
                    "pose.queen_work", text="Đồng bộ vải sau khi chỉnh IK"
                ).part = "sync_Hand_" + side
            for key in CHANNELS:
                box.prop(hand, f'["{key}"]', text=key, slider=True)
            box.operator("pose.queen_work", text="Chép ngón sang bên kia").part = side
            box.prop(
                rig.pose.bones["CTRL_Cuff_" + side], "rotation_euler", text="Ống tay"
            )
        ui.prop(rig.pose.bones["CTRL_SkirtHem"], "location", text="Gấu váy")


if __name__ == "__main__":
    for cls in (QUEEN_OT_pose, QUEEN_PT_pose):
        previous = getattr(bpy.types, cls.__name__, None)
        if previous:
            bpy.utils.unregister_class(previous)
        bpy.utils.register_class(cls)
