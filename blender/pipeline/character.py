"""Shared character.json v2. Keep extensions out of the common namespace."""

import json
import re

from pipeline.sources import ASSETS, M3B, QUEEN

SCHEMA = json.loads(
    (ASSETS / "characters/character.schema.json").read_text(encoding="utf8")
)


def load_character(path, name):
    data = json.loads(path.read_text(encoding="utf8"))
    fields = set(SCHEMA["required"])
    if (
        not isinstance(data, dict)
        or set(data) != fields
        or data["schemaVersion"] != SCHEMA["properties"]["schemaVersion"]["const"]
        or data["id"] != name
        or not re.fullmatch(SCHEMA["properties"]["id"]["pattern"], name)
    ):
        raise ValueError(f"Invalid character configuration: {name}")
    for key in ("label", "family", "root", "source"):
        if not isinstance(data[key], str) or not data[key].strip():
            raise ValueError(key)
    if not re.fullmatch(SCHEMA["properties"]["source"]["pattern"], data["source"]):
        raise ValueError("Invalid source path")
    group, _, source = data["source"].partition("/")
    if source not in {"m3b": M3B, "retopo04": QUEEN["retopo04"]}.get(
        group, {}
    ) or not source.endswith(".blend"):
        raise ValueError("Unknown character source")
    layers = data["collections"]
    if not isinstance(layers, dict) or not layers:
        raise ValueError("Missing collections")
    seen = set()
    for layer, names in layers.items():
        if (
            not re.fullmatch(r"COL_[A-Za-z0-9_]+", layer)
            or not isinstance(names, list)
            or not names
        ):
            raise ValueError(layer)
        for part in names:
            if not isinstance(part, str) or not part.strip() or part in seen:
                raise ValueError(f"Invalid or repeated part: {part}")
            seen.add(part)
    extra = data["extensions"]
    if not isinstance(extra, dict) or fields.intersection(extra):
        raise ValueError("Invalid extensions")
    if name == "queen":
        queen = SCHEMA["then"]["properties"]
        rules = queen["extensions"]["properties"]
        if data["source"] != queen["source"]["const"] or set(extra) != set(rules):
            raise ValueError("Missing Queen settings")
        if (
            extra["anatomy"] != rules["anatomy"]["const"]
            or not isinstance(extra["version"], str)
            or not extra["version"].strip()
        ):
            raise ValueError("Invalid Queen source or version")
        for key in ("referencePoses", "referenceParts"):
            if (
                not isinstance(extra[key], dict)
                or not set(rules[key]["required"]) <= extra[key].keys()
            ):
                raise ValueError(key)
        if (
            not isinstance(extra["parts"], dict)
            or set(extra["parts"]) != seen
            or not all(
                isinstance(v, str) and v.strip() for v in extra["parts"].values()
            )
        ):
            raise ValueError("Invalid Queen parts")
        if (
            not isinstance(extra["poses"], dict)
            or set(extra["poses"]) != set(rules["poses"]["required"])
            or extra["defaultPose"] not in rules["defaultPose"]["enum"]
        ):
            raise ValueError("Invalid Queen poses")
    return data | extra
