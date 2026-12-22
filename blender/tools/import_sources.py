"""One-time, read-only migration from the frozen archive. Never invoked by builds."""

import argparse
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ASSETS, INDEX, M3B, MASTERS, QUEEN, verify

CHECKSUM = "f48b537a9d35fa06672c606036c991bff519ea6a3895cee1cbf4511ec331c84a"


def migrate(archive):
    source = archive / "assets/processed/m3b-final"
    verify(INDEX / "m3b.sha256", CHECKSUM)
    verify(source / "CONSOLIDATED-SHA256SUMS.txt", CHECKSUM)
    jobs = []
    for name, checksum in M3B.items():
        path = verify(source / name, checksum)
        if (
            name.startswith(("centered/", "rest-masters/", "posed-targets/"))
            or name == "lineup/manifest.json"
        ):
            jobs.append((path, MASTERS / "m3b" / name, checksum))
        elif name.startswith("originals/"):
            jobs.append((path, ASSETS / name, checksum))
    print(f"M3B: {len(M3B)} verified")
    for group, folder in [("retopo04", "queen-bake-04"), ("rig05", "queen-rig-05")]:
        target = MASTERS if group == "retopo04" else ASSETS / "originals"
        for name, checksum in QUEEN[group].items():
            src = verify(archive / "validation/latest" / folder / name, checksum)
            jobs.append((src, target / group / name, checksum))
    for src, dst, checksum in jobs:
        if dst.exists():
            verify(dst, checksum)
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        with src.open("rb") as reader, dst.open("xb") as writer:
            shutil.copyfileobj(reader, writer)
        verify(dst, checksum)
    print(f"{len(jobs)} files ready. Original files untouched.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("archive", type=Path)
    migrate(parser.parse_args().archive)
