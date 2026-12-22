"""Queen-specific landmark interpretation and FK loads, in metres and degrees."""

from math import radians

from characters.queen.binding import SIDES, ramp
from mathutils import Matrix, Vector

# Shoulder depression, elbow flexion, wrist bend, arm roll, hip flexion, wrist roll.
LOADS = {
    "horizontal": (0, 0, 0, 0, 0, 0),
    "diagonal": (40, 0, 0, 0, 0, 0),
    "stand": (68, 15, 0, 10, 0, 0),
    "raise": (-55, 10, 0, 0, 0, 0),
    "elbow": (0, 100, 0, 0, 0, 0),
    "wrist": (0, 0, 45, 0, 0, 0),
    "extend": (0, 0, -40, 0, 0, 0),
    "twist": (0, 0, 0, 0, 0, 55),
    "roll": (0, 0, 0, 50, 0, 0),
    "flex": (9, 35, 0, 0, 0, 0),
    "seat": (65, 85, 0, 16, 73, 0),
}


def samples(steps):
    # Each test is an independent excursion from the same horizontal pose.
    yield "horizontal", 0, LOADS["horizontal"]
    for name, goal in list(LOADS.items())[1:]:
        for i in range(1, steps + 1):
            yield name, i, tuple(angle * i / steps for angle in goal)
        yield "horizontal", 0, LOADS["horizontal"]


def pivot(center, axis, angle):
    return (
        Matrix.Translation(center)
        @ Matrix.Rotation(radians(angle), 4, axis)
        @ Matrix.Translation(-Vector(center))
    )


def transforms(bones, load):
    shoulder, elbow, wrist, roll, hip, twist = load
    # Keep the shins vertical and both feet on the floor, translate the pelvis.
    legs = {}
    travel = Vector()
    for side in SIDES:
        thigh, shin = "Thigh_" + side, "Shin_" + side
        knee = Vector(bones[shin][1])
        legs[thigh] = pivot(bones[thigh][1], "X", -hip)
        legs[shin] = legs[thigh] @ pivot(knee, "X", hip)
        travel += (legs[shin] @ knee - knee) / 2
    pelvis = Matrix.Translation((0, -0.40 * travel.y, -travel.z))
    result = {"Pelvis": pelvis}
    result["SkirtUpper"] = pelvis @ legs["Thigh_L"].lerp(legs["Thigh_R"], 0.5)
    fold = (hip / 73) ** 2
    result["SkirtUpper"].translation += Vector((0, -0.0037, 0.0027)) * fold
    result["SkirtKnee"] = result["SkirtUpper"].copy()
    result["SkirtKnee"].translation += Vector((0, 0.004, -0.006)) * fold
    result["SkirtHem"] = pelvis @ legs["Shin_L"].lerp(legs["Shin_R"], 0.5)
    result["SkirtBack"] = result["SkirtHem"].copy()
    result["SkirtHem"].translation.y += 0.0036 * fold
    result["SkirtBack"].translation.y += 0.011 * fold
    for name, matrix in legs.items():
        result[name] = pelvis @ matrix
    for side, sign in SIDES.items():
        upper, lower, hand = "UpperArm_" + side, "Forearm_" + side, "Hand_" + side
        origin = bones[upper][1]
        result[upper] = (
            pelvis @ pivot(origin, "Y", sign * shoulder) @ pivot(origin, "X", roll)
        )
        result[upper].translation.x += sign * max(0, shoulder) * 0.0039 / 68
        result["Mantle_" + side] = result[upper] @ pivot(origin, "X", -roll)
        result[lower] = result[upper] @ pivot(bones[lower][1], "Z", -sign * elbow)
        axis = Vector(bones[hand][1]) - Vector(bones[lower][1])
        result[hand] = (
            result[lower]
            @ pivot(bones[hand][1], axis, sign * twist)
            @ pivot(bones[hand][1], "Y", sign * wrist)
        )
        # Turn the bell away from the flank as the forearm drops.
        drop = ramp(shoulder, 32, 65)
        drape = pivot(bones[lower][1], "X", -43 * drop)
        result["Cuff_" + side] = result[lower] @ drape
        flare = result["Cuff_" + side].copy()
        flare.translation.x += sign * 0.0036 * drop * ramp(elbow, 15, 80)
        result["Flare_" + side] = flare
    return result


def regions(xyz):
    x, _, z = xyz.T
    u = abs(x)
    return {
        "shoulder": (z > 58) & (z < 78) & (u >= 8) & (u < 20),
        "elbow": (u >= 21) & (u < 31) & (z > 60),
        "wrist": (u >= 36) & (u < 42),
        "digits": u >= 44,
        "hip": (z >= 43) & (z <= 57),
        "knee": (z >= 20) & (z <= 32),
        "ankle": (z >= 4) & (z <= 9),
    }
