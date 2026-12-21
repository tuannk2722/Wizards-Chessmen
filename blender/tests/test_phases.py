import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pipeline.animation.phases import finger_angles, interpolate, rise_cycle


class PhaseTests(unittest.TestCase):
    def test_rise_and_return_keep_at_least_one_support(self):
        for stride in (9.6, 13):
            rows = [rise_cycle(t, 196, stride) for t in range(197)]
            self.assertEqual(rows[0], rows[-1])
            self.assertEqual(rows[92][1:3], (1, 1))
            self.assertEqual(rows[92][-2], (stride, stride))
            for *_, steps, heights in rows:
                self.assertLess(min(heights), 1e-9)
                self.assertTrue(all(0 <= step <= stride for step in steps))

    def test_sections_return_to_rest(self):
        rest = {"elbow": 8}
        keys = [(10, {"elbow": 40}), (16, {})]
        rows = list(interpolate([("a", keys), ("b", keys)], rest))
        self.assertEqual([r[0] for r in rows], list(range(33)))
        self.assertEqual(rows[5][2]["elbow"], 24)
        self.assertEqual(rows[16][2], rest)
        self.assertEqual(rows[-1][2], rest)

    def test_independent_and_coupled_fingers_share_channels(self):
        thumb = tuple(range(9))
        manual = finger_angles((thumb, [(2, 4, 6, 8)] * 4, None))
        coupled = finger_angles((thumb, (1, 0, 0, 0), 0))
        for result in (manual, coupled):
            self.assertEqual(result[:9], thumb)
            self.assertEqual(len(result), 33)
        self.assertEqual(manual[9:15], (2, 4, 0, 6, 0, 8))
        self.assertEqual(coupled[10:15:2], (38, 58, 42))
        self.assertFalse(any(coupled[15:]))
