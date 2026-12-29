"""Drape the King's shoulder panels over bent arms in the throne's frame."""

from itertools import product

import numpy as np
from pipeline.geometry.inspect_mesh import positions

from .forms import ramp


def gaussian(t):
    return np.exp(-t * t)


def settle(xyz, side, elbow, crown):
    """Sculpt a continuous panel in rig mm, with +x always pointing out."""
    u, y, z = xyz.T
    right = side == "R"
    x = -u if right else u
    front = ramp(y, 2, -9)
    outer = ramp(x, 12, 21)
    panel = ramp(x, 8.25, 13.1) * ramp(y, 6, -2) * ramp(z, 30, 38) * ramp(z, 62, 55)
    # The left forearm is pitched down, the right nearly horizontal.
    # Compare their sleeve heights to the respective elbow creases.
    high = elbow.z + (4.2 if right else 2.65)
    lift = crown - high
    # Carry the border down over the biceps and slightly forward.
    drop = (4.35 if right else 3.85) * ramp(z, 32, 49) * ramp(z, 58, 51)
    dz = -panel * drop * (front + (1 - front) * outer)
    dz -= panel * 2.05 * gaussian((x - 11.2) / 4.2) * gaussian((z - 51) / 5.8) * front
    h = z + dz
    dy = panel * (
        -(2.7 if right else 2.35) * gaussian((h - 48) / 7.55) * front
        + (1.8 if right else 2.4) * gaussian((h - 38) / 4)
    )
    # Roll the lining around the outer elbow, then return behind it.
    side_push = (
        (5.12 if right else 4.5) * ramp(h, high + 2.8, high - 4.1) * ramp(h, 33, 40)
    )
    dx = panel * (
        side_push * (1 - 0.76 * ramp(x, 12, 23))
        - 1.31 * outer * gaussian((h - 45) / 5)
        + 0.83 * gaussian((h - 54) / 4.5)
    )
    dx -= (
        ramp(x, 6, 12)
        * front
        * gaussian((h - high - 1.4) / 4.25)
        * gaussian((x - 12.5) / 4.2)
        * 2.0
    )
    # Bunch above the sleeve. Leave room for the extended left crook.
    dz += panel * front * gaussian((h - high + 0.4) / 3) * (1.36 if right else 1.2)
    dz += panel * front * lift * gaussian((h - high + 1) / 4)
    dx += (
        panel
        * gaussian((h - high + 3.4) / 3.1)
        * gaussian((x + dx - 17.8) / 3)
        * (0.58 + 0.28 * lift)
    )
    if not right:
        dx += panel * gaussian((h - 41) / 3.1) * (0.52 - 0.52 * lift)
        dz += panel * front * gaussian((h - 42.6) / 3.65) * (0.94 - 0.8 * lift)
    return np.column_stack((-dx if right else dx, dy, dz))


def drape_panels(obj, rig, posed):
    """Store the seated correction on the cloak only. Input positions are posed mm."""
    world = posed["Cloak"]
    offsets = np.zeros_like(world)
    for side in ("R", "L"):
        elbow = rig.pose.bones["Forearm_" + side].head * 1000
        sx, sy, sz = posed["Sleeve_" + side].T
        crown = sz[(abs(sy + 14) < 0.8) & (abs(abs(sx) - 14) < 1.6)].max()
        keep = (
            ((world[:, 0] if side == "L" else -world[:, 0]) > 4)
            & (world[:, 2] > 30)
            & (world[:, 2] < 64)
        )
        # Average over 2.5 mm of space. All layers see the same field
        # irrespective of how the surface and lining were triangulated.
        for delta in product([-1.25, 1.25], repeat=3):
            offsets[keep] += (
                settle(world[keep] + np.array(delta), side, elbow, crown) / 8
            )
    # Roll the folds together onto the armrest at 37.8 mm. Fit the
    # lowest sample to 0.05 mm of bedding without flattening the lining.
    for sign in (-1, 1):
        x, y, h = (world + offsets).T
        width = x * sign
        pad = ramp(width, 12, 15.5) * gaussian((h - 37.8) / 3)
        slope = 0.18 if sign < 0 else 0.24
        tilt = pad * slope * (16 - width)
        seat = (width > 16) & (width < 20) & (y > -12) & (y < 3) & (h > 36) & (h < 39.5)
        rest = np.min((h[seat] + tilt[seat] - 37.75) / pad[seat])
        offsets[:, 2] += tilt - pad * rest
    # Undo the linear part of skinning before adding a relative shape key.
    transforms = []
    for group in obj.vertex_groups:
        bone = rig.pose.bones[group.name]
        transforms.append(
            np.array((bone.matrix @ bone.bone.matrix_local.inverted()).to_3x3())
        )
    weights = np.zeros((len(world), len(transforms)))
    for row, v in zip(weights, obj.data.vertices, strict=True):
        for g in v.groups:
            row[g.group] = g.weight
    matrices = (weights @ np.array(transforms).reshape(-1, 9)).reshape(-1, 3, 3)
    move = np.linalg.solve(matrices, offsets[:, :, None])[:, :, 0]
    key = obj.shape_key_add(name="Drape", from_mix=False)
    co = positions(obj) + move * 0.001
    key.data.foreach_set("co", np.ascontiguousarray(co, dtype=np.float32).ravel())
    key.value = 1
