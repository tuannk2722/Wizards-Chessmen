"""Bind a validated weight partition to a Blender armature."""

import numpy as np


def split_finger(groups, side, digit, indices, base, middle, tip):
    """Partition the palm's existing influence using cumulative joint fields."""
    hand = groups["Hand_" + side]
    for k, amount in enumerate((base - middle, middle - tip, tip), 1):
        weights = np.zeros_like(hand)
        weights[indices] = hand[indices] * amount
        groups[f"{digit}_{k:02d}_{side}"] = weights
    hand[indices] *= 1 - base


def check_binding(obj, rig):
    (armature,) = (m for m in obj.modifiers if m.type == "ARMATURE")
    if armature.object != rig or obj.parent != rig:
        raise ValueError(f"Unexpected skin binding: {obj.name}")


def check_weights(obj):
    for vertex in obj.data.vertices:
        groups = vertex.groups
        if (
            not 1 <= len(groups) <= 4
            or not abs(sum(g.weight for g in groups) - 1) <= 1e-5
        ):
            raise ValueError(f"Invalid weights in {obj.name} at vertex {vertex.index}")


def skin(obj, rig, xyz, weights, bind):
    # Bake the same linear deformation used during playback, including seams.
    # An A sculpt with independently corrected volumes is a different experiment.
    coords = np.zeros_like(xyz)
    for name, group in weights.items():
        indices = np.flatnonzero(group > 0)
        if not len(indices):
            continue
        matrix = np.asarray(bind[name])
        coords += (xyz / 1000 @ matrix[:3, :3].T + matrix[:3, 3]) * group[:, None]
        vg = obj.vertex_groups.new(name=name)
        for i in indices:
            vg.add([int(i)], float(group[i]), "REPLACE")
    groups = np.array(list(weights.values()))
    if groups.min() < 0 or (groups > 0).sum(axis=0).max() > 4:
        raise ValueError("Expect one to four non-negative weights")
    obj.data.vertices.foreach_set("co", coords.ravel())
    obj.data.update()
    obj.parent = rig
    mod = obj.modifiers.new(rig.name, "ARMATURE")
    mod.object = rig
    mod.use_deform_preserve_volume = False
