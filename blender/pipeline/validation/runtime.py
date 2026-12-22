"""Check a staged reduction against the approved character and its payloads."""

import os
import subprocess

from pipeline.sources import ROOT, digest, verify


def verify_trial(path, expected, name, *, workspace=ROOT):
    """Only a disposable rebuild can compare against a pinned QA reference."""
    if (
        not os.environ.get("CHESSMEN_QA_REFERENCE")
        or path.suffix != ".glb"
        or (workspace / ".git").exists()
        or not path.is_file()
        or digest(path) == expected
    ):
        return verify(path, expected)
    if not path.resolve().is_relative_to(workspace.resolve() / "validation/latest"):
        raise ValueError("Expected an isolated trial")
    subprocess.run(
        ["node", workspace / "web-preview/scripts/glb.mjs", path, expected, name],
        check=True,
    )
    return path


def verify_runtime(folder, lock, *, level, geometry, triangles, payloads, props=None):
    if level != lock["level"] or geometry != lock["geometry"]:
        raise ValueError("Unexpected runtime level or source geometry")
    if triangles != lock["triangles"] or props != lock.get("props"):
        raise ValueError("Unexpected runtime triangle counts")
    if set(payloads) != set(lock["sha256"]):
        raise ValueError("Unexpected runtime payloads")
    for name in payloads:
        group = "king-4d/20" if props is not None else "queen-runtime"
        verify_trial(folder / name, lock["sha256"][name], f"{group}/{name}")
