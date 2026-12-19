"""Bind a validated weight partition to a Blender armature."""
import numpy as np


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
