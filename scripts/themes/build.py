"""Builds content/themes/<id>.json from hand-written names (scripts/themes/<id>.py): descriptions come from the
classic ones with names swapped, so every number stays right. Run: python3 scripts/themes/build.py scripts/themes/*.py
(build.py skips itself)."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapes  # noqa: E402
import vector_fleet  # noqa: E402
import xml.etree.ElementTree as ET  # noqa: E402

VECTOR = {"trek": vector_fleet.TREK, "starwars": vector_fleet.SW}
ROLES = {"hull", "hull2", "line", "accent", "accentline", "win", "glow-blue", "glow-red", "glow-green", "glow-orange"}
ATTRS = {"x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "d", "points", "fill", "stroke-dasharray"}


def tidy(value):
    """Round every number in an attribute to one decimal place."""
    return re.sub(r"-?\d+\.\d+(?:e-?\d+)?", lambda m: f"{float(m.group(0)):.1f}".rstrip("0").rstrip("."), value)


def vector_art(markup):
    """A drawing (centre elements, then a <g> half and its mirrored copy) as content: {center, half}."""
    root = ET.fromstring(f"<svg>{markup}</svg>")

    def element(e):
        role = e.get("class")
        assert role in ROLES, role
        attrs = {k: tidy(v) for k, v in e.attrib.items() if k != "class"}
        assert set(attrs) <= ATTRS, attrs
        return {"t": e.tag, "c": role, "a": attrs}

    center, half, seen_half = [], [], False
    for child in root:
        if child.tag == "g":
            if child.get("transform") is None and not seen_half:
                half = [element(e) for e in child]
                seen_half = True
            continue
        center.append(element(child))
    return {"center": center, "half": half}


def build_art(theme_id, factions):
    for species, _, draw in VECTOR.get(theme_id, []):
        factions[species]["art"] = {hull: vector_art(draw(hull)) for hull in shapes.HULLS}
        factions[species].pop("sprites", None)  # the vector art replaces the pixel sprites

pack = json.load(open("content/default/pack.json"))


def pad(rows):
    w = max(len(r) for r in rows)
    return [r.ljust(w, ".") for r in rows]


def build_factions(spec):
    """Faction entries for a skin or the classic pack: names as written, sprites from the shape families."""
    out = {}
    for species, f in spec.items():
        entry = {}
        if "homeworld" in f:
            entry["homeworld"] = {"system": f["homeworld"][0], "colony": f["homeworld"][1]}
        entry["hulls"] = dict(zip(shapes.HULLS, f["hulls"]))
        if f.get("family"):
            entry["sprites"] = shapes.sprites(f["family"], f.get("palette"), f.get("familyHulls", shapes.HULLS))
        entry["startingDesigns"] = f.get("designs", {})
        entry["aiDesignNames"] = f.get("ai", {})
        if f.get("officers"):
            entry["officerNames"] = f["officers"]
        if f.get("ranks"):
            entry["officerRanks"] = f["ranks"]
        if f.get("leader"):
            entry["leaderTitle"] = f["leader"]
        if f.get("ui"):
            entry["ui"] = f["ui"]
        if f.get("voice"):
            entry["voice"] = f["voice"]
        if f.get("neighbours"):
            entry["neighbours"] = f["neighbours"]
        g = f.get("greetings")
        entry["greetings"] = {"start": g[0], "victory": g[1], "defeat": g[2]} if g else {}
        out[species] = entry
    missing = [s["id"] for s in pack["species"] if s["id"] not in spec]
    if missing:
        print("  factions missing:", missing)
    return out


def plural_of(w):
    return w[:-1] + "ies" if re.search(r"[^aeiou]y$", w) else w if w.endswith("s") else w + "s"


def make_swapper(swaps):
    """A function that replaces every key of `swaps` (and its plural) with its value, longest first, in one pass
    with placeholders so a swapped name is never swapped again."""
    order = sorted(swaps, key=len, reverse=True)

    def swap(text):
        out = text
        marks = {}
        for i, old in enumerate(order):
            new = swaps[old]
            for suffix, value in (("s", plural_of(new)), ("", new)):
                form = plural_of(old) if suffix else old
                pattern = r"(?<![A-Za-z])" + re.escape(form) + r"(?![a-z])"
                token = f"\u0001{i}{suffix}\u0002"
                if re.search(pattern, out):
                    out = re.sub(pattern, token, out)
                    marks[token] = value
        for token, new in marks.items():
            out = out.replace(token, new)
        return out

    return swap


# Techs that unlock a hull: a faction names them after its own class ("Borg Diamonds", "MC75 Cruisers").
HULL_TECHS = {"cruiser_hulls": "cruiser", "capital_ships": "battleship", "dreadnought_hulls": "dreadnought"}
NAME_LISTS = ("techs", "components", "buildings", "researchSchools", "outposts")


def build_faction_names(theme, skin_names, factions):
    """Each faction's own names for techs, parts, buildings, schools and outposts, where they differ from the theme's:
    its ship classes swapped in everywhere (full hull names and the theme's class words, such as "explorers and
    larger"), then its own word swaps (f["swaps"]) and renames (f["rename"])."""
    theme_hulls = {h: skin_names["hulls"][h]["name"] for h in shapes.HULLS}
    for species, spec in theme["factions"].items():
        own = factions[species]["hulls"]
        swaps = {}
        for h in shapes.HULLS:
            if own[h] != theme_hulls[h]:
                swaps[theme_hulls[h]] = own[h]
        for word, h in theme.get("hullWords", {}).items():
            if own[h] != theme_hulls[h]:
                swaps[word] = own[h]
        swaps.update(spec.get("swaps", {}))
        swap = make_swapper(swaps)
        renames = spec.get("rename", {})
        out = {}
        for list_key in NAME_LISTS:
            for item_id, entry in skin_names.get(list_key, {}).items():
                name = swap(entry["name"])
                desc = swap(entry.get("description", ""))
                if list_key == "techs" and item_id in HULL_TECHS and own[HULL_TECHS[item_id]] != theme_hulls[HULL_TECHS[item_id]]:
                    name = plural_of(own[HULL_TECHS[item_id]])
                r = renames.get(list_key, {}).get(item_id)
                if r:
                    name = r if isinstance(r, str) else r["name"]
                    if isinstance(r, dict) and "description" in r:
                        desc = r["description"]
                desc = re.sub(r"\ba (?=[AEIOU])", "an ", desc) if desc != entry.get("description", "") else desc
                if name != entry["name"] or desc != entry.get("description", ""):
                    out.setdefault(list_key, {})[item_id] = {"name": name, **({"description": desc} if desc else {})}
        factions[species]["names"] = out


def build(theme):
    if theme["id"] == "classic":
        factions = build_factions(theme["factions"])
        open("content/default/factions.json", "w").write(json.dumps(factions, indent=2, ensure_ascii=False) + "\n")
        print("classic factions", len(factions))
        return
    names = theme["names"]
    # Classic name -> themed name, for every renamed thing, longest first so "Deflector III" wins over "Deflector I".
    swaps = {}
    # Techs first, so a part or building that shares a classic name with its tech wins.
    for list_key, entries in sorted(names.items(), key=lambda kv: kv[0] != "techs"):
        if list_key == "outposts":
            continue
        for item in pack[list_key]:
            if item["id"] in entries:
                swaps[item["name"]] = entries[item["id"]]["name"] if isinstance(entries[item["id"]], dict) else entries[item["id"]]
    swaps.update(theme.get("extraSwaps", {}))
    swap = make_swapper(swaps)

    skin_names = {}
    for list_key, entries in names.items():
        skin_names[list_key] = {}
        source = [dict(id=k, **pack["outposts"][k]) for k in ("combat", "mining", "depot")] if list_key == "outposts" else pack[list_key]
        for item in source:
            if item["id"] not in entries:
                continue
            entry = entries[item["id"]]
            if isinstance(entry, str):
                entry = {"name": entry}
            out = {"name": entry["name"]}
            if "description" in entry:
                out["description"] = entry["description"]
            elif item.get("description"):
                out["description"] = swap(item["description"])
            skin_names[list_key][item["id"]] = out

    sprites = {hull: {"rows": pad(s["rows"]), "palette": s["palette"]} for hull, s in theme["sprites"].items()}
    skin = {
        "id": theme["id"],
        "name": theme["name"],
        "description": theme["description"],
        "presentation": {**theme["presentation"], "surveyColors": pack["presentation"]["surveyColors"], "hullSprites": sprites},
        "names": skin_names,
        "empires": theme["empires"],
        "systemNames": list(dict.fromkeys(theme["systemNames"])),
        "officerNames": theme["officerNames"],
        "officerRanks": theme["officerRanks"],
        "aiDesignNames": theme["aiDesignNames"],
        "terms": theme["terms"],
    }
    if "factions" in theme:
        skin["factions"] = build_factions(theme["factions"])
        build_art(theme["id"], skin["factions"])
        build_faction_names(theme, skin_names, skin["factions"])
    open(f"content/themes/{theme['id']}.json", "w").write(json.dumps(skin, indent=2, ensure_ascii=False) + "\n")
    missing = {k: [i["id"] for i in pack[k] if i["id"] not in names.get(k, {})] for k in ("techs", "components", "buildings", "hulls", "startingDesigns", "species", "researchFields", "researchSchools", "planetTypes", "starTypes")}
    print(theme["id"], "systems", len(skin["systemNames"]), "officers", len(skin["officerNames"]), "missing", {k: v for k, v in missing.items() if v})


if __name__ == "__main__":
    import importlib.util
    for path in sys.argv[1:]:
        spec = importlib.util.spec_from_file_location("theme", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        if hasattr(mod, "THEME"):  # helper modules (shapes, vector art) have none
            build(mod.THEME)
