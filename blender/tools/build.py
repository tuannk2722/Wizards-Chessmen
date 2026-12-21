"""Dispatch only registered character builds from checked-in configuration."""

import json
import sys
from pathlib import Path

sys.path[:0] = [str(path) for path in Path(__file__).resolve().parents[:2]]
from pipeline.sources import ASSETS


def prepare_queen(spec):
    from rig_queen import prepare

    prepare(spec)


def prepare_king(spec):
    from build_king import prepare

    prepare(spec)


PREPARERS = {"queen": prepare_queen, "king": prepare_king}


def build(character):
    if character not in PREPARERS:
        raise ValueError(f"Unregistered character: {character}")
    path = ASSETS / "characters" / character / "character.json"
    spec = json.loads(path.read_text(encoding="utf8"))
    if spec["id"] != character or spec["schemaVersion"] != 1:
        raise ValueError(f"Invalid character configuration: {character}")
    PREPARERS[character](spec)


if __name__ == "__main__":
    build(sys.argv[sys.argv.index("--") + 1])
