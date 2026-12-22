"""Compare two temporary binds, using the same FK targets. Never publish a rig."""

import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.queen import bind_study as study
from characters.queen import binding, prepare, shoulder
from pipeline.character import load_character
from pipeline.geometry.inspect_mesh import positions, values
from pipeline.rigging.skin import skin
from pipeline.sources import ASSETS, REPORTS, digest, master
from pipeline.validation.bind import measure
from pipeline.validation.static import corners

DIRECTORY = ASSETS / "characters/queen"
MODEL = master("retopo04/rest.blend")
OUT = REPORTS / "queen-bind"
STEPS = 6


def open_scene(path):
    bpy.ops.wm.open_mainfile(filepath=str(path), load_ui=False, use_scripts=False)
    return bpy.context.scene


def reference_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    spec = load_character(DIRECTORY / "character.json", "queen")
    guides = prepare.anatomy(spec)
    scene = open_scene(MODEL)
    for key, part in spec["referenceParts"].items():
        obj = scene.objects[key]
        obj.name = obj.data.name = part["name"]
        layer = "COL_" + part["layer"].title()
        if layer not in scene.collection.children:
            scene.collection.children.link(bpy.data.collections.new(layer))
        for col in list(obj.users_collection):
            col.objects.unlink(obj)
        scene.collection.children[layer].objects.link(obj)
    prepare.prepare(scene.objects[spec["root"]], guides, spec["referenceParts"])
    bpy.context.view_layer.update()
    return scene


def inputs(spec):
    refs, faces, uv = {}, {}, {}
    for key in ("rest", "flex", "seat"):
        scene = open_scene(master(spec["referencePoses"][key]["source"]))
        refs[key] = {}
        for part, config in spec["referenceParts"].items():
            name = config["name"]
            xyz, triangles, tex = corners(scene.objects[part])
            refs[key][name] = xyz
            if key == "rest":
                faces[name], uv[name] = triangles, tex
            else:
                np.testing.assert_array_equal(faces[name], triangles)
                np.testing.assert_array_equal(uv[name], tex)
    guides = prepare.anatomy(spec)
    scene = reference_scene()
    prepare.verify_saved(scene, guides)
    for name, point in guides.items():
        np.testing.assert_allclose(scene.objects[name].location, point, atol=1e-8)
    edges = {}
    for name, source in refs["rest"].items():
        obj = scene.objects[name]
        if (
            obj.modifiers
            or obj.data.shape_keys
            or obj.vertex_groups
            or obj.matrix_world != Matrix.Identity(4)
        ):
            raise ValueError(f"Rebuild the static model before testing {name}")
        xyz, triangles, tex = corners(obj)
        np.testing.assert_array_equal(xyz, source)
        np.testing.assert_array_equal(triangles, faces[name])
        np.testing.assert_array_equal(tex, uv[name])
        edges[name] = values(obj.data.edges, "vertices", 2)
    return refs, faces, edges, binding.skeleton(guides)


def armature(scene, bones, bind):
    data = bpy.data.armatures.new("Study")
    rig = bpy.data.objects.new("Study", data)
    scene.collection.objects.link(rig)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    for name, (parent, head, tail) in bones.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = data.edit_bones[parent]
        bone.transform(bind[name])
    bpy.ops.object.mode_set(mode="OBJECT")
    data.display_type = "STICK"
    rig.show_in_front = True
    return rig


def set_pose(rig, target, rest, frame):
    matrices = {n: target[n] @ r for n, r in rest.items()}
    for bone in rig.pose.bones:
        desired = matrices[bone.name]
        local = bone.bone.matrix_local
        if bone.parent:
            desired = matrices[bone.parent.name].inverted() @ desired
            local = bone.parent.bone.matrix_local.inverted() @ local
        bone.matrix_basis = local.inverted() @ desired
        bone.keyframe_insert(data_path="location", frame=frame)
        bone.keyframe_insert(data_path="rotation_quaternion", frame=frame)


def evaluated(scene, names):
    graph = bpy.context.evaluated_depsgraph_get()
    return {n: positions(scene.objects[n].evaluated_get(graph)) * 1000 for n in names}


