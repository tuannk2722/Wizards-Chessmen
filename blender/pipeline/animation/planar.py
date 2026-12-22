"""Two-link leg in the sagittal plane. Complex vectors encode (Y, Z)."""

from cmath import phase, rect
from math import acos


def planted_leg(upper, lower, target):
    """Return local FK pitches in radians, keeping the foot level."""
    if not upper or not lower:
        raise ValueError("Zero-length leg segment")
    cosine = (abs(target) ** 2 - abs(upper) ** 2 - abs(lower) ** 2) / (
        2 * abs(upper) * abs(lower)
    )
    if abs(cosine) > 1.00001:
        raise ValueError(f"Unreachable foot target {target}")
    bend = acos(max(-1, min(1, cosine))) - phase(lower / upper)
    thigh = phase(target / (upper + lower * rect(1, bend)))
    return thigh, bend, -thigh - bend
