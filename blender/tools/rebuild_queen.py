"""Run the Queen regression suite in a new, isolated directory."""

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.validation.rebuild import blender_command, stage_character, trial_options


def stage(destination):
    stage_character(
        destination,
        "queen",
        ("retopo04/rest.blend", "retopo04/seat.blend"),
        ("throne",),
    )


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


def run(destination, qa_threads=None):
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
        command = blender_command(tool, qa_threads or threads, *args)
        print(" ".join(command), flush=True)
        subprocess.run(command, cwd=destination, check=True)
    subprocess.run([npm, "run", "queen:check"], cwd=web, check=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="New directory for this run")
    run(*trial_options(parser))
