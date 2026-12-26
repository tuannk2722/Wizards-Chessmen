"""Stirrups profiled around the mounted sabatons, in millimetres."""

import bpy
import numpy as np
from characters.knight.armor import CX, ridge
from characters.knight.greaves import HEEL_SHIFT, fit_boot, smooth
from pipeline.geometry.inspect_mesh import positions


def path():
    # One half from the centre of the tread to the crown of the arch.
    # Inner and outer contours share the same stations and rounded corners.
    def cubic(p, q, r, s, n):
        t = np.arange(n)[:, None] / n
        return (
            (1 - t) ** 3 * p
            + 3 * t * (1 - t) ** 2 * q
            + 3 * t * t * (1 - t) * r
            + t**3 * s
        )

    def half(outer):
        if outer:
            return np.vstack(
                [
                    cubic(
                        [0, 24.025], [0.72, 24.025], [1.45, 24.025], [2.12, 24.025], 28
                    ),
                    cubic(
                        [2.12, 24.025], [2.56, 24.025], [2.69, 24.26], [2.68, 24.74], 16
                    ),
                    cubic([2.68, 24.74], [2.65, 26.60], [1.56, 27.85], [0, 27.85], 80),
                ]
            )
        return np.vstack(
            [
                cubic([0, 24.578], [0.66, 24.578], [1.35, 24.578], [1.97, 24.578], 28),
                cubic([1.97, 24.578], [2.13, 24.578], [2.19, 24.68], [2.19, 24.86], 16),
                cubic([2.19, 24.86], [2.19, 26.29], [1.22, 27.22], [0, 27.22], 80),
            ]
        )

    def mirror(p, top):
        return np.vstack([p, [0, top], p[:0:-1] * [-1, 1]])

    return mirror(half(False), 27.22), mirror(half(True), 27.85)


def arch(half_width):
    inner, outer = path()
    # Rounded cross-section. Flare fore and aft under the sole, taper to the
    # side pieces and roll into a socket at the original leather end.
    profile = np.array(
        [
            [0, -0.74],
            [0, 0.74],
            [0.024, 0.87],
            [0.085, 0.96],
            [0.19, 1],
            [0.81, 1],
            [0.915, 0.96],
            [0.976, 0.87],
            [1, 0.74],
            [1, -0.74],
            [0.976, -0.87],
            [0.915, -0.96],
            [0.81, -1],
            [0.19, -1],
            [0.085, -0.96],
            [0.024, -0.87],
        ]
    )
    # Sample the broad faces independently from the bevels.
    run = np.linspace(0.19, 0.81, 15)
    strip = np.stack([run, np.ones_like(run)], 1)
    profile = np.vstack(
        [profile[:4], strip, profile[6:12], strip[::-1] * [1, -1], profile[14:]]
    )
    u, v = profile.T[:, :, None]
    x, z = ((1 - u[..., None]) * inner + u[..., None] * outer).transpose(2, 0, 1)
    height = inner[:, 1]
    shoulder = smooth((height - 26.75) / 0.45)
    socket = shoulder * (1 - smooth((abs(x) - 0.27) / 0.63))
    width = (
        0.392
        + 1.0 * (1 - smooth((height - 24.60) / 0.94))
        + 0.15 * shoulder
        + 0.365 * socket * smooth(u / 0.88)
    )
    y = v * width - 0.28 * ridge(height - 25.32, 0.78)
    z += 0.50 * y * smooth((height - 25.20) / 1.62) * (1 - u * socket)
    z += 0.976 * socket * u
    x -= 0.092 * socket * u
    # Soft rim across the brow and a rounded strap attachment.
    x -= 0.048 * shoulder
    trim = 0.045 * ridge(u - 0.275, 0.103) - 0.030 * ridge(u - 0.405, 0.079)
    y += v * trim * (1 - socket)
    # Narrow bead around the top of the socket.
    y += v * socket * (0.059 * ridge(u - 0.78, 0.095) - 0.049 * ridge(u - 0.67, 0.064))
    x *= 1 - 0.11 * smooth((height - 24.69) / 1.60) * u * (1 - socket) * 0.50
    # The outside toe of the tread defines the line-up width. Shape its
    # flare independently of the aperture, which is fitted to the boot.
    foot = 1 - smooth((height - 24.86) / 0.70)
    x *= 1 + (half_width / abs(x[:, height <= 24.86]).max() - 1) * smooth(u) * foot
    x += 14.78261 - 0.077 * y * (1 - foot) * (1 - u * socket)
    return np.stack([x, y - 6.36152, z], -1)


def fit_stirrups(objects):
    width = float(np.ptp(positions(objects["frameL"])[:, 0])) * 500
    xyz = arch((width + HEEL_SHIFT) / 1.15)
    xyz = fit_boot(xyz.reshape(-1, 3)).reshape(xyz.shape)
    ids = np.arange(xyz.shape[0] * xyz.shape[1]).reshape(xyz.shape[:2])
    nxt = np.roll(ids, -1, axis=0)
    faces = np.stack(
        [ids, np.roll(ids, -1, axis=1), np.roll(nxt, -1, axis=1), nxt], -1
    ).reshape(-1, 4)
    for suffix, side in [("L", 1), ("R", -1)]:
        strap = objects["strap" + suffix]
        p = positions(strap) * 1000
        local = (p - [CX, 0, 0]) * [side, 1, 1]
        u = smooth((38 - local[:, 2:3]) / 8)
        local += u * (fit_boot(local) - local)
        p = local * [side, 1, 1] + [CX, 0, 0]
        strap.data.vertices.foreach_set("co", (p * 0.001).astype(np.float32).ravel())
        strap.data.update()
        obj = objects["frame" + suffix]
        old = obj.data
        mesh = bpy.data.meshes.new("Stirrup" + suffix)
        coords = xyz.reshape(-1, 3) * [side, 1, 1] + [CX, 0, 0]
        mesh.from_pydata((coords * 0.001).tolist(), [], faces.tolist())
        a, b, c = coords[faces[:, [0, 1, 2]].T]
        if (a * np.cross(b, c)).sum() < 0:
            mesh.flip_normals()
        mesh.materials.append(old.materials[0])
        mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
        mesh.update()
        obj.data = mesh
        if not old.users:
            bpy.data.meshes.remove(old)
    bpy.context.view_layer.update()
