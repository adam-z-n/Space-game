"""The Home Screen icon: a pixel battleship and two frigate escorts (the game's own Classic sprites) over a starfield.

Writes public/icons/icon.svg (full bleed) and public/icons/maskable.svg (the ships scaled into the central safe zone
that Android masks keep). Then render the PNGs with `node scripts/icons/render.cjs`.
"""
import json, random

SPRITES = json.load(open("content/default/pack.json"))["presentation"]["hullSprites"]


def sprite(hull, empire, x, y, cell):
    s = SPRITES[hull]
    pal = dict(s["palette"], **{"@": empire})
    out = []
    for j, row in enumerate(s["rows"]):
        for i, ch in enumerate(row):
            if ch != ".":
                out.append(f'<rect x="{x + i * cell}" y="{y + j * cell}" width="{cell + .5}" height="{cell + .5}" fill="{pal[ch]}"/>')
    return "".join(out)


def stars(seed, n, cell=8):
    r = random.Random(seed)
    out = []
    for _ in range(n):
        x, y, op = r.randrange(0, 1024 // cell) * cell, r.randrange(0, 1024 // cell) * cell, r.uniform(.35, .9)
        if r.random() < .2:
            out.append(f'<g fill="#dfe8ff" opacity="{op:.2f}"><rect x="{x}" y="{y - cell}" width="{cell}" height="{3 * cell}"/><rect x="{x - cell}" y="{y}" width="{3 * cell}" height="{cell}"/></g>')
        else:
            out.append(f'<rect x="{x}" y="{y}" width="{cell}" height="{cell}" fill="#dfe8ff" opacity="{op:.2f}"/>')
    return "".join(out)


BACKGROUND = ('<defs><radialGradient id="sky" cx="35%" cy="30%" r="90%"><stop offset="0" stop-color="#16244a"/>'
              '<stop offset="1" stop-color="#03050c"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#sky)"/>')
# The battle group, centred: battleship (21 x 11 cells of 30) with frigates (13 x 7 cells of 26) above and below.
SHIPS = sprite("battleship", "#2f8fd8", 290, 347, 30) + sprite("frigate", "#5fd3ff", 130, 150, 26) + sprite("frigate", "#5fd3ff", 160, 692, 26)


def svg(body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" shape-rendering="crispEdges">{body}</svg>\n'


open("public/icons/icon.svg", "w").write(svg(BACKGROUND + stars(4, 60) + SHIPS))
open("public/icons/maskable.svg", "w").write(svg(BACKGROUND + stars(4, 60) + f'<g transform="translate(512 512) scale(.78) translate(-512 -512)">{SHIPS}</g>'))
print("wrote public/icons/icon.svg and maskable.svg")
