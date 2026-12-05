"""Pixel ship families for faction sprites. Each family draws one silhouette at six sizes (escort to dreadnought) in
normalized coordinates: u runs from the stern (0) to the bow (1), v from top (-1) to bottom (1). Outlines are added
around every filled pixel. Not loaded by build.py as a theme (it has no THEME)."""

HULLS = ["corvette", "frigate", "transport", "cruiser", "battleship", "dreadnought"]
SIZES = {"corvette": (12, 7), "frigate": (15, 9), "transport": (14, 7), "cruiser": (19, 11), "battleship": (24, 13), "dreadnought": (30, 15)}
LEVEL = {h: i for i, h in enumerate(HULLS)}

BASE_PALETTE = {"@": "empire", "k": "#06080f", "d": "#4a5263", "l": "#d3d9e4", "w": "#8fe8ff", "e": "#ff9a3c", "r": "#e0433a", "g": "#5fe36b", "y": "#ffd23f"}


class Canvas:
    def __init__(self, hull):
        self.w, self.h = SIZES[hull]
        self.level = LEVEL[hull]
        self.cells = [[None] * self.w for _ in range(self.h)]

    def x(self, u):
        return 1 + u * (self.w - 3)

    def y(self, v):
        return (self.h - 1) / 2 + v * (self.h - 3) / 2

    def put(self, x, y, ch):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.cells[y][x] = ch

    def each(self, test, ch):
        for y in range(self.h):
            for x in range(self.w):
                if test(x, y):
                    self.cells[y][x] = ch

    def ell(self, u, v, ru, rv, ch, inner=None):
        cx, cy, rx, ry = self.x(u), self.y(v), max(0.6, ru * (self.w - 3)), max(0.6, rv * (self.h - 3) / 2)

        def inside(x, y, sx=1.0):
            return ((x - cx) / (rx * sx)) ** 2 + ((y - cy) / (ry * sx)) ** 2 <= 1.0

        if inner is None:
            self.each(lambda x, y: inside(x, y), ch)
        else:
            self.each(lambda x, y: inside(x, y) and not inside(x, y, inner), ch)

    def poly(self, pts, ch):
        P = [(self.x(u), self.y(v)) for u, v in pts]

        def inside(x, y):
            c = False
            j = len(P) - 1
            for i in range(len(P)):
                xi, yi = P[i]
                xj, yj = P[j]
                if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-9) + xi:
                    c = not c
                j = i
            return c

        self.each(inside, ch)

    def rect(self, u0, v0, u1, v1, ch):
        x0, x1 = round(self.x(u0)), round(self.x(u1))
        y0, y1 = round(self.y(v0)), round(self.y(v1))
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for x in range(min(x0, x1), max(x0, x1) + 1):
                self.put(x, y, ch)

    def dot(self, u, v, ch):
        self.put(round(self.x(u)), round(self.y(v)), ch)

    def mirror(self):
        """Copy the top half onto the bottom so every ship is symmetric."""
        for y in range(self.h // 2):
            for x in range(self.w):
                top = self.cells[y][x]
                bottom = self.cells[self.h - 1 - y][x]
                if top is not None:
                    self.cells[self.h - 1 - y][x] = top
                elif bottom is not None:
                    self.cells[y][x] = bottom

    def rows(self):
        self.mirror()
        g = [row[:] for row in self.cells]
        for y in range(self.h):
            for x in range(self.w):
                if g[y][x] is None and any(
                    0 <= y + dy < self.h and 0 <= x + dx < self.w and self.cells[y + dy][x + dx] not in (None, "k")
                    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                ):
                    g[y][x] = "k"
        out = ["".join(c or "." for c in row) for row in g]
        while out and set(out[0]) == {"."}:
            out.pop(0)
        while out and set(out[-1]) == {"."}:
            out.pop()
        while all(r[0] == "." for r in out):
            out = [r[1:] for r in out]
        while all(r[-1] == "." for r in out):
            out = [r[:-1] for r in out]
        return out


# ---- Families. Each takes a canvas and draws one ship; c.level is 0 (escort) to 5 (dreadnought). ----


def klingon(c):
    L = c.level
    if L <= 1:  # Bird-of-Prey: head forward, wings swept down and back.
        c.poly([(0.0, -1.0), (0.3, -1.0), (0.6, -0.2), (0.6, 0.2), (0.3, 1.0), (0.0, 1.0), (0.2, 0.0)], "@")
        c.rect(0.3, -0.15, 0.8, 0.15, "d")
        c.ell(0.88, 0, 0.12, 0.3, "@")
        c.dot(0.92, 0, "w")
        c.dot(0.02, -0.95, "r")
    else:  # Battle cruisers: bulb head on a long neck, wide rear body with nacelles.
        c.poly([(0.0, -0.9), (0.35, -0.35), (0.35, 0.35), (0.0, 0.9)], "@")
        c.rect(0.0, -0.85, 0.2, -0.7, "d")
        c.rect(0.3, -0.12, 0.85, 0.12, "d")
        c.ell(0.9, 0, 0.1, 0.35, "@")
        c.dot(0.93, 0, "w")
        c.rect(0.0, -0.12, 0.05, 0.12, "e")
        if L >= 4:
            c.rect(0.15, -0.3, 0.3, 0.3, "l")
        if L == 2:
            c.cells = [[None] * c.w for _ in range(c.h)]
            c.ell(0.45, 0, 0.45, 0.6, "@")
            c.ell(0.45, 0, 0.3, 0.3, "d")
            c.rect(0.0, -0.2, 0.05, 0.2, "e")


def romulan(c):
    L = c.level
    if L <= 1:  # Scout and Shrike: forward head, swept wings.
        c.poly([(0.0, -0.9), (0.7, -0.1), (0.7, 0.1), (0.0, 0.9), (0.2, 0.0)], "@")
        c.ell(0.82, 0, 0.18, 0.25, "g")
        c.dot(0.92, 0, "w")
    elif L == 2:
        c.ell(0.5, 0, 0.5, 0.55, "@")
        c.ell(0.5, 0, 0.3, 0.25, "d")
    else:  # Warbirds: two wings forming an open ring, head forward.
        c.ell(0.45, 0, 0.45, 1.0, "@", inner=0.62)
        c.ell(0.45, 0, 0.2, 0.15, "d")
        c.rect(0.45, -0.1, 0.85, 0.1, "@")
        c.ell(0.9, 0, 0.1, 0.25, "g")
        c.dot(0.95, 0, "w")
        c.rect(0.0, -0.25, 0.04, 0.25, "e")
        if L == 5:
            c.rect(0.05, -0.95, 0.35, -0.8, "d")


def cardassian(c):
    L = c.level
    if L == 2:
        c.rect(0.05, -0.5, 0.85, 0.5, "@")
        c.rect(0.15, -0.25, 0.75, 0.25, "d")
        c.ell(0.95, 0, 0.08, 0.3, "y")
        return
    # Galor family: a long spine with a hammer at the stern and a rounded head.
    c.poly([(0.0, -0.95), (0.25, -0.95), (0.25, -0.2), (0.0, -0.2)], "@")
    c.poly([(0.15, -0.3), (0.85, -0.15), (0.85, 0.15), (0.15, 0.3)], "@")
    c.ell(0.85, 0, 0.15, 0.4, "@")
    c.rect(0.2, -0.08, 0.8, 0.08, "y")
    c.dot(0.93, 0, "w")
    c.rect(0.0, -0.9, 0.03, -0.3, "e")
    if L >= 4:
        c.rect(0.35, -0.55, 0.6, -0.35, "d")


def dominion(c):
    L = c.level
    if L == 2:
        c.ell(0.5, 0, 0.5, 0.6, "@")
        c.rect(0.2, -0.2, 0.8, 0.2, "d")
        return
    # Jem'Hadar beetle: broad shell with two prongs forward.
    c.ell(0.35, 0, 0.35, 0.9, "@")
    c.poly([(0.4, -0.85), (1.0, -0.45), (0.95, -0.3), (0.45, -0.4)], "@")
    c.ell(0.35, 0, 0.2, 0.35, "l" if L >= 3 else "d")
    c.ell(0.62, 0, 0.12, 0.15, "w")
    c.rect(0.0, -0.3, 0.03, 0.3, "e")


def borg(c):
    L = c.level
    if L == 0:  # probe
        c.rect(0.15, -0.6, 0.85, 0.6, "d")
    elif L == 1:  # sphere
        c.ell(0.5, 0, 0.5, 1.0, "d")
    elif L == 2:
        c.ell(0.5, 0, 0.5, 0.8, "d")
        c.ell(0.5, 0, 0.25, 0.4, "@")
    elif L == 3:  # diamond
        c.poly([(0.0, 0.0), (0.5, -1.0), (1.0, 0.0), (0.5, 1.0)], "d")
    else:  # cube and tactical cube
        side = (c.h - 3) / (c.w - 3)  # square on screen
        c.rect(0.5 - side / 2, -1.0, 0.5 + side / 2, 1.0, "d")
        if L == 5:
            c.rect(0.5 - side / 2 - 0.06, -0.5, 0.5 + side / 2 + 0.06, 0.5, "d")
    # A grid of empire-coloured and green lights.
    step = 3
    for y in range(c.h):
        for x in range(c.w):
            if c.cells[y][x] == "d" and (x + y) % step == 0:
                c.cells[y][x] = "@" if (x * 7 + y) % 2 else "g"
    if L == 5:
        for y in range(1, c.h - 1, 4):
            for x in range(2, c.w - 2, 5):
                if c.cells[y][x] is not None:
                    c.cells[y][x] = "l"


def ferengi(c):
    L = c.level
    if L == 2:
        c.ell(0.5, 0, 0.5, 0.65, "@")
        c.ell(0.55, 0, 0.3, 0.3, "y")
        return
    # Marauder: a crescent with its horns toward the stern.
    c.ell(0.6, 0, 0.4, 1.0, "@")
    c.ell(0.25, 0, 0.35, 0.65, None)
    c.ell(0.8, 0, 0.12, 0.35, "y")
    c.dot(0.92, 0, "w")
    c.rect(0.25, -0.95, 0.3, -0.8, "e")


def vulcan(c):
    L = c.level
    if L == 2:
        c.rect(0.0, -0.45, 1.0, 0.45, "@")
        c.rect(0.1, -0.2, 0.9, 0.2, "d")
        return
    # A ring at the stern carrying a long forward hull.
    c.ell(0.22, 0, 0.22, 1.0, "@", inner=0.6)
    c.poly([(0.2, -0.25), (1.0, -0.1), (1.0, 0.1), (0.2, 0.25)], "l")
    c.rect(0.4, -0.06, 0.95, 0.06, "@")
    c.dot(0.97, 0, "w")
    c.ell(0.22, 0, 0.08, 0.25, "e")


def tholian(c):
    L = c.level
    # Crystal arrowheads, notched at the stern; bigger ones carry more facets.
    c.poly([(0.0, -1.0), (1.0, 0.0), (0.0, 1.0), (0.3, 0.0)], "@")
    c.poly([(0.3, -0.35), (0.85, 0.0), (0.3, 0.35), (0.45, 0.0)], "y")
    if L >= 3:
        c.poly([(0.05, -0.85), (0.35, -0.6), (0.15, -0.55)], "l")
    c.dot(0.93, 0, "w")


def mon_cal(c):
    L = c.level
    if L <= 1:  # CR90-like and Nebulon-like use the theme's sprites; this is a fallback.
        c.ell(0.5, 0, 0.5, 0.6, "@")
        return
    if L == 2:  # GR-75: a long pod
        c.ell(0.5, 0, 0.5, 0.45, "l")
        c.rect(0.2, -0.2, 0.75, 0.2, "@")
        c.rect(0.0, -0.2, 0.03, 0.2, "e")
        return
    # Mon Calamari cruisers: long rounded hulls with bumps along the sides.
    c.ell(0.5, 0, 0.5, 0.75, "l")
    for u in (0.2, 0.4, 0.6, 0.8):
        c.ell(u, -0.75, 0.07, 0.18, "l")
    c.rect(0.15, -0.3, 0.85, 0.3, "@")
    c.rect(0.0, -0.3, 0.02, 0.3, "e")
    c.dot(0.95, 0, "w")


def separatist(c):
    L = c.level
    if L == 0:  # Hyena wing: a pair of small fighters
        c.poly([(0.0, -0.9), (0.7, -0.5), (0.0, -0.2)], "@")
        c.dot(0.55, -0.5, "w")
        return
    if L == 2:  # C-9979: wide wings with a central body
        c.rect(0.3, -1.0, 0.55, 1.0, "@")
        c.rect(0.1, -0.25, 1.0, 0.25, "l")
        return
    if L == 5:  # Lucrehulk: a ring with a gap at the bow and a central sphere
        c.ell(0.5, 0, 0.5, 1.0, "l", inner=0.6)
        c.rect(0.75, -0.25, 1.0, 0.25, None)
        c.ell(0.5, 0, 0.18, 0.3, "@")
        return
    # Munificent and Providence: a long spine with a tall bow fin.
    c.rect(0.0, -0.25, 0.9, 0.25, "l")
    c.poly([(0.6, -1.0), (0.95, -0.25), (0.95, 0.25), (0.6, 1.0), (0.7, 0.0)], "@")
    c.rect(0.0, -0.25, 0.03, 0.25, "e")
    if L >= 3:
        c.rect(0.2, -0.45, 0.5, -0.25, "@")


def republic(c):
    L = c.level
    if L == 2:  # LAAT carrier
        c.rect(0.1, -0.5, 0.85, 0.5, "l")
        c.rect(0.3, -0.2, 0.7, 0.2, "r")
        return
    # Venator and Acclamator: wedges with the red dorsal stripe.
    c.poly([(0.0, -1.0), (1.0, 0.0), (0.0, 1.0)], "l")
    c.poly([(0.0, -0.25), (0.85, 0.0), (0.0, 0.25)], "r")
    c.rect(0.0, -0.9, 0.02, 0.9, "e")
    if L >= 3:
        c.rect(0.1, -0.55, 0.25, -0.4, "@")


def mandalorian(c):
    L = c.level
    if L == 2:
        c.rect(0.0, -0.5, 0.9, 0.5, "@")
        c.rect(0.2, -0.2, 0.6, 0.2, "d")
        return
    # Kom'rk family: a narrow hull with tall wings set back from the bow.
    c.poly([(0.0, -0.25), (1.0, -0.1), (1.0, 0.1), (0.0, 0.25)], "d")
    c.poly([(0.15, -1.0), (0.35, -1.0), (0.55, -0.1), (0.3, -0.1)], "@")
    c.ell(0.88, 0, 0.1, 0.18, "w")
    c.rect(0.0, -0.15, 0.03, 0.15, "e")
    if L >= 4:
        c.rect(0.6, -0.5, 0.75, -0.25, "@")


def hutt(c):
    L = c.level
    # Bloated hulls with a small head; the Hutts' ships are swift but showy.
    c.ell(0.4, 0, 0.4, 0.85, "@")
    c.ell(0.85, 0, 0.15, 0.35, "y")
    c.ell(0.4, 0, 0.22, 0.4, "d")
    c.dot(0.95, 0, "w")
    c.rect(0.0, -0.3, 0.03, 0.3, "e")
    if L >= 4:
        c.ell(0.25, -0.8, 0.12, 0.2, "y")


def chiss(c):
    L = c.level
    if L <= 1:  # Clawcraft: a ball cockpit with clawed wings
        c.ell(0.65, 0, 0.2, 0.35, "d")
        c.poly([(0.1, -1.0), (0.6, -0.2), (0.45, -0.1), (0.0, -0.75)], "@")
        c.dot(0.75, 0, "w")
        return
    # Sleek angular hulls with swept fins.
    c.poly([(0.0, -0.35), (1.0, 0.0), (0.0, 0.35)], "l")
    c.poly([(0.0, -1.0), (0.35, -0.3), (0.15, -0.25)], "@")
    c.rect(0.15, -0.08, 0.85, 0.08, "@")
    c.rect(0.0, -0.3, 0.02, 0.3, "w")


def wookiee(c):
    L = c.level
    # Chunky hulls with big stern fins and a rounded prow, in wood-brown and metal.
    c.ell(0.6, 0, 0.4, 0.55, "@")
    c.poly([(0.0, -1.0), (0.3, -0.45), (0.3, -0.1), (0.05, -0.1)], "d")
    c.rect(0.2, -0.15, 0.9, 0.15, "l")
    c.dot(0.96, 0, "w")
    if L >= 4:
        c.ell(0.55, -0.5, 0.15, 0.15, "d")


def geonosian(c):
    L = c.level
    if L <= 1:  # Nantex: an organic needle
        c.poly([(0.0, -0.45), (1.0, 0.0), (0.0, 0.45), (0.15, 0.0)], "@")
        c.rect(0.3, -0.08, 0.8, 0.08, "y")
        return
    if L == 5:  # Droid control ship: a sphere
        c.ell(0.5, 0, 0.5, 1.0, "@")
        c.ell(0.5, 0, 0.3, 0.6, "d")
        c.ell(0.5, 0, 0.1, 0.2, "y")
        return
    # Hive ships: clustered pods
    c.ell(0.3, 0, 0.3, 0.7, "@")
    c.ell(0.7, 0, 0.25, 0.5, "@")
    c.ell(0.3, 0, 0.12, 0.25, "y")
    c.dot(0.92, 0, "w")


# Classic species


def saurak(c):
    L = c.level
    c.poly([(0.0, -0.8), (1.0, 0.0), (0.0, 0.8), (0.2, 0.0)], "@")
    for u in (0.2, 0.45, 0.7)[: 1 + L // 2]:
        c.poly([(u, -0.5), (u + 0.12, -0.95), (u + 0.18, -0.4)], "g")
    c.rect(0.25, -0.1, 0.85, 0.1, "d")
    c.dot(0.93, 0, "w")


def felari(c):
    L = c.level
    c.ell(0.55, 0, 0.45, 1.0, "@")
    c.ell(0.3, 0, 0.45, 0.8, None)
    c.rect(0.3, -0.12, 0.95, 0.12, "l")
    c.dot(0.97, 0, "w")
    c.rect(0.25, -0.15, 0.28, 0.15, "e")


def kraal(c):
    L = c.level
    segments = 2 + L // 2
    for i in range(segments):
        u = 0.15 + i * (0.7 / max(1, segments - 1))
        c.ell(u, 0, 0.6 / segments, 0.75 - 0.1 * (i % 2), "@")
    c.ell(0.88, 0, 0.1, 0.3, "y")
    c.rect(0.1, -0.1, 0.8, 0.1, "d")


def ursoni(c):
    L = c.level
    c.rect(0.0, -0.7, 0.75, 0.7, "@")
    c.poly([(0.75, -0.7), (1.0, -0.3), (1.0, 0.3), (0.75, 0.7)], "@")
    c.rect(0.1, -0.35, 0.7, 0.35, "d")
    for u in (0.2, 0.45)[: 1 + L // 3]:
        c.rect(u, -0.95, u + 0.12, -0.7, "l")
    c.dot(0.92, 0, "w")


def aviari(c):
    L = c.level
    c.poly([(0.0, -1.0), (0.7, -0.15), (0.7, 0.15), (0.0, 1.0), (0.35, 0.0)], "@")
    c.poly([(0.4, -0.2), (1.0, 0.0), (0.4, 0.2)], "l")
    c.dot(0.9, 0, "w")
    if L >= 3:
        c.poly([(0.1, -0.85), (0.4, -0.35), (0.3, -0.3)], "y")


def mekkan(c):
    L = c.level
    c.rect(0.0, -0.6, 1.0, 0.6, "d")
    c.rect(0.1, -0.35, 0.9, 0.35, "@")
    for u in (0.2, 0.5, 0.8)[: 1 + L // 2]:
        c.ell(u, -0.75, 0.08, 0.2, "l")
    c.rect(0.95, -0.15, 1.0, 0.15, "w")


def psyrrh(c):
    L = c.level
    c.ell(0.6, 0, 0.35, 0.7, "@")
    c.ell(0.6, 0, 0.18, 0.3, "w")
    c.ell(0.6, 0, 0.6, 1.0, "l", inner=0.85) if L >= 3 else None
    c.ell(0.6, 0, 0.35, 0.7, "@", inner=0.55)
    c.rect(0.0, -0.08, 0.3, 0.08, "d")


def lithari(c):
    L = c.level
    pts = [(0.0, -0.6), (0.25, -1.0), (0.55, -0.75), (0.8, -0.85), (1.0, -0.2), (1.0, 0.2), (0.8, 0.85), (0.55, 0.75), (0.25, 1.0), (0.0, 0.6), (0.1, 0.0)]
    c.poly(pts, "d")
    c.poly([(0.3, -0.4), (0.7, 0.0), (0.3, 0.4)], "@")
    if L >= 2:
        c.dot(0.55, -0.55, "y")
    c.dot(0.92, 0, "w")


FAMILIES = {name: fn for name, fn in globals().items() if callable(fn) and name not in ("Canvas",) and not name.startswith("_") and fn.__module__ == __name__ and name not in ("sprites", "preview")}


def sprites(family, palette=None, hulls=HULLS):
    pal = {**BASE_PALETTE, **(palette or {})}
    out = {}
    for hull in hulls:
        c = Canvas(hull)
        FAMILIES[family](c)
        rows = c.rows()
        used = set("".join(rows)) - {"."}
        out[hull] = {"rows": rows, "palette": {k: v for k, v in pal.items() if k in used}}
    return out


def preview(family):
    for hull, s in sprites(family).items():
        print(hull)
        print("\n".join(s["rows"]))


if __name__ == "__main__":
    import sys

    for fam in sys.argv[1:]:
        print("==", fam)
        preview(fam)
