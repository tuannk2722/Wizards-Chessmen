"""Isolated QA staging. Never import generated scenes or previous reports."""

import os
import shutil
import subprocess
from pathlib import Path

from pipeline.sources import ROOT, master


def trial_options(parser):
    parser.add_argument(
        "--qa-threads",
        type=int,
        help="Isolated comparison using this Blender thread count",
    )
    options = parser.parse_args()
    dest = options.destination.resolve()
    os.environ.pop("CHESSMEN_QA_REFERENCE", None)
    if options.qa_threads is not None:
        if not 1 <= options.qa_threads <= 1024 or not dest.is_relative_to(
            ROOT / "artifacts"
        ):
            parser.error(
                "Use a new directory under artifacts and a positive thread count"
            )
        os.environ["CHESSMEN_QA_REFERENCE"] = str(ROOT / "validation/latest")
    return dest, options.qa_threads


def stage_character(destination, character, sources, props):
    files = [master(name) for name in sources]
    paths = subprocess.check_output(
        [
            "git",
            "ls-files",
            "-z",
            "--",
            "blender",
            "web-preview",
            "assets/sources",
            "assets/characters/character.schema.json",
            f"assets/characters/{character}",
            *(f"assets/props/{prop}" for prop in props),
        ],
        cwd=ROOT,
    ).decode("utf8")
    destination.mkdir(parents=True, exist_ok=False)
    for path in paths.split("\0"):
        if path:
            if Path(path).suffix.lower() in (".glb", ".blend"):
                raise ValueError(path)
            files.append(ROOT / path)
    for source in files:
        target = destination / source.relative_to(ROOT)
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)


def blender_command(tool, threads, *args):
    return [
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
        *(("--", *args) if args else ()),
    ]
