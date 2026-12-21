"""Bilateral FK chains and the ordered hand channels shared by humanoid rigs."""

from itertools import pairwise

DIGITS = ("Thumb", "Index", "Middle", "Ring", "Little")


def leg_chain(side, hip, knee, ankle, toe):
    """Emit child, parent and endpoints in the character's own bind space."""
    parent = "Pelvis"
    for part, (head, tail) in zip(
        ("Thigh", "Shin", "Foot"), pairwise((hip, knee, ankle, toe)), strict=True
    ):
        name = part + "_" + side
        yield name, parent, head, tail
        parent = name


def finger_chains(side, paths):
    if tuple(paths) != DIGITS or any(len(path) != 4 for path in paths.values()):
        raise ValueError("Expected five ordered paths of three phalanges")
    for digit, path in paths.items():
        parent = "Hand_" + side
        for k, (head, tail) in enumerate(pairwise(path), 1):
            name = f"{digit}_{k:02d}_{side}"
            yield name, parent, head, tail
            parent = name


def hand_channels(pose):
    """Local degrees before mirroring. Thumb uses XYZ, other joints use XY."""
    if len(pose) != 33:
        raise ValueError("Expected 33 hand channels")
    offset = 0
    for digit in DIGITS:
        width = 3 if digit == "Thumb" else 2
        for k in range(1, 4):
            x, y = pose[offset : offset + 2]
            z = pose[offset + 2] if width == 3 else 0
            yield f"{digit}_{k:02d}", x, y, z
            offset += width
