"""Filter bind-space mineral grain into the shared sRGB and linear maps."""

import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, map_coordinates


def paint(dest):
    data = np.load(dest / "samples.npy", mmap_mode="r")
    mask = data[:, :, 2] > 0
    indices = tuple(
        distance_transform_edt(~mask, return_distances=False, return_indices=True)
    )
    textures = dest / "textures"
    textures.mkdir()
    rgb = np.zeros((*mask.shape, 3), np.uint8)
    rough = np.zeros(mask.shape, np.uint8)
    rng = np.random.default_rng(1206)
    volume = rng.uniform(-1, 1, (80, 80, 80)).astype(np.float32)
    for start in range(0, len(data), 128):
        region = slice(start, start + 128)
        y, x = np.where(mask[region])
        y += start
        points = data[y, x, 3:6].T

        def noise(scale, points=points):
            return map_coordinates(volume, points / scale, order=1, mode="grid-wrap")

        cloud = noise(4.8)
        fleck = noise(0.24)
        tooth = noise(0.09)
        seam = np.abs(noise(2.5) + 0.13 * fleck)
        veins = np.exp(-seam * 22) * np.clip(-cloud + 0.18, 0, 1)
        bend = data[y, x, 6]
        worn = np.tanh(np.maximum(0, bend) * 0.65)
        stain = np.tanh(np.maximum(0, -bend) * 1.4)
        age = (
            0.36 * stain
            + 0.09 * veins
            + 0.05 * cloud
            + 0.035 * fleck
            + 0.023 * tooth
            - 0.075 * worn
        )
        rgb[y, x] = np.clip(
            np.rint([238, 217, 177] - age[:, None] * [171, 198, 202]), 0, 255
        )
        rough[y, x] = np.clip(
            np.rint(185 + 32 * stain - 32 * worn + 9 * cloud + 8 * tooth), 142, 230
        )

    def save(name, a, small=True):
        img = Image.fromarray(a[indices])
        if small:
            img = img.resize((1024, 1024), Image.Resampling.BOX)
        img.save(textures / (name + ".png"))

    save("ivory", rgb)
    rgb[:] = 0
    rgb[:, :, 1] = rough
    save("roughness", rgb)
    rgb[:] = np.rint((data[:, :, :3] + 1) * 127.5).clip(0, 255)
    save("normal", rgb, False)


if __name__ == "__main__":
    take, level = sys.argv[1:]
    if not re.fullmatch("[a-z][a-z0-9-]{0,30}", take) or level not in (
        "24",
        "36",
        "48",
    ):
        raise ValueError("Expected take and level")
    paint(
        Path(__file__).resolve().parents[2] / "artifacts/knight-runtime" / take / level
    )
