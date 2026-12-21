"""King 4A fitted seams at rest, measured at triangle centres."""

# Rest pose only, in mm. Overlap is expected at fitted rims and seams.
CONTACT_HEIGHTS = {
    "Body/Crown": (101, 105),
    "Body/HairBeard": (83, 104),
    "Crown/HairBeard": (101, 104),
    "Body/Tunic": (76, 91),
    "HairBeard/Tunic": (81, 91),
    "Belt/Tunic": (68, 71),
    "Belt/Robe": (66, 68),
    "Body/Sleeve": (77, 86),
    "Sleeve/Tunic": (75, 89),
    "Cloak/Sleeve": (80, 88),
}


def check_contacts(conflicts):
    for pair, (count, low, high) in conflicts.items():
        key = "/".join(sorted(part.split("_")[0] for part in pair.split("/")))
        if key not in CONTACT_HEIGHTS:
            raise ValueError(f"Unexpected intersection {pair}: {count}")
        z0, z1 = CONTACT_HEIGHTS[key]
        if low[2] < z0 or high[2] > z1:
            raise ValueError(
                f"Unexpected intersection {pair}: {count}, {low} .. {high}"
            )
