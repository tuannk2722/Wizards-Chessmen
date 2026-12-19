"""Reprofile the front plinth on a fresh copy of the pinned throne, in mm."""
import numpy as np

from pipeline.geometry.inspect_mesh import values


def finish(mesh, spec):
    profile = spec["plinthMm"]
    vertices = mesh.data.vertices
    xyz = values(vertices, "co", 3, np.float32)
    y, z = xyz[:, 1] * 1000, xyz[:, 2] * 1000
    if not -8.73 < y.min() < -8.71:
        raise ValueError("Expected the original throne profile")
    # Preserve a shallow relief on the bevels so vertical returns do not
    # collapse. Ease the offset out below the armrests and towards the back.
    front = profile["front"]
    shoulder = -6.6
    depth = np.where(y < shoulder, front + .025 * (y - shoulder),
                     front + (y - shoulder) * (14 - front) / (14 - shoulder))
    t = np.clip((z - profile["height"]) / (29 - profile["height"]), 0, 1)
    mask = (y < 14) & (z < 29)
    xyz[mask, 1] = (y + (depth - y) * (1 - t * t * (3 - 2 * t)))[mask] * .001
    vertices.foreach_set("co", xyz.ravel())
    mesh.data.update()
