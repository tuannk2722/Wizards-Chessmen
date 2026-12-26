"""Mounted proportions and board registration in millimetres."""

import bpy
import numpy as np
from characters.knight.armor import CX, FABRIC
from pipeline.geometry.inspect_mesh import positions, values

RIDER = "knight_rider.figure"
SHIFT = np.array([0.946325, -0.611821, 0.0])
SIZE = (38.07665, 56.22268, 83.56485)
RISE = 3.2
SCALE = 0.855
ORIGIN = np.array([CX, 4.7, 41.1])


def ramp(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def height(z):
    return z + RISE * ramp(z, 3.85, 16.15)


def mount(obj, p):
    x, y, z = p.T.copy()
    q = p.copy()
    # Extend the shanks with a smooth falloff into the hock and fetlock.
    q[:, 2] = height(z)
    # Paint the hanging lock up from the end, confined to the back of the rump.
    edges = values(obj.data.edges, "vertices", 2)
    area = (z < 20.2) & (y > 15.8) & (abs(x - CX) < 6)
    a, b = edges[area[edges].all(1)].T
    hair = area & (y > 24)
    while True:
        add = hair[a] ^ hair[b]
        if not np.any(add):
            break
        hair[a[add]] = hair[b[add]] = True
    # Fade into the carved root. Preserve the grooves along the flowing tip.
    root = ramp(y, 19.7, 22.6) * ramp(abs(x - CX), 4.3, 3.25)
    w = hair + (root - hair) * ramp(z, 17.1, 20.2)
    t = np.clip((26.5 - z) / 22.8, 0, 1)
    wave = ramp(t, 0, 0.46) - 1.38 * ramp(t, 0.46, 0.93)
    sweep = (
        1.9 * ramp(t, 0, 0.44) - 1.04 * ramp(t, 0.44, 0.74) + 1.7 * ramp(t, 0.74, 1.055)
    )
    taper = 1 - 0.31 * ramp(t, 0, 0.66) - 0.45 * ramp(t, 0.62, 1.04)
    lock = p.copy()
    lock[:, 0] = CX + (x - CX) * taper + 1.5 * wave * ramp(t, 0, 0.48)
    lock[:, 1] = 24.4 + (y - 24.4) * taper + sweep
    lock[:, 2] = z + RISE + 3.9 * t * t
    delta = (lock - q) * w[:, None]
    protect = 1 - ramp(z, 16, 20.2) * ramp(y, 23.8, 21.3)
    delta[:, 0] *= protect
    delta[:, 2] *= protect
    return q + delta, w


def mounted(name, p):
    """Use the same transform for mesh points and their joint landmarks."""
    x, y, z = p.T
    q = p.copy()
    if name.startswith("knight_"):
        delta = (p - ORIGIN) * (SCALE - 1)
        if name == RIDER:
            delta *= ramp(z, 41, 48)[:, None]
        if name == FABRIC:
            # Protect the space occupied by the thighs and cantle.
            delta[:, :2] *= (0.14 + 0.86 * ramp(z, 40, 48))[:, None]
            delta[:, 2] *= 0.82 + 0.18 * ramp(z, 43, 48)
            # Roll the forward edge back, keeping the split over the saddle.
            delta[:, 1] += 0.58 * ramp(z, 47, 40) * ramp(y, 6, -1)
            delta[:, 2] += 0.38 * ramp(z, 44, 39) * ramp(y, 7, 1)
            delta *= (1 - ramp(y, 6, 8) * ramp(z, 40.8, 37.6))[:, None]
        # Carry each hand and its weapon together. Allow space for the knees.
        if name in ("knight_spear", "knight_shield"):
            side = 1 if name == "knight_shield" else -1
            delta[:, 0] += side * 1.33
            delta[:, 1] -= 1.53
        elif name != FABRIC:
            arm = ramp(abs(x - CX), 6.2, 9.2) * ramp(z, 46.5, 49) * ramp(z, 61, 54.7)
            wrist = ramp(y, 5, -1) * ramp(z, 46.5, 49) * ramp(z, 62, 58)
            hand = arm + (1 - arm) * wrist * ramp(abs(x - CX), 5.8, 7.5)
            delta[:, 0] += np.sign(x - CX) * 1.33 * hand
            delta[:, 1] -= 1.53 * hand
        q += delta
    q[:, 2] += RISE
    return q + SHIFT


def fit(objects, *, bind=False):
    rest = {}
    for obj in objects:
        if obj.type != "MESH":
            continue
        p = positions(obj).astype(float) * 1000
        if obj.name == "horse":
            q, tail = mount(obj, p)
            q += SHIFT
            if bind:
                rest[obj.name] = (p, tail)
        else:
            q = mounted(obj.name, p)
            if bind and (obj.name == RIDER or "sleeve" in obj.name):
                rest[obj.name] = (p, None)
        obj.data.vertices.foreach_set("co", (q * 0.001).astype(np.float32).ravel())
        obj.data.update()
    bpy.context.view_layer.update()
    return rest
