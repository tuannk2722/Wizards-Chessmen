"""4D comparison meshes. Reduce in memory before binding the 4C correctives."""

import json
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from characters.king.binding import weights
from characters.king.garments import shell
from motion_king import LOCKS, build
from pipeline.geometry.inspect_mesh import inspect_mesh, positions
from pipeline.geometry.reduction import check_closed, collapse
from pipeline.rigging.skin import check_weights, skin
from pipeline.sources import REPORTS, verify
from pipeline.validation.runtime import verify_runtime
from rig_king import APPROVED, KING

OUT = REPORTS / "king-4d"
# Independent of the character budget, identical across all three tests.
PROPS = {"SwordMesh": 4800, "ScabbardMesh": 3200, "KingThroneMesh": 12000}
RINGS = {12: ((12, 36), (10, 14)), 16: ((14, 42), (12, 16)), 20: ((16, 48), (14, 18))}
SHARES = {"Tunic": 5, "Belt": 2, "Crown": 7, "HairBeard": 9, "Cloak": 20}


def garment(obj, rig, dims):
    # The two skins share the 4A sampling grid. Keep both endpoints and
    # generate matching returns even at the lowest circumferential resolution.
    robe = obj.name == "Robe"
    grid = positions(obj).reshape(2, 99 if robe else 101, -1, 3).astype(float) * 1000
    h, w = dims
    rows = np.linspace(0, grid.shape[1] - 1, h).round().astype(int)
    cols = np.linspace(0, grid.shape[2], w, endpoint=False).round().astype(int)
    xyz, faces = shell(*grid[:, rows][:, :, cols])
    if obj.name == "Sleeve_R":
        faces = faces[:, ::-1]
    obj.modifiers.clear()
    obj.vertex_groups.clear()
    mesh = obj.data
    mesh.clear_geometry()
    mesh.from_pydata((xyz / 1000).tolist(), [], faces.tolist(), shade_flat=False)
    groups = weights(obj.name, xyz, None)
    skin(obj, rig, xyz, groups, dict.fromkeys(groups, np.eye(4)))


def build_level(level, out, *, inputs=LOCKS, normal_trial=False):
    counts = {}

    def measure(obj):
        data = inspect_mesh(obj)
        counts[obj.name] = data["triangles"]
        print(obj.name, counts[obj.name], flush=True)
        check_closed(obj)
        if obj.name not in PROPS:
            check_weights(obj)

    def character(scene):
        bpy.ops.object.select_all(action="DESELECT")
        robe, sleeve = RINGS[level]
        for name, dims in [("Robe", robe), ("Sleeve_L", sleeve), ("Sleeve_R", sleeve)]:
            obj = scene.objects[name]
            garment(obj, scene.objects["ARM_King"], dims)
            measure(obj)
        for name, percent in SHARES.items():
            obj = scene.objects[name]
            collapse(obj, level * 10 * percent)
            measure(obj)
        body = scene.objects["Body"]
        collapse(body, level * 1000 - sum(counts.values()), sole=0.00035)
        measure(body)
        if abs(sum(counts.values()) - level * 1000) > 4:
            raise ValueError(counts)
        bpy.context.view_layer.objects.active = scene.objects["ARM_King"]

        if normal_trial:
            from pipeline.sources import verify
            from runtime_bake import bake

            source = verify(
                KING / "model.blend", scene.objects["ARM_King"]["source_sha256"]
            )
            # The reduced robe catches rays from the lining below the belt.
            # Reserve atlas space for the rigid carving and face instead.
            bake(scene, source, out, ("Body", "HairBeard", "Crown", "Tunic"), "King")
            bpy.ops.object.select_all(action="DESELECT")
            bpy.context.view_layer.objects.active = scene.objects["ARM_King"]

    def props(scene):
        for name, budget in PROPS.items():
            obj = scene.objects[name]
            collapse(obj, budget, bound=False)
            measure(obj)
        bpy.context.view_layer.objects.active = scene.objects["ARM_King"]

    build(out, character, props, inputs=inputs, tangents=normal_trial)
    (out / "triangles.json").write_text(json.dumps(counts, indent=2))
    return counts


def run(level, *, inputs=LOCKS):
    out = OUT / str(level)
    if level != 20:
        build_level(level, out, inputs=inputs)
        return
    lock = json.loads((KING / "runtime-4d.json").read_text(encoding="utf8"))
    out.mkdir(parents=True, exist_ok=True)
    # motion_king derives the exported scene name from the tier directory.
    with TemporaryDirectory(dir=OUT) as temp:
        folder = Path(temp) / str(level)
        counts = build_level(level, folder, inputs=inputs)
        verify_runtime(
            folder,
            lock,
            level=level,
            geometry=APPROVED,
            triangles={n: c for n, c in counts.items() if n not in PROPS},
            props={n: counts[n] for n in PROPS},
            payloads=("motion.glb",),
        )
        report = json.loads((folder / "motion.json").read_text(encoding="utf8"))
        verify(folder / "motion.blend", report["blend"])
        verify(folder / "motion.glb", report["sha256"])
        for name in ("motion.blend", "motion.glb", "motion.json", "triangles.json"):
            (folder / name).replace(out / name)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :]
    if args == ["--normal-trial"]:
        from pipeline.sources import ROOT

        folder = ROOT / "artifacts/step0/normal/20"
        folder.mkdir(parents=True, exist_ok=False)
        counts = build_level(20, folder, normal_trial=True)
        lock = json.loads((KING / "runtime-4d.json").read_text())
        if counts != lock["triangles"] | lock["props"]:
            raise ValueError("Changed geometry budget")
    else:
        for level in args:
            run(int(level))
