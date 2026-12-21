"""Check a staged reduction against the approved character and its payloads."""

from pipeline.sources import verify


def verify_runtime(folder, lock, *, level, geometry, triangles, payloads, props=None):
    if level != lock["level"] or geometry != lock["geometry"]:
        raise ValueError("Unexpected runtime level or source geometry")
    if triangles != lock["triangles"] or props != lock.get("props"):
        raise ValueError("Unexpected runtime triangle counts")
    if set(payloads) != set(lock["sha256"]):
        raise ValueError("Unexpected runtime payloads")
    for name in payloads:
        verify(folder / name, lock["sha256"][name])
