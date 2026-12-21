"""Time a disposable 61-frame right-hand gesture on the approved King."""

import sys
from pathlib import Path
from time import perf_counter

sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from motion_king import motion, prepare
from pipeline.animation.phases import ease


def probe():
    start = perf_counter()
    scene, rig = prepare()
    ready = perf_counter()
    for frame in range(61):
        amount = ease(frame, 0, 20) * (1 - ease(frame, 40, 60))
        pose = motion.Pose()
        pose.arm("R", 35 * amount, -6 * amount)
        pose.hand("R", tuple(v * 0.35 * amount for v in motion.FIST))
        motion.apply(rig, pose, sorted(pose.channels), frame)
    keyed = perf_counter()
    wrist = []
    for frame in range(61):
        scene.frame_set(frame)
        wrist.append(rig.pose.bones["Hand_R"].head.copy())
    travel = (wrist[30] - wrist[0]).length * 1000
    error = (wrist[-1] - wrist[0]).length * 1000
    if travel < 1 or error > 0.001:
        raise ValueError((travel, error))
    print(
        "Setup/key/evaluate seconds",
        ready - start,
        keyed - ready,
        perf_counter() - keyed,
    )
    print("Travel/return error mm", travel, error)


if __name__ == "__main__":
    probe()
