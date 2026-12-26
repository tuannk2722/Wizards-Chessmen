"""Build the mounted actions from the pinned M3B and user reference."""

import json
import sys
from pathlib import Path

import bpy

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.knight.form import assemble, inspect
from characters.knight.motion import CLIPS, SOURCE, TURN, animate, prepare, reference
from knight_review import folder
from pipeline.character import load_character
from pipeline.export.authoring import save_model
from pipeline.export.motion import export_skinned
from pipeline.sources import ASSETS, digest, master


def run(out, level, horse):
    preview = level == "preview"
    path = out / (level + ".blend")
    out.mkdir(parents=True, exist_ok=True)
    if any(out.glob(level + ".*")) or (preview and (out / "knight.glb").exists()):
        raise FileExistsError(path)
    source = reference(horse)
    spec = load_character(ASSETS / "characters/knight/character.json", "knight")
    src = master(spec["source"])
    bpy.ops.wm.open_mainfile(filepath=str(src), load_ui=False, use_scripts=False)
    inspect(spec, original=True)
    rig = assemble(spec, preview=preview, bind=True)
    data = inspect(spec, preview=preview, rig=rig)
    if data["triangles"] != (1161083 if preview else 4862759):
        raise ValueError("Unexpected topology")
    soles = prepare(rig)
    animate(rig, source, soles)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    save_model(path)
    report = {
        "sourceSha256": digest(src),
        "horseSha256": SOURCE,
        "blendSha256": digest(path),
        "triangles": data["triangles"],
        "clips": CLIPS,
        "turn": TURN,
    }
    if preview:
        bpy.ops.object.select_all(action="SELECT")
        glb = out / "knight.glb"
        export_skinned(
            filepath=str(glb),
            export_format="GLB",
            use_selection=True,
            export_def_bones=True,
            export_animation_mode="ACTIONS",
            export_force_sampling=True,
            export_frame_range=False,
            export_armature_object_remove=True,
            export_optimize_animation_size=False,
        )
        report["glbSha256"] = digest(glb)
    path.with_suffix(".json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    take, level, horse = sys.argv[sys.argv.index("--") + 1 :]
    if level not in ("master", "preview"):
        raise ValueError(level)
    run(folder(take).parents[1] / "knight-motion" / take, level, Path(horse))