def export_probe(path, parts, records):
    scene = open_scene(path)
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for name in ["Study", *parts]:
        scene.objects[name].select_set(True)
    glb = path.with_suffix(".glb")
    bpy.ops.export_scene.gltf(
        filepath=str(glb),
        export_format="GLB",
        use_selection=True,
        export_yup=True,
        export_tangents=True,
        export_animations=True,
        export_animation_mode="SCENE",
        export_force_sampling=True,
        export_frame_range=True,
        export_armature_object_remove=True,
    )
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.fps = 30
    bpy.ops.import_scene.gltf(filepath=str(glb))
    for row in records:
        scene.frame_set(row["frame"])
        for name, xyz in evaluated(scene, parts).items():
            bounds = [xyz.min(0), xyz.max(0)]
            np.testing.assert_allclose(
                bounds,
                row["boundsMm"][name],
                atol=0.001,
                err_msg=f"GLB {name} frame {row['frame']}",
            )
    return digest(glb)


def run(key, refs, faces, edges, bones, parts):
    scene = reference_scene()
    scene.name = "Study_" + key
    body = scene.objects["Body"]
    original_count = shoulder.tailor(scene)
    rest, faces, edges = refs["rest"].copy(), faces.copy(), edges.copy()
    for part in parts:
        rest[part], faces[part], _ = corners(scene.objects[part])
    edges["Body"] = values(body.data.edges, "vertices", 2)
    if original_count != len(refs["rest"]["Body"]):
        raise ValueError("Unexpected original body")
    bind = study.transforms(
        bones, study.LOADS["horizontal" if key == "T" else "diagonal"]
    )
    rig = armature(scene, bones, bind)
    base = {b.name: bind[b.name].inverted() @ b.matrix_local for b in rig.data.bones}
    masks = {}
    for name, xyz in rest.items():
        obj = scene.objects[name]
        skin(obj, rig, xyz, binding.influences(name, xyz), bind)
        masks[name] = (
            study.regions(xyz) if name == "Body" else {"all": np.ones(len(xyz), bool)}
        )
    scene.frame_start = 1
    scene.render.fps = 30
    samples = list(study.samples(STEPS))
    scene.frame_end = len(samples)
    for frame, (_, _, load) in enumerate(samples, 1):
        set_pose(rig, study.transforms(bones, load), base, frame)
    for frame, (test, step, _) in enumerate(samples, 1):
        if step == STEPS or frame == 1:
            scene.timeline_markers.new(test, frame=frame)
    records = []
    for frame, (name, step, load) in enumerate(samples, 1):
        if not step and frame > 1:
            continue
        scene.frame_set(frame)
        targets = study.transforms(bones, load)
        for bone in rig.pose.bones:
            np.testing.assert_allclose(
                bone.matrix, targets[bone.name] @ base[bone.name], atol=2e-6
            )
        pts = evaluated(scene, parts)
        if key == "T" and frame == 1:
            for part, xyz in pts.items():
                np.testing.assert_allclose(xyz, rest[part], rtol=0, atol=0.001)
        result = measure(
            pts, rest, faces, edges, masks, refs.get(name) if step == STEPS else None
        )
        records.append(dict(frame=frame, test=name, step=step, **result))
        if step in (0, STEPS):
            print(
                key,
                name,
                result["intersections"],
                round(result["strainPct"]["Body"]["shoulder"]["p95"], 2),
                round(result["boundsMm"]["Skirt"][0][2], 2),
                flush=True,
            )
    scene.frame_set(1 if key == "T" else 1 + STEPS)
    bpy.context.preferences.filepaths.save_version = 0
    path = OUT / (key + ".blend")
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    return records, export_probe(path, parts, records)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    spec = load_character(DIRECTORY / "character.json", "queen")
    refs, faces, edges, bones = inputs(spec)
    report = {
        "modelSha256": digest(MODEL),
        "blender": bpy.app.version_string,
        "steps": STEPS,
        "loads": study.LOADS,
        "candidates": {},
        "glbSha256": {},
        "failedSamples": {},
    }
    for key in ("T", "A"):
        rows, checksum = run(key, refs, faces, edges, bones, list(refs["rest"]))
        report["candidates"][key] = rows
        report["glbSha256"][key] = checksum
        report["failedSamples"][key] = [r["frame"] for r in rows if r["intersections"]]
        print(key, "samples with intersections:", report["failedSamples"][key])
    (OUT / "measurements.json").write_text(
        json.dumps(report, allow_nan=False), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
