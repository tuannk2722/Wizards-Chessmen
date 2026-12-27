"""Tạo albedo, normal và roughness của 64 ô từ nhiễu đa tỉ lệ, 1 texel = 0,234375 mm."""

import sys
from pathlib import Path

import cv2
import numpy as np

folder = Path(__file__).resolve().parents[2] / "artifacts/m31"
rng = np.random.default_rng(315)
size = 2048


def noise(n):
    data = rng.standard_normal((n, n), dtype=np.float32)
    return cv2.resize(data, (size, size), interpolation=cv2.INTER_CUBIC)


def save(name, data):
    path = folder / f"{name}.png"
    if not cv2.imwrite(str(path), np.clip(data, 0, 255).astype("uint8")):
        raise OSError(path)


def fade(a):
    return np.clip(a, 0, 1)


def build():
    y, x = np.indices((size, size), dtype=np.float32) + 0.5
    stone = rng.normal(0, 3, (8, 8)).astype("f")[
        y.astype(int) // 256, x.astype(int) // 256
    ]
    # Lưới ảnh bắt đầu ở a8, ô sáng. Hạt khoáng mạch đứt, rỗ và đường nứt nhỏ.
    dark = (x // 256 + y // 256) % 2
    grain = noise(2048)
    fleck = noise(900)
    grit = 0.5 * noise(520) + 0.4 * fleck + 0.35 * grain
    cloud = (
        0.6 * noise(15)
        + 0.5 * noise(43)
        + 0.4 * noise(144)
        + 0.4 * noise(311)
        + 0.4 * grit
    )
    vein = noise(18) + 0.1 * noise(63) + 0.03 * noise(210) + 0.02 * grit
    crack = fade(1.2 - abs(vein) * 24) * fade(cloud * 1.1)
    pores = fade((-grit - 1.1) * 1.7)
    # Mép mòn, đường vữa và sứt mép nằm hoàn toàn trong bản đồ vật liệu.
    joint = np.minimum(128 - abs(x % 256 - 128), 128 - abs(y % 256 - 128))
    chip = fade((noise(191) + 0.7 * grit - 1.0) * 0.8)
    distance = joint - 0.34 * grit - chip * 3.3 - 0.3 * cloud
    seam = fade((1.9 - distance) * 0.95)
    bevel = fade((5 - distance) / 4) ** 2
    rim = fade((15 - distance) / 15) ** 2
    # Rêu theo độ ẩm từ bốn góc, len vào mạch đá.
    dx, dy = np.minimum(x, size - x), np.minimum(y, size - y)
    edge = np.minimum(dx, dy)
    humidity = np.maximum(1 - np.hypot(dx, dy) / 375, 0.62 - edge / 90)
    moss = fade(
        (
            humidity
            + 0.4 * rim
            + 0.17 * noise(26)
            + 0.09 * cloud
            + 0.16 * grit
            + 0.085 * noise(225)
            - 0.67
        )
        * 4.6
    )
    light = (
        stone
        + cloud * 6
        + grain * 3
        + fleck * 4
        - pores * 18
        - crack * 36
        - rim * 14
        + bevel * 24
    )
    light -= fade(1 - edge / 27) ** 2 * 36
    albedo = (
        np.where(
            dark[..., None] > 0,
            np.array([60, 77, 73], "f"),
            np.array([138, 135, 129], "f"),
        )
        + light[..., None]
    )
    albedo += (cloud * 3 + noise(16) * 2)[..., None] * np.array([1, 0, -1], "f")
    albedo += (np.array([31, 37, 31], "f") - albedo) * seam[..., None]
    moss_color = (
        np.array([83, 96, 50], "f") + (cloud * 9 + fleck * 10 + grit * 13)[..., None]
    )
    albedo += (moss_color - albedo) * moss[..., None]
    save("slate", albedo[:, :, ::-1])
    height = (
        0.19 * cloud
        + 0.032 * grain
        + 0.065 * fleck
        - 0.28 * pores
        - 0.42 * crack
        - 1.15 * bevel
        - 0.6 * seam
        + 0.62 * moss
    )
    gy, gx = np.gradient(cv2.GaussianBlur(height, (3, 3), 0.55))
    unit = 127 / np.sqrt(gx * gx + gy * gy + 1)
    save("normal", np.stack((128 + unit, 128 + unit * gy, 128 - unit * gx), axis=2))
    save("rough", 202 + cloud * 6 + grit * 6 + rim * 17 + seam * 17 + moss * 20)


if __name__ == "__main__":
    take = sys.argv[1]
    if not take.isidentifier():
        raise ValueError("Cần tên lượt hợp lệ")
    folder = folder / take
    folder.mkdir(exist_ok=False, parents=True)
    build()
