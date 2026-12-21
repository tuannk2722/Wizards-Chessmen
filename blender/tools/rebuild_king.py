"""Reproduce King from two pinned M3B inputs in a new QA workspace."""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path
from time import perf_counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ROOT, master, verify

SOURCES = ("m3b/rest-masters/king_cloak.blend", "m3b/centered/king.blend")
# GLBs accepted before 4F. BLEND headers vary even when the payload is identical.
REFERENCE = {
    "king-4a/king.glb": "7d538b11b3915caf33cff9a1d0455cf596ac5c40749093bce2d71786c7bd3e07",
    "king-4a/king_throne.glb": "b896cf623eefbda36d3be204a635695f58e0ee2e90bf0c72199a838aa41d5581",
    "king-4a/scabbard.glb": "c55bc338971f17c14ef9ad3352f9abfd63d75e28c18a936914674b58bdfa0191",
    "king-4a/sword.glb": "f3046746b190351b4dd22e05d85f9a92864739fd63ac51700c870fd1f2aa64e4",
    "king-4b/king.glb": "ae5cb2aeac98eb2bde0aa9f5d604913ca078764a7ee4ea2fa4351bd6246e9feb",
    "king-4c/motion.glb": "0ad2ee62eba6b7beea9da8b872e35e68d188de73a027aa33cc4d20b82270ea79",
}


def stage(destination):
    sources = [master(name) for name in SOURCES]
    paths = subprocess.check_output(
        [
            "git",
            "ls-files",
            "-z",
            "--",
            "blender",
            "web-preview",
            "assets/sources",
            "assets/characters/king",
            "assets/props/sword",
            "assets/props/scabbard",
            "assets/props/king_throne",
        ],
        cwd=ROOT,
    ).decode("utf8")
    destination.mkdir(parents=True, exist_ok=False)
    for path in paths.split("\0"):
        if path:
            if Path(path).suffix in (".glb", ".blend"):
                raise ValueError(path)
            sources.append(ROOT / path)
    for source in sources:
        target = destination / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def run(destination):
    stage(destination)

    def execute(*cmd, cwd=destination):
        start = perf_counter()
        print(*cmd, flush=True)
        subprocess.run(cmd, cwd=cwd, check=True)
        print("Elapsed", round(perf_counter() - start, 2), flush=True)

    def blender(name, *args, threads=2):
        execute(
            "blender",
            "-b",
            "-t",
            str(threads),
            "--factory-startup",
            "--disable-autoexec",
            "--python-exit-code",
            "1",
            "-P",
            f"blender/tools/{name}.py",
            *(("--", *args) if args else ()),
        )

    blender("build", "king", threads=1)
    # The approved 4C throne was reduced in a separate four-thread job.
    blender("rebuild_king_throne", threads=4)
    blender("rig_king")
    qa = destination / "validation/latest"
    for name, sha in REFERENCE.items():
        if not name.startswith("king-4c"):
            verify(qa / name, sha)
    blender("check_king_rebuild")
    verify(qa / "king-4c/motion.glb", REFERENCE["king-4c/motion.glb"])
    blender("check_king_motion")
    blender("check_king_motion", "20")
    npm = shutil.which("npm.cmd") or shutil.which("npm")
    execute(
        npm,
        "ci",
        "--ignore-scripts",
        "--no-fund",
        "--no-audit",
        "--prefer-offline",
        cwd=destination / "web-preview",
    )
    for script in ("king", "king-rig", "king-motion"):
        execute("node", f"web-preview/scripts/{script}.mjs")
    execute("node", "web-preview/scripts/king-motion.mjs", "20")
    execute("node", "web-preview/tests/king-motion.mjs", "clean", "20")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path)
    run(parser.parse_args().destination.resolve())
