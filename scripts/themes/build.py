"""Builds content/themes/<id>.json from hand-written names (scripts/themes/<id>.py): descriptions come from the
classic ones with names swapped, so every number stays right. Run: python3 scripts/themes/build.py scripts/themes/*.py
(build.py skips itself)."""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import shapes  # noqa: E402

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
        g = f.get("greetings")
        entry["greetings"] = {"start": g[0], "victory": g[1], "defeat": g[2]} if g else {}
        out[species] = entry
    missing = [s["id"] for s in pack["species"] if s["id"] not in spec]
    if missing:
        print("  factions missing:", missing)
    return out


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
    order = sorted(swaps, key=len, reverse=True)

    def swap(text):
        # One pass with placeholders so a swapped name is never swapped again.
        out = text
        marks = {}
        for i, old in enumerate(order):
            new = swaps[old]
            plural_of = lambda w: w[:-1] + "ies" if re.search(r"[^aeiou]y$", w) else w if w.endswith("s") else w + "s"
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
    open(f"content/themes/{theme['id']}.json", "w").write(json.dumps(skin, indent=2, ensure_ascii=False) + "\n")
    missing = {k: [i["id"] for i in pack[k] if i["id"] not in names.get(k, {})] for k in ("techs", "components", "buildings", "hulls", "startingDesigns", "species", "researchFields", "researchSchools", "planetTypes", "starTypes")}
    print(theme["id"], "systems", len(skin["systemNames"]), "officers", len(skin["officerNames"]), "missing", {k: v for k, v in missing.items() if v})


if __name__ == "__main__":
    import importlib.util
    for path in [p for p in sys.argv[1:] if not p.endswith(("build.py", "shapes.py"))]:
        if path.endswith("build.py"):
            continue
        spec = importlib.util.spec_from_file_location("theme", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        build(mod.THEME)
