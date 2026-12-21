"""Control-space timing and hand channels from 3A, 3B and 3C."""

from math import pi, sin


def ease(x, start, end):
    u = min(1, max(0, (x - start) / (end - start)))
    return u * u * (3 - 2 * u)


def rise_cycle(frame, last, stride):
    time = frame if frame <= 92 else (last - frame) * 92 / (last - 92)
    steps = (ease(time, 48, 61), ease(time, 65, 78))
    heights = tuple(2.25 * sin(pi * u) for u in steps)
    steps = tuple(stride * u for u in steps)
    rise = ease(time, 29, 66)
    advance = ease(time, 24, 56)
    bow = 24 * ease(time, 14, 34) * (1 - ease(time, 38, 76))
    if frame > 92:
        bow *= 0.89
    lean = -1.8 * (ease(time, 41, 49) - 2 * ease(time, 56, 66) + ease(time, 72, 81))
    return time, rise, advance, bow, lean, steps, heights


def interpolate(sections, rest):
    start = 0
    for label, keys in sections:
        prev, left = 0, rest
        for end, target in keys:
            right = rest | target
            for frame in range(prev, end):
                u = (frame - prev) / (end - prev)
                t = u * u * (3 - 2 * u)
                yield (
                    start + frame,
                    label,
                    {
                        key: (1 - t) * left.get(key, 0) + t * right.get(key, 0)
                        for key in sorted(left.keys() | right.keys())
                    },
                )
            prev, left = end, right
        start += prev
    yield start, label, rest


def envelope(t, a, b, c, d):
    return ease(t, a, b) - ease(t, c, d)


def mix(first, second, t):
    return tuple(a + (b - a) * t for a, b in zip(first, second, strict=True))


def finger_angles(pose):
    thumb, curls, fan = pose
    rotations = []
    # Precision and power grips set each joint instead of coupling all
    # three to a single curl. The four values follow the OVERHAND layout.
    if fan is None:
        for lateral, base, mid, tip in curls:
            rotations.extend((lateral, base, 0, mid, 0, tip))
        return (*thumb, *rotations)
    for j, curl in enumerate(curls):
        for k, angle in enumerate((38, 58, 42)):
            lateral = (j - 1.5) * 15 * fan if not k else -0.16 * angle * curl
            rotations.extend((lateral, angle * curl))
    return (*thumb, *rotations)
