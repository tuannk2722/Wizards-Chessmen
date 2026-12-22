"""Build an editable controller layer and a separate deformation hierarchy."""

from math import atan2, cos, sin, tau

import bpy
from mathutils import Vector


def axis(head, length=0.003):
    return Vector(head), Vector(head) + Vector((0, length, 0))


def drive(owner, prop, expression, variables, index=-1):
    """Only plain Blender expressions. No Python callbacks in the saved file."""
    curve = owner.driver_add(prop, index)
    # The default unit mapping snaps very small offsets to its zero key.
    # Distances in this project are metres on a 100 mm figure.
    curve.keyframe_points.clear()
    driver = curve.driver
    for name, (bone, attr) in variables.items():
        variable = driver.variables.new()
        variable.name = name
        slot = variable.targets[0]
        slot.id = owner.id_data
        slot.data_path = f'pose.bones["{bone}"]' + attr
    driver.expression = expression


def knob(bone, name, lo=0.0, hi=1.0):
    bone[name] = 0.0
    bone.id_properties_ui(name).update(min=lo, max=hi, default=0.0)
    return bone.name, f'["{name}"]'


def follow(rig, pose, target):
    constraint = pose.constraints.new("COPY_TRANSFORMS")
    constraint.target = rig
    constraint.subtarget = target
    return constraint


class Layout:
    def __init__(self):
        self.bones = {}
        self.controls = {}
        self.targets = {}

    def add(self, name, parent, ends):
        if name in self.bones:
            raise ValueError(name)
        self.bones[name] = (parent, *ends)
        return name

    def control(self, name, parent, point, radius, group="FK"):
        key = self.add("CTRL_" + name, parent, axis(point))
        self.controls[key] = (radius, group)
        return key

    def attach(self, name, parent, ends, controller):
        self.add(name, parent, ends)
        self.targets[name] = self.add("MCH_FK_" + name, controller, ends)

    def create(self, scene, name, root):
        arm = bpy.data.armatures.new(name)
        rig = bpy.data.objects.new(name, arm)
        scene.collection.objects.link(rig)
        rig.parent = root
        rig.show_in_front = True
        bpy.ops.object.select_all(action="DESELECT")
        bpy.context.view_layer.objects.active = rig
        rig.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        for key, (_, head, tail) in self.bones.items():
            bone = arm.edit_bones.new(key)
            bone.head, bone.tail = head, tail
            bone.use_deform = not key.startswith(("MCH_", "CTRL_"))
        for key, (parent, _, _) in self.bones.items():
            if parent:
                arm.edit_bones[key].parent = arm.edit_bones[parent]
        bpy.ops.object.mode_set(mode="OBJECT")
        arm.display_type = "STICK"
        for key, target in self.targets.items():
            follow(rig, rig.pose.bones[key], target)
        self._display(rig)
        return rig

    def _display(self, rig):
        # Unlinked widget objects are available to the rig, absent from the scene.
        mesh = bpy.data.meshes.new("WGT_Ring")
        points = [(cos(i * tau / 32), 0, sin(i * tau / 32)) for i in range(32)]
        mesh.from_pydata(points, [(i, (i + 1) % 32) for i in range(32)], [])
        ring = bpy.data.objects.new("WGT_Ring", mesh)
        colors = {
            "Body": "THEME09",
            "FK": "THEME04",
            "IK": "THEME03",
            "Fingers": "THEME10",
            "Cloth": "THEME06",
        }
        groups = {}
        for name in [*colors, "Mechanism", "Deform"]:
            group = rig.data.collections.new(name)
            group.is_visible = name in ("Body", "FK", "IK")
            groups[name] = group
        for bone in rig.pose.bones:
            key = bone.name
            if key in self.controls:
                radius, group = self.controls[key]
                bone.rotation_mode = "XYZ"
                bone.custom_shape = ring
                bone.use_custom_shape_bone_size = False
                bone.custom_shape_scale_xyz = (radius / 1000,) * 3
                bone.bone.color.palette = colors[group]
                bone.lock_scale = (True,) * 3
            else:
                group = "Mechanism" if key.startswith("MCH_") else "Deform"
            groups[group].assign(bone.bone)


def switch_limb(rig, chain, target, pole):
    """Two-bone IK with a separate end orientation. FK stays fully editable."""
    upper, lower, end = chain
    pose = rig.pose.bones
    ik = pose["MCH_IK_" + lower].constraints.new("IK")
    ik.target, ik.subtarget = rig, "MCH_IK_" + end
    ik.pole_target, ik.pole_subtarget = rig, pole
    ik.use_stretch = False
    ik.chain_count = 2
    # Calibrate the solver in its own space, away from the straight-limb singularity.
    bone = pose["MCH_IK_" + lower]
    goal = pose[target]
    goal.location = (rig.data.bones[upper].head_local - goal.bone.head_local) * 0.1
    bpy.context.view_layer.update()
    start = bone.parent.head
    direction = (bone.tail - start).normalized()
    bend, desired = bone.head - start, pose[pole].head - start
    bend -= direction * bend.dot(direction)
    desired -= direction * desired.dot(direction)
    ik.pole_angle = atan2(direction.dot(bend.cross(desired)), bend.dot(desired))
    goal.location = (0, 0, 0)
    switch = knob(pose[target], "IK")
    for name in chain:
        source = "MCH_IK_" + name
        aim = pose.get("MCH_Aim_" + name)
        if aim:
            # Follow knee direction without transferring the pole's axial roll to the hip.
            location = aim.constraints.new("COPY_LOCATION")
            location.target, location.subtarget = rig, source
            track = aim.constraints.new("DAMPED_TRACK")
            track.target, track.subtarget, track.head_tail = rig, source, 1.0
            source = aim.name
        blend = follow(rig, pose[name], source)
        drive(blend, "influence", "blend", {"blend": switch})
    # Keep the wrist/ankle on the chain even for unreachable targets.
    joint = pose[end].constraints.new("COPY_LOCATION")
    joint.target, joint.subtarget, joint.head_tail = rig, lower, 1.0
