"""Recreate the approved 4C chair independently of the one-thread 4A build."""

import json
import sys
from pathlib import Path

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from build_king import ASSETS, OUT, export, master, publish_model
from pipeline.validation.runtime import verify_trial
from props.king import _build
from rebuild_king import REFERENCE


def rebuild():
    folder = ASSETS / "props/king_throne"
    report = OUT / "export.json"
    entries = json.loads(report.read_text(encoding="utf8"))
    _build(folder, master("m3b/centered/king.blend"))
    entries["king_throne"] = export("king_throne", folder / "model.pending.blend")
    name = "king-4a/king_throne.glb"
    verify_trial(OUT / "king_throne.glb", REFERENCE[name], name)
    publish_model(folder)
    report.write_text(json.dumps(entries, indent=2), encoding="utf8")


if __name__ == "__main__":
    rebuild()
