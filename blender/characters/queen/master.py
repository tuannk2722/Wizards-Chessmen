"""Queen Front dimensions for the shared master controls."""

from characters.queen.binding import SIDES
from characters.queen.standing import digit_paths
from pipeline.rigging import master


def extend(rig):
    master.extend(
        rig,
        SIDES,
        tuple(digit_paths(1)),
        heel_y=0.003,
        knee_pole=0.027,
        elbow_pole=0.023,
    )
