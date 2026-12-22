"""Pinned inputs. The production path never consults old working directories."""

import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "assets"
MASTERS = ASSETS / "masters"
REPORTS = ROOT / "validation" / "latest"
INDEX = ASSETS / "sources"
M3B = dict(
    line.split("  ", 1)[::-1]
    for line in (INDEX / "m3b.sha256").read_text().splitlines()
)
QUEEN = json.loads((INDEX / "queen.json").read_text())


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def verify(path, expected):
    if not path.is_file() or digest(path) != expected:
        raise ValueError(f"Missing or invalid SHA-256: {path}")
    return path


def master(key):
    group, name = key.split("/", 1)
    if group == "m3b":
        expected = M3B[name]
    elif group == "retopo04":
        expected = QUEEN[group][name]
    else:
        raise ValueError(f"Not a production input: {key}")
    return verify(MASTERS / key, expected)
