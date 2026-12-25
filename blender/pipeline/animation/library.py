"""Clip ranges on an editable SCENE timeline. Endpoints are inclusive."""

import itertools
from math import dist


def clip(group, label, start, end, entry, exit, beats=(), *, loop=False):
    if not 0 <= start < end or (loop and entry != exit):
        raise ValueError((start, end, entry, exit))
    markers = [(0, "Start"), *beats, (end - start, "End")]
    if any(a >= b for (a, _), (b, _) in itertools.pairwise(markers)):
        raise ValueError(markers)
    return {
        "group": group,
        "label": label,
        "start": start,
        "end": end,
        "duration": (end - start) / 30,
        "entry": entry,
        "exit": exit,
        "loop": loop,
        "markers": [{"frame": f, "seconds": f / 30, "name": n} for f, n in markers],
    }


def walk(start):
    # Same phase() clock for both rigs. The named side is the supporting foot.
    return clip(
        "Locomotion",
        "Đi 60 mm",
        start,
        start + 120,
        "Stand",
        "Stand",
        [(18 + 14 * i, "Support_" + ("R" if i % 2 == 0 else "L")) for i in range(7)],
    )


def check_root(name, first, last):
    goal = {"Walk": (0, -60, 0), "StandUp": (0, -23, 0), "SitDown": (0, 23, 0)}
    yaw = {"TurnLeft": 90, "TurnRight": -90, "LiftLeft": 90, "LiftRight": -90}.get(
        name, 0
    )
    delta = [b - a for a, b in zip(first, last, strict=True)]
    if dist(delta, (*goal.get(name, (0, 0, 0)), yaw)) > 0.002:
        raise ValueError((name, delta))
