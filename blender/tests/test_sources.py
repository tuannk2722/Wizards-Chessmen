import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.sources import ASSETS, INDEX, M3B, QUEEN, digest, master, verify
from tools.import_sources import CHECKSUM


class SourceTests(unittest.TestCase):
    def test_inventory(self):
        verify(INDEX / "m3b.sha256", CHECKSUM)
        self.assertEqual(len(M3B), 55)
        for name in M3B:
            if (
                name.startswith(("centered/", "rest-masters/", "posed-targets/"))
                or name == "lineup/manifest.json"
            ):
                master("m3b/" + name)
            elif name.startswith("originals/"):
                verify(ASSETS / name, M3B[name])
        for name in QUEEN["retopo04"]:
            master("retopo04/" + name)
        for name, checksum in QUEEN["rig05"].items():
            verify(ASSETS / "originals/rig05" / name, checksum)

    def test_no_fallback_to_prior_outputs(self):
        for key in (
            "rig05/queen.blend",
            "validation/latest/queen.blend",
            "retopo04/../other.blend",
        ):
            with self.assertRaises((KeyError, ValueError)):
                master(key)

    def test_missing_and_changed_file(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "sample"
            path.write_bytes(b"source")
            good = digest(path)
            path.write_bytes(b"changed")
            with self.assertRaises(ValueError):
                verify(path, good)
            path.unlink()
            with self.assertRaises(ValueError):
                verify(path, good)
