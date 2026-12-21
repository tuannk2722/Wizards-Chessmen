"""Review a saved King against the M3B cameras in a disposable scene."""

import sys
from pathlib import Path

import bpy

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from audit_king import review
from pipeline.sources import ASSETS, ROOT


def render(model, folder):
    if Path(folder).name != folder or folder in ("", ".."):
        raise ValueError("Provide a new folder name under artifacts")
    out = ROOT / "artifacts" / folder
    out.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.open_mainfile(filepath=str(model), load_ui=False, use_scripts=False)
    for tag in ("rest", "body"):
        review(bpy.context.scene, tag, out)


if __name__ == "__main__":
    render(ASSETS / "characters/king/model.blend", sys.argv[sys.argv.index("--") + 1])
