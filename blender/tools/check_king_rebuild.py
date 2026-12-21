"""QA only. Check the fresh build against approved exports before animation."""

import json
import sys
from pathlib import Path

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from motion_king import build
from pipeline.sources import ASSETS, REPORTS, ROOT, verify
from rebuild_king import REFERENCE
from runtime_king import run


def check():
    if (ROOT / ".git").exists() or (ASSETS / "characters/queen").exists():
        raise ValueError("Run rebuild_king.py in a new isolated directory")
    static = json.loads((REPORTS / "king-4a/export.json").read_text(encoding="utf8"))
    rig = json.loads((REPORTS / "king-4b/rig.json").read_text(encoding="utf8"))
    for key in ("king", "king_throne", "sword", "scabbard"):
        if static[key]["sha256"] != REFERENCE[f"king-4a/{key}.glb"]:
            raise ValueError(key)
    if rig["sha256"] != REFERENCE["king-4b/king.glb"]:
        raise ValueError("Wrong 4B export")
    verify(ASSETS / "characters/king/model.blend", static["king"]["modelSha256"])
    if rig["source"] != static["king"]["modelSha256"]:
        raise ValueError("Wrong 4B source")
    inputs = {"characters/king": rig["rig"]}
    for key in ("king_throne", "sword", "scabbard"):
        inputs["props/" + key] = static[key]["modelSha256"]
    build(inputs=inputs)
    verify(REPORTS / "king-4c/motion.glb", REFERENCE["king-4c/motion.glb"])
    run(20, inputs=inputs)


if __name__ == "__main__":
    check()
