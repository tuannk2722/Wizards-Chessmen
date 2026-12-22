"""Bake only deformation bones and verify every imported QA frame."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from motion_queen import OUT, digest, evaluate, open_scene, standing
from pipeline.export.motion import bake_selected
from pipeline.geometry.inspect_mesh import positions
from pipeline.rigging.skin import check_binding
from pipeline.sources import master


def export_motion(scene, rows, morphs, directory=None, stem="motion", props=()):
    directory = directory or OUT
    scene.frame_set(0)
    bpy.ops.object.mode_set(mode="OBJECT")
    bpy.ops.object.select_all(action="DESELECT")
    # In glTF the skin follows its joints, not the mesh node's parent.
    # Keep QueenRoot above the skeleton only. Work on the unsaved export copy.
    parts = standing.PARTS
    extra = ("ThroneRoot", "ThroneMesh", "Grip_L", "Grip_R") if morphs else ()
    for name in ("QueenRoot", "ARM_Queen", *parts, *extra, *props):
        obj = scene.objects[name]
        if name in parts:
            check_binding(obj, scene.objects["ARM_Queen"])
            if morphs and obj.data.shape_keys:
                # Replace rig-local drivers on this copy with sampled weights.
                keys = obj.data.shape_keys
                correctives = list(keys.key_blocks)[1:]
                keys.animation_data_clear()
                for frame, weights in enumerate(morphs):
                    for key, value in zip(correctives, weights[name], strict=True):
                        key.value = value
                        key.keyframe_insert(data_path="value", frame=frame)
            elif obj.data.shape_keys:
                raise ValueError(f"Unexpected shape keys: {name}")
        obj.select_set(True)
    path = directory / (stem + ".pending.glb")
    bake_selected(path, tangents=True, optimize=False)
    fps = scene.render.fps
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = fps
    bpy.ops.import_scene.gltf(filepath=str(path))
    # The importer can create an Empty sharing the name of a morph mesh.
    if morphs:
        for name in morphs[0]:
            (mesh,) = (
                o for o in scene.objects if o.type == "MESH" and o.data.name == name
            )
            if mesh != scene.objects[name]:
                scene.objects[name].name = name + "_parent"
                mesh.name = name
    for frame, bounds in enumerate(rows):
        scene.frame_set(frame)
        pts = evaluate(scene, parts)
        if morphs:
            pts["ThroneMesh"] = positions(scene.objects["ThroneMesh"]) * 1000
            for name, expected in morphs[frame].items():
                keys = list(scene.objects[name].data.shape_keys.key_blocks)[1:]
                np.testing.assert_allclose(
                    [k.value for k in keys], expected, atol=0.0001
                )
        for name in props:
            matrix = scene.objects[name].matrix_world
            np.testing.assert_allclose(
                matrix, bounds[name], atol=0.00001, err_msg=f"{name} {frame}"
            )
        for name, xyz in pts.items():
            np.testing.assert_allclose(
                [xyz.min(0), xyz.max(0)],
                bounds[name],
                atol=0.005,
                err_msg=f"GLB {name} frame {frame}",
            )
    result = digest(path)
    path.replace(directory / (stem + ".glb"))
    return result


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if args not in ([], ["--posture"], ["--standing"]):
        raise ValueError("Expected --standing, --posture or no arguments")
    posture = args == ["--posture"]
    if posture:
        from posture_queen import OUT
        from props.throne import THRONE, ensure_approved
    report = json.loads((OUT / "motion.json").read_text(encoding="utf-8"))
    path = OUT / "motion.blend"
    if posture and (
        report["throne"] != digest(THRONE)
        or len(report["morphs"]) != len(report["frames"])
    ):
        raise ValueError("Run the posture check first")
    if (
        report["failures"]
        or report["source"] != digest(master("retopo04/rest.blend"))
        or report["blend"] != digest(path)
    ):
        raise ValueError("Run the mobility check first")
    if posture:
        ensure_approved()
    if report.get("sculpt") != standing.source_hashes():
        raise ValueError("Rebuild exercise after changing the standing mesh or rig")
    if args == ["--standing"]:
        previous = json.loads((OUT / "export.json").read_text(encoding="utf-8"))
        if previous["blend"] != report["blend"] or previous["glb"] != digest(
            OUT / "motion.glb"
        ):
            raise ValueError("Re-export the 3A exercise first")
        report["glb"] = previous["glb"]
    else:
        report["glb"] = export_motion(
            open_scene(path), report["frames"], report.get("morphs")
        )
    if not posture:
        report.update(standing.review(OUT))
    (OUT / "export.json").write_text(
        json.dumps(report, ensure_ascii=False), encoding="utf-8"
    )
