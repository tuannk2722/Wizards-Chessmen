"""QA only. Check the fresh build against approved exports before animation."""

import json
import sys
from pathlib import Path

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from motion_king import build
from pipeline.sources import ASSETS, REPORTS, ROOT, verify
from pipeline.validation.runtime import verify_trial
from rebuild_king import REFERENCE
from runtime_king import run


def check():
    if (ROOT / ".git").exists() or (ASSETS / "characters/queen").exists():
        raise ValueError("Run rebuild_king.py in a new isolated directory")
    static = json.loads((REPORTS / "king-4a/export.json").read_text(encoding="utf8"))
    rig = json.loads((REPORTS / "king-4b/rig.json").read_text(encoding="utf8"))
    for key in ("king", "king_throne", "sword", "scabbard"):
        name = f"king-4a/{key}.glb"
        verify(REPORTS / name, static[key]["sha256"])
        verify_trial(REPORTS / name, REFERENCE[name], name)
    name = "king-4b/king.glb"
    verify(REPORTS / name, rig["sha256"])
    verify_trial(REPORTS / name, REFERENCE[name], name)
    verify(ASSETS / "characters/king/model.blend", static["king"]["modelSha256"])
    if rig["source"] != static["king"]["modelSha256"]:
        raise ValueError("Wrong 4B source")
    inputs = {"characters/king": rig["rig"]}
    for key in ("king_throne", "sword", "scabbard"):
        inputs["props/" + key] = static[key]["modelSha256"]
    build(inputs=inputs)
    verify_trial(
        REPORTS / "king-4c/motion.glb",
        REFERENCE["king-4c/motion.glb"],
        "king-4c/motion.glb",
    )
    run(20, inputs=inputs)


if __name__ == "__main__":
    check()
