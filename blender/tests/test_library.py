import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.animation.library import check_root, clip, walk


class LibraryTests(unittest.TestCase):
    def test_walk_uses_local_clock(self):
        queen, king = walk(302), walk(0)
        self.assertEqual(queen["markers"], king["markers"])
        self.assertEqual(queen["markers"][-1]["seconds"], 4)
        self.assertEqual(queen["duration"], 4)
        self.assertEqual(queen["markers"][1]["name"], "Support_R")
        self.assertFalse(queen["loop"])
        check_root("Walk", (0, -23, 0, 0), (0, -83, 0, 0))
        with self.assertRaises(ValueError):
            check_root("Walk", (0, 0, 0, 0), (0, -83, 0, 0))

    def test_no_duplicate_or_out_of_range_marker(self):
        for beats in ([(0, "Turn")], [(5, "A"), (5, "B")], [(31, "A")]):
            with self.assertRaises(ValueError):
                clip("Hands", "Nắm", 20, 50, "Touch", "Grip", beats)
        with self.assertRaises(ValueError):
            clip("Hands", "Nắm", 20, 50, "Touch", "Grip", loop=True)

    def test_throne_turn_ends_before_release(self):
        front = (0, 0, 0, 0)
        for side, yaw in (("Left", 90), ("Right", -90)):
            turned = (0, 0, 0, yaw)
            check_root("Lift" + side, front, turned)
            check_root("Release" + side, turned, turned)
            with self.assertRaises(ValueError):
                check_root("Release" + side, turned, front)
