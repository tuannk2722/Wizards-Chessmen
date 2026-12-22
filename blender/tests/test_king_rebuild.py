import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import rebuild_king


class KingRebuildTests(unittest.TestCase):
    def test_clean_stage_only_has_two_inputs(self):
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp) / "clean"
            rebuild_king.stage(target)
            self.assertTrue(
                (target / "assets/characters/character.schema.json").is_file()
            )
            self.assertEqual(
                {
                    p.relative_to(target / "assets/masters").as_posix()
                    for p in target.rglob("*.blend")
                },
                set(rebuild_king.SOURCES),
            )
            self.assertFalse(any(target.rglob("*.glb")))
            for name in (
                "validation",
                "assets/characters/queen",
                "web-preview/.draft",
                "web-preview/node_modules",
            ):
                self.assertFalse((target / name).exists())
            with self.assertRaises(FileExistsError):
                rebuild_king.stage(target)

    @patch("tools.rebuild_king.stage")
    @patch("tools.rebuild_king.subprocess.run")
    def test_missing_reference_stops_before_motion(self, run, stage):
        with tempfile.TemporaryDirectory() as temp:
            target = Path(temp)
            with self.assertRaisesRegex(ValueError, "SHA-256"):
                rebuild_king.run(target)
            stage.assert_called_once_with(target)
            self.assertEqual(run.call_count, 3)
            for call in run.call_args_list:
                self.assertIn("--disable-autoexec", call.args[0])
                self.assertTrue(call.kwargs["check"])

    @patch("tools.rebuild_king.stage")
    @patch("tools.rebuild_king.subprocess.run")
    def test_failed_build_stops_before_rig(self, run, stage):
        run.side_effect = subprocess.CalledProcessError(1, "blender")
        with self.assertRaises(subprocess.CalledProcessError):
            rebuild_king.run(Path("isolated"))
        self.assertEqual(run.call_count, 1)
