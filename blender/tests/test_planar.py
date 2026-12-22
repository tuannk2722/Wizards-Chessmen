import sys
import unittest
from cmath import rect
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.animation.planar import planted_leg


class PlantTests(unittest.TestCase):
    def test_level_foot_with_offset_knee(self):
        upper, lower = -0.45 - 25j, 1.2 - 20j
        for target in (upper + lower, -22 - 28j, -14 - 39j, -6 - 44j):
            with self.subTest(target=target):
                hip, knee, foot = planted_leg(upper, lower, target)
                self.assertAlmostEqual(hip + knee + foot, 0)
                ankle = upper * rect(1, hip) + lower * rect(1, hip + knee)
                self.assertAlmostEqual(ankle, target)

    def test_invalid_chain_and_unreachable_targets(self):
        for args in [(0, -2j, -1j), (-3j, -2j, -6j), (-3j, -2j, -0.1j)]:
            with self.assertRaises(ValueError):
                planted_leg(*args)
