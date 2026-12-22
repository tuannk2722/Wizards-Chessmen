import argparse
import ast
import io
import json
import os
import shutil
import sys
import tempfile
import unittest
from importlib.util import find_spec
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.rigging.humanoid import DIGITS, finger_chains, hand_channels, leg_chain
from pipeline.sources import ROOT, digest
from pipeline.validation.rebuild import trial_options
from pipeline.validation.runtime import verify_runtime, verify_trial


class RebuildOptionsTests(unittest.TestCase):
    def test_qa_requires_isolation_and_default_clears_inherited_override(self):
        def parse(*args):
            parser = argparse.ArgumentParser()
            parser.add_argument("destination", type=Path)
            with patch.object(sys, "argv", ["rebuild", *args]):
                return trial_options(parser)

        key = "CHESSMEN_QA_REFERENCE"
        with patch.dict(os.environ, {key: "untrusted"}):
            self.assertIsNone(parse("clean")[1])
            self.assertNotIn(key, os.environ)
            for destination, count in (("validation", "2"), ("artifacts/test", "0")):
                with (
                    patch.object(sys, "stderr", io.StringIO()),
                    self.assertRaises(SystemExit),
                ):
                    parse(str(ROOT / destination), "--qa-threads", count)
                self.assertNotIn(key, os.environ)
            dest = ROOT / "artifacts/test"
            self.assertEqual(parse(str(dest), "--qa-threads", "2"), (dest, 2))
            self.assertEqual(Path(os.environ[key]), ROOT / "validation/latest")


class DependencyTests(unittest.TestCase):
    def test_pipeline_does_not_import_characters(self):
        root = Path(__file__).resolve().parents[1] / "pipeline"
        for path in root.rglob("*.py"):
            tree = ast.parse(path.read_text(encoding="utf8"))
            for node in ast.walk(tree):
                if isinstance(node, ast.Import):
                    names = [alias.name for alias in node.names]
                elif isinstance(node, ast.ImportFrom):
                    names = [node.module or ""]
                else:
                    continue
                for name in names:
                    self.assertNotIn("characters", name.split("."), str(path))


class HumanoidTests(unittest.TestCase):
    def test_joint_order_and_character_endpoints(self):
        paths = {d: range(4) for d in DIGITS}
        for side in ("L", "R"):
            links = list(finger_chains(side, paths))
            self.assertEqual(len(links), 15)
            self.assertEqual(links[3], (f"Index_01_{side}", f"Hand_{side}", 0, 1))
            self.assertEqual(
                links[-1], (f"Little_03_{side}", f"Little_02_{side}", 2, 3)
            )
        self.assertEqual(
            list(leg_chain("R", 5, 6, 7, 8)),
            [
                ("Thigh_R", "Pelvis", 5, 6),
                ("Shin_R", "Thigh_R", 6, 7),
                ("Foot_R", "Shin_R", 7, 8),
            ],
        )
        for bad in (dict(reversed(paths.items())), paths | {"Ring": range(3)}):
            with self.assertRaises(ValueError):
                list(finger_chains("R", bad))

    def test_thumb_xyz_and_four_fingers_xy(self):
        channels = list(hand_channels(range(33)))
        self.assertEqual(len(channels), 15)
        self.assertEqual(channels[2], ("Thumb_03", 6, 7, 8))
        self.assertEqual(channels[3], ("Index_01", 9, 10, 0))
        self.assertEqual(channels[-1], ("Little_03", 31, 32, 0))
        for length in (32, 34):
            with self.assertRaises(ValueError):
                list(hand_channels(range(length)))

    @unittest.skipUnless(find_spec("numpy"), "Skinning requires NumPy")
    def test_finger_preserves_partial_palm_weight_and_neighbours(self):
        import numpy as np
        from pipeline.rigging.skin import split_finger

        groups = {"Hand_L": np.array([0.5, 1.0, 0.75])}
        split_finger(
            groups, "L", "Ring", [0, 2], *np.array([[0.8, 1], [0.6, 1], [0.2, 1]])
        )
        np.testing.assert_allclose(sum(groups.values()), [0.5, 1, 0.75])
        np.testing.assert_allclose(groups["Hand_L"], [0.1, 1, 0])
        np.testing.assert_allclose(groups["Ring_03_L"], [0.1, 0, 0.75])


class RuntimeTests(unittest.TestCase):
    @unittest.skipUnless(shutil.which("node"), "Requires Node")
    def test_semantic_comparison_is_only_for_disposable_qa(self):
        import struct

        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            script = Path("web-preview/scripts/glb.mjs")
            (root / script).parent.mkdir(parents=True)
            shutil.copyfile(ROOT / script, root / script)
            ref = root / "reference"
            ref.mkdir()
            clip = root / "validation/latest/clip.glb"
            clip.parent.mkdir(parents=True)

            def model(generator):
                data = {
                    "asset": {"version": "2.0", "generator": generator},
                    "buffers": [{"byteLength": 4}],
                    "bufferViews": [{"buffer": 0, "byteLength": 4}],
                    "meshes": [],
                }
                raw = json.dumps(data).encode()
                raw += b" " * (-len(raw) % 4)
                return (
                    struct.pack(
                        "<4sIII4s", b"glTF", 2, 32 + len(raw), len(raw), b"JSON"
                    )
                    + raw
                    + struct.pack("<I4sI", 4, b"BIN\0", 0)
                )

            original = ref / clip.name
            original.write_bytes(model("A"))
            sha = digest(original)
            clip.write_bytes(model("B"))
            with (
                patch.dict(os.environ, {"CHESSMEN_QA_REFERENCE": ""}),
                self.assertRaises(ValueError),
            ):
                verify_trial(clip, sha, clip.name, workspace=root)
            with patch.dict(os.environ, {"CHESSMEN_QA_REFERENCE": str(ref)}):
                verify_trial(clip, sha, clip.name, workspace=root)
                (root / ".git").mkdir()
                with self.assertRaises(ValueError):
                    verify_trial(clip, sha, clip.name, workspace=root)

    def test_drift_before_replacement(self):
        with tempfile.TemporaryDirectory() as temp:
            folder = Path(temp)
            path = folder / "clip.glb"
            path.write_bytes(b"approved")
            expected = {"level": 20, "geometry": "bind", "triangles": {"Body": 20}}
            lock = dict(**expected, sha256={path.name: digest(path)})
            args = dict(**expected, payloads=[path.name])
            verify_runtime(folder, lock, **args)
            lock["props"] = {"Sword": 3}
            with self.assertRaises(ValueError):
                verify_runtime(folder, lock, **args)
            args["props"] = lock["props"]
            verify_runtime(folder, lock, **args)
            for change in [
                {"level": 16},
                {"geometry": "new"},
                {"triangles": {"Body": 19}},
                {"props": {"Sword": 4}},
                {"payloads": []},
            ]:
                with self.subTest(change=change), self.assertRaises(ValueError):
                    verify_runtime(folder, lock, **(args | change))
            path.write_bytes(b"changed")
            with self.assertRaises(ValueError):
                verify_runtime(folder, lock, **args)
