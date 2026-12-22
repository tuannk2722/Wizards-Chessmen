"""Common measurements and weight fields for the Queen."""

import numpy as np

SIDES = {"L": 1, "R": -1}


def skeleton(points):
    bones = {"Pelvis": (None, (0, 0, 0.051), (0, 0, 0.059))}
    bones["SkirtUpper"] = ("Pelvis", (0, 0, 0.051), (0, 0, 0.026))
    bones["SkirtKnee"] = ("SkirtUpper", (0, -0.009, 0.036), (0, -0.010, 0.026))
    bones["SkirtHem"] = ("SkirtUpper", (0, 0, 0.026), (0, 0, 0.006))
    bones["SkirtBack"] = ("Pelvis", (0, 0.010, 0.026), (0, 0.010, 0.006))
    for side in SIDES:
        upper, lower = "UpperArm_" + side, "Forearm_" + side
        thigh, shin = "Thigh_" + side, "Shin_" + side
        arm = "R4." + side + "."
        leg = "R2." + side + "."
        bones[upper] = (
            "Pelvis",
            points[f"Guide.{side}_shoulder"],
            points[arm + "elbow"],
        )
        bones["Mantle_" + side] = (
            upper,
            points[f"Guide.{side}_shoulder"],
            points[arm + "elbow"],
        )
        bones[lower] = (upper, points[arm + "elbow"], points[arm + "wrist"])
        bones["Flare_" + side] = (lower, points[arm + "elbow"], points[arm + "wrist"])
        bones["Cuff_" + side] = (lower, points[arm + "elbow"], points[arm + "wrist"])
        bones["Hand_" + side] = (lower, points[arm + "wrist"], points[arm + "Middle.0"])
        bones[thigh] = ("Pelvis", points[f"Guide.{side}_hip"], points[leg + "knee"])
        bones[shin] = (thigh, points[leg + "knee"], points[leg + "ankle"])
    return bones


def ramp(x, low, high):
    t = np.clip((x - low) / (high - low), 0, 1)
    return t * t * (3 - 2 * t)


def influences(part, xyz):
    """Identical partitions in source space for both binds and every sample."""
    x, y, z = xyz.T
    weights = {}
    if part == "Skirt":
        front = 1 - ramp(y, -8, 9)
        leg = ramp(z, 58.8, 38)
        shin = ramp(z, 43, 9)
        knee = ramp(z, 52, 34)
        weights["SkirtUpper"] = front * leg * (1 - shin) * (1 - knee)
        weights["SkirtKnee"] = front * leg * (1 - shin) * knee
        hem = front * leg * shin + (1 - front) * ramp(z, 56, 1)
        back = ramp(y, 0, 9) * ramp(z, 34, 12)
        weights["SkirtHem"] = hem * (1 - back)
        weights["SkirtBack"] = hem * back
    for side, sign in SIDES.items():
        u = sign * x
        if part == "Sleeve_" + side:
            cuff = ramp(u, 18, 35)
            drape = ramp(u, 19.6, 33)
            flare = ramp(z, 70, 60)
            weights["Mantle_" + side] = 1 - cuff
            weights["Forearm_" + side] = cuff * (1 - drape)
            weights["Cuff_" + side] = cuff * drape * (1 - flare)
            weights["Flare_" + side] = cuff * drape * flare
        if part == "Body":
            arm = np.clip((u - 9) / 9, 0, 1) * ramp(z, 60, 62) * ramp(z, 81, 77)
            forearm = ramp(u, 18, 35)
            hand = ramp(u, 36, 42)
            weights["Mantle_" + side] = arm * (1 - forearm)
            weights["Forearm_" + side] = arm * (forearm - hand)
            weights["Hand_" + side] = arm * hand
            # Only the pelvis bridges the midline. Each free leg keeps its own chain.
            spread = 0.1 + 3.4 * ramp(z, 43, 46)
            split = ramp(u, -spread, spread)
            leg = split * ramp(z, 57, 43)
            shin = ramp(z, 32, 20)
            weights["Thigh_" + side] = leg * (1 - shin)
            weights["Shin_" + side] = leg * shin
    remainder = 1 - sum(weights.values())
    weights["Pelvis"] = np.where(remainder > 1e-6, remainder, 0)
    np.testing.assert_allclose(sum(weights.values()), 1, atol=1e-6)
    return weights
