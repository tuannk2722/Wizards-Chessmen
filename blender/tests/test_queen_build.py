import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tools import build, rebuild_queen


class QueenBuildTests(unittest.TestCase):
    @patch("tools.rebuild_queen.stage")
    @patch("tools.rebuild_queen.shutil.which", return_value="npm.cmd")
    @patch("tools.rebuild_queen.subprocess.run")
    def test_rebuild_stops_before_web_on_failed_export(self, run, which, stage):
        destination = Path("isolated")
        failure = subprocess.CalledProcessError(1, "blender")
        run.side_effect = [None, None, None, None, failure]
        with self.assertRaises(subprocess.CalledProcessError):
            rebuild_queen.run(destination)
        stage.assert_called_once_with(destination)
        self.assertEqual(run.call_count, 5)
        self.assertEqual(
            run.call_args_list[0].kwargs["cwd"], destination / "web-preview"
        )
        for call in run.call_args_list[1:]:
            self.assertEqual(call.kwargs, {"cwd": destination, "check": True})
            self.assertIn("--disable-autoexec", call.args[0])
        self.assertIn("blender/tools/export_motion.py", run.call_args.args[0])

    def test_dispatch_validates_config_before_preparing(self):
        prepare = Mock()
        with (
            tempfile.TemporaryDirectory() as temp,
            patch.object(build, "ASSETS", Path(temp)),
            patch.dict(build.PREPARERS, {"queen": prepare}),
        ):
            config = Path(temp) / "characters/queen/character.json"
            config.parent.mkdir(parents=True)
            for key, version in (("stale", 1), ("queen", 2)):
                config.write_text(json.dumps({"id": key, "schemaVersion": version}))
                with self.assertRaises(ValueError):
                    build.build("queen")
            with self.assertRaises(ValueError):
                build.build("../queen")
            prepare.assert_not_called()
            spec = json.loads(
                (
                    Path(__file__).resolve().parents[2]
                    / "assets/characters/queen/character.json"
                ).read_text(encoding="utf8")
            )
            config.write_text(json.dumps(spec))
            build.build("queen")
            prepare.assert_called_once_with(spec | spec["extensions"])

    def test_v2_rejects_overrides_unknown_inputs_and_repeated_parts(self):
        from pipeline.character import load_character

        config = build.ASSETS / "characters/queen/character.json"
        data = json.loads(config.read_text(encoding="utf8"))
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "character.json"
            for patch in (
                {"schemaVersion": 1},
                {"source": "retopo04/../rest.blend"},
                {"collections": {"COL_Body": ["Body", "Body"]}},
                {"extensions": data["extensions"] | {"root": "wrong"}},
                {"extensions": data["extensions"] | {"defaultPose": "wrong"}},
                {"anatomy": "legacy"},
            ):
                path.write_text(json.dumps(data | patch))
                with self.subTest(change=list(patch)), self.assertRaises(ValueError):
                    load_character(path, "queen")

    def test_clean_stage_refuses_existing_outputs(self):
        with tempfile.TemporaryDirectory() as temp:
            destination = Path(temp) / "clean"
            rebuild_queen.stage(destination)
            self.assertEqual(
                sorted(p.name for p in destination.rglob("*.blend")),
                ["rest.blend", "seat.blend"],
            )
            self.assertFalse(any(destination.rglob("*.glb")))
            for folder in (
                "validation",
                "web-preview/.draft",
                "web-preview/node_modules",
            ):
                self.assertFalse((destination / folder).exists())
            for name in (
                "blender/characters/queen/rig_checks.py",
                "blender/pipeline/export/authoring.py",
                "web-preview/package-lock.json",
                "assets/characters/queen/studies.json",
                "assets/characters/character.schema.json",
                "blender/characters/queen/front_anatomy.py",
            ):
                self.assertTrue((destination / name).is_file(), name)
            with self.assertRaises(FileExistsError):
                rebuild_queen.stage(destination)
