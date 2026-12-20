"""Run the Queen regression suite in a new, isolated directory."""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ROOT, master


def stage(destination):
    # Copy only versioned code/configuration and the two pinned source scenes.
    # Never reuse a previous bake, model, validation report or npm installation.
    sources = [master("retopo04/" + name) for name in ("rest.blend", "seat.blend")]
    paths = subprocess.check_output(
        [
            "git",
            "ls-files",
            "-z",
            "--",
            "blender",
            "web-preview",
            "assets/sources",
            "assets/characters/queen",
            "assets/props/throne",
        ],
        cwd=ROOT,
    ).decode("utf8")
    sources.extend(ROOT / name for name in paths.split("\0") if name)
    destination.mkdir(parents=True, exist_ok=False)
    for source in sources:
        target = destination / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def exercises():
    yield "build", 1, "queen"
    yield "preview_support", 1
    yield "motion_queen", 1
    yield "export_motion", 1
    yield "posture_queen", 1
    yield "export_motion", 1, "--posture"
    yield "rig_queen", 1, "--check-sync"
    yield "runtime_queen", 3, "20"
    yield "runtime_review", 3, "--approved"
    for study in ("grip", "gait", "lift"):
        for level, threads in (("20", 3), ("Master", 4)):
            yield study + "_queen", threads, level
            yield study + "_review", 3, level
    yield "rig_queen", 1, "--check-studies"


def run(destination):
    npm = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm or not shutil.which("blender"):
        raise RuntimeError("Blender and npm are required")
    stage(destination)
    web = destination / "web-preview"
    subprocess.run(
        [npm, "ci", "--ignore-scripts", "--no-fund", "--no-audit", "--prefer-offline"],
        cwd=web,
        check=True,
    )
    for tool, threads, *args in exercises():
        command = [
            "blender",
            "-b",
            "-t",
            str(threads),
            "--factory-startup",
            "--disable-autoexec",
            "--python-exit-code",
            "1",
            "-P",
            f"blender/tools/{tool}.py",
        ]
        if args:
            command.extend(["--", *args])
        print(" ".join(command), flush=True)
        subprocess.run(command, cwd=destination, check=True)
    subprocess.run([npm, "run", "queen:check"], cwd=web, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New directory for this run")
    run(parser.parse_args().destination.resolve())
