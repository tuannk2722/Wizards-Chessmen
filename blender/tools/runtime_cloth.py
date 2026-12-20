"""Resample the parametric Front surfaces before welding, never the bound vertex IDs."""

import bpy
import numpy as np
from characters.queen import standing
from pipeline.geometry.inspect_mesh import positions
from pipeline.rigging.skin import skin


def samples(size, count):
    return np.rint(np.linspace(0, size - 1, count)).astype(int)


def skirt(tier):
    # Parameter domain of standing.gown, outer surface, reverse lining and lip.
    angles = np.r_[
        np.linspace(-np.pi, -1.16, 66, endpoint=False),
        np.linspace(-1.16, 1.16, 225, endpoint=False),
        np.linspace(1.16, np.pi, 66, endpoint=False),
    ]
    heights = np.r_[np.linspace(0, 67, 202, endpoint=False), np.linspace(67, 73.75, 56)]
    grid = standing.gown()[0].reshape(2 * len(heights) + 4, len(angles), 3)
    levels = np.array(
        [
            0,
            5,
            12,
            18,
            21,
            23,
            25,
            29,
            34,
            39,
            44,
            49,
            54,
            58,
            62,
            64,
            66,
            68,
            71,
            73.75,
        ]
    )
    if tier:
        levels = np.unique(np.r_[levels, np.linspace(0, 67, 9 * tier + 1)])
    rows = np.abs(heights[:, None] - levels).argmin(0)
    rows = np.unique(rows)
    n = (24, 34, 50)[tier]
    cols = np.abs(
        angles[:, None] - np.linspace(-np.pi, np.pi, n, endpoint=False)
    ).argmin(0)
    shell = grid[np.r_[rows, 2 * len(heights) - 1 - rows[::-1], len(grid) - 2]][:, cols]
    # Increase lining clearance on the convex chest to prevent a lining chord from
    # crossing a coarse outer quad at the neckline.
    outer = shell[: len(rows)]
    inner = shell[len(rows) : 2 * len(rows)][::-1]
    inner[:, :, 1] += (
        0.24
        * standing.ease(outer[:, :, 2], 55, 60)
        * standing.ease(-outer[:, :, 1], 3, 6)
    )
    pts, faces = standing.rings(*shell.transpose(2, 0, 1), close=True)
    # Join outer and inner faces around each armhole.
    holes = set(
        standing.armholes(angles[None, cols], heights[rows, None], 65.85, 1.62, 0.208)
    )
    if not holes:
        raise ValueError("Missing armholes")

    def reverse(i):
        return (2 * len(rows) - 1 - i // n) * n + i % n

    cut = set()
    for i in sorted(holes):
        cut.update((i, reverse(i + n)))
        for step, a, b in [(-n, 0, 1), (1, 1, 2), (n, 2, 3), (-1, 3, 0)]:
            if i + step not in holes:
                v, w = faces[i][a], faces[i][b]
                faces.append([v, w, reverse(w), reverse(v)])
    return pts, [f for i, f in enumerate(faces) if i not in cut]


def panel(second, tier):
    grid = standing.drape(second)[0][:-2].reshape(48, 270, 3)
    rows = samples(128, (16, 23, 32)[tier])
    surface = grid[samples(48, (6, 8, 12)[tier])][
        :, np.r_[rows, 131, 137, 269 - rows[::-1]]
    ]
    pts, faces = standing.rings(*surface.transpose(2, 0, 1))
    for side in np.arange(len(pts)).reshape(surface.shape[:2])[[0, -1]]:
        for i in range(len(rows) - 1):
            faces.append([side[i], side[i + 1], side[-2 - i], side[-1 - i]])
        arc = side[len(rows) - 1 : 1 - len(rows)]
        faces.extend([arc[0], arc[i], arc[i + 1]] for i in range(1, len(arc) - 1))
    return pts, faces


def sleeve(sign, tier):
    grid = standing.sleeve(sign)[0].reshape(241, 88, 3)
    rows = samples(113, (12, 17, 25)[tier])
    cols = np.rint(np.linspace(0, 88, (13, 20, 28)[tier], endpoint=False)).astype(int)
    rim = np.array([113, 116, 118, 121, 123, 125, 127])
    shell = grid[np.r_[rows, rim, 240 - rows[-2::-1]]][:, cols]
    # Opposing tessellation diagonals can cut through the elbow crease.
    lining = shell[-len(rows) + 1 :]
    center = lining.mean(axis=1, keepdims=True)
    u = rows[-2::-1, None, None] / 112
    lining[:] = center + (lining - center) * (1 - 0.09 * standing.bell(u - 0.6, 0.23))
    return standing.rings(*shell.transpose(2, 0, 1), close=True)


def replace(scene, level):
    tier = (10, 20, 40).index(level)
    rig = scene.objects["ARM_Queen"]
    for name, surface in {
        "Skirt": skirt(tier),
        "Fold": panel(True, tier),
        "Drape": panel(False, tier),
        "Sleeve_L": sleeve(1, tier),
        "Sleeve_R": sleeve(-1, tier),
    }.items():
        old = scene.objects[name]
        material = old.data.materials[0]
        collection = old.users_collection[0]
        mesh = old.data
        bpy.data.objects.remove(old, do_unlink=True)
        bpy.data.meshes.remove(mesh)
        obj = standing.make(name, surface, material, rig, collection)
        xyz = positions(obj).astype(float) * 1000
        weights = standing.full_weights(name, xyz)
        skin(obj, rig, xyz, weights, dict.fromkeys(weights, np.eye(4)))
