import json
import sys
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from characters.king.contacts import check_contacts
from pipeline.sources import ASSETS
from tools import build


class KingTests(unittest.TestCase):
    def test_king_dispatch_and_layers(self):
        spec = json.loads(
            (ASSETS / "characters/king/character.json").read_text(encoding="utf8")
        )
        self.assertIs(build.PREPARERS["king"], build.prepare_king)
        prepare = Mock()
        with patch.dict(build.PREPARERS, {"king": prepare}):
            build.build("king")
        prepare.assert_called_once_with(spec)
        self.assertCountEqual(
            spec["collections"]["COL_Body"], ["Body", "Crown", "HairBeard"]
        )
        self.assertCountEqual(
            spec["collections"]["COL_Clothing"],
            ["Tunic", "Belt", "Robe", "Sleeve_L", "Sleeve_R", "Cloak"],
        )

    def test_contacts_are_specific_to_rest_seams(self):
        for pair in ("Sleeve_L/Body", "Body/Sleeve_R"):
            check_contacts({pair: (2, [0, 0, 80], [0, 0, 83])})
            with self.assertRaises(ValueError):
                check_contacts({pair: (2, [0, 0, 56], [0, 0, 83])})
        for pair in ("Robe/Body", "Cloak", "Sleeve_R/Sleeve_L", "Body"):
            with self.assertRaises(ValueError):
                check_contacts({pair: (1, [0, 0, 81], [0, 0, 81])})

    def test_cloak_follows_only_the_matching_upper_arm(self):
        for side, x in (("L", 22), ("R", -22)):
            pair = "Cloak/Sleeve_" + side
            check_contacts({pair: (1, [x, 1, 69], [x, 2, 76])})
            for point in ([-x, 1, 70], [x, 1, 63], [x, 8, 70]):
                with self.assertRaises(ValueError):
                    check_contacts({pair: (1, point, point)})
