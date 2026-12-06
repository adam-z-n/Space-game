"""All faction ships, one distinct design per class, top-down, bow right, viewBox 0 0 240 120 (centre line y=60).
Each design returns (centre, half); the half is drawn in the top half and mirrored."""
import math
import random

from vector_base import bird_of_prey, borg_cube, cr90, galaxy, lucrehulk, mc80, mirror, star_destroyer, warbird


def E(cx, cy, rx, ry, c="hull"):
    return f'<ellipse class="{c}" cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}"/>'


def R(x, y, w, h, r=0, c="hull"):
    return f'<rect class="{c}" x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}"/>'


def P(pts, c="hull"):
    return f'<polygon class="{c}" points="{" ".join(f"{x},{y}" for x, y in pts)}"/>'


def D(d, c="hull"):
    return f'<path class="{c}" d="{d}"/>'


def L(d):
    return f'<path class="line" d="{d}"/>'


def C(cx, cy, r, c="hull"):
    return f'<circle class="{c}" cx="{cx}" cy="{cy}" r="{r}"/>'


def W(x, y, r=2.5):
    return C(x, y, r, "win")


def nacelle(x, y, length, t, cap="glow-red"):
    return R(x, y, length, t, t / 2, "hull2") + R(x + 6, y + t / 2 - 1.5, length - 14, 3, 1.5, "glow-blue") + C(x + length - 2, y + t / 2, t / 2 - 0.5, cap)


def m(center, half=""):
    return mirror(center, half)


def mh(center, half=""):
    """Everything given is the top half: mirror all of it."""
    return mirror("", center + half)


# ------------------------------------------------------------------ STAR TREK

def fed(h):
    if h == "corvette":  # Defiant: compact arrowhead, nacelles built into the hull
        return m(P([(30, 60), (30, 34), (104, 28), (176, 42), (214, 60)]) + E(150, 60, 34, 14, "hull2") + W(196, 60) + R(26, 54, 8, 12, 3, "glow-blue"),
                 R(44, 24, 76, 9, 4, "hull2") + R(48, 27, 60, 3, 1.5, "glow-red") + L("M60,40 L170,48"))
    if h == "frigate":  # Miranda: saucer, short engineering stern, nacelles slung to the sides
        return m(E(150, 60, 66, 50) + E(150, 60, 46, 34, "accentline") + R(40, 46, 70, 28, 8) + E(156, 60, 12, 10, "hull2") + W(158, 60) + R(90, 8, 10, 104, 3, "hull2"),
                 nacelle(16, 12, 92, 12))
    if h == "transport":  # boxy Federation freighter with cargo pods
        return m(R(30, 42, 160, 36, 8) + E(200, 60, 24, 20) + W(212, 60, 3.5) + L("M40,60 h150"),
                 "".join(R(46 + i * 36, 22, 30, 18, 3, "hull2") for i in range(4)) + R(22, 50, 10, 6, 2, "glow-blue"))
    if h == "cruiser":  # Excelsior: long oval saucer, long neck, slender nacelles
        return m(E(176, 60, 56, 38) + E(176, 60, 40, 26, "accentline") + D("M110,55 L150,56 L150,64 L110,65z") + E(80, 60, 46, 11) + W(182, 60) + C(124, 60, 4, "glow-blue"),
                 nacelle(10, 18, 118, 10) + D("M70,28 L96,50 L102,50 L82,28z", "hull2"))
    if h == "battleship":
        return galaxy()
    if h == "dreadnought":  # Sovereign: elongated pointed saucer, long secondary hull, swept nacelles
        return mh(D("M120,60 C120,30 160,18 200,30 C222,38 236,50 238,60") + E(84, 60, 60, 12) + E(180, 60, 34, 18, "accentline") + W(196, 60) + C(140, 60, 4, "glow-blue") + L("M40,60 L232,60"),
                 nacelle(14, 22, 132, 9) + D("M60,31 L104,52 L112,52 L76,31z", "hull2"))


def klingon(h):
    if h == "corvette":
        return bird_of_prey()
    if h == "frigate":  # K'vort: wings level and broad, longer neck
        return m(D("M40,48 Q70,42 104,50 L104,70 Q70,78 40,72 Q32,60 40,48z") + D("M100,56 L180,57 L180,63 L100,64z", "hull2") + D("M174,48 Q206,46 222,60 Q206,74 174,72 Q182,60 174,48z") + W(202, 60) + R(35, 54, 7, 12, 3, "glow-red"),
                 D("M50,50 L36,8 L90,4 L104,50z") + R(30, 2, 66, 7, 3, "hull2") + C(97, 5.5, 2.6, "glow-red") + L("M50,40 L96,36 M46,22 L92,18") + D("M52,10 L94,8", "accentline"))
    if h == "transport":  # Toron: blocky cargo body, small command pod
        return m(R(26, 36, 130, 48, 6) + R(150, 48, 44, 24, 6, "hull2") + E(204, 60, 18, 14) + W(212, 60) + R(20, 50, 8, 20, 3, "glow-red"),
                 R(40, 22, 100, 16, 3, "hull2") + L("M40,48 h110"))
    if h == "cruiser":  # K't'inga: bulb head on a long boom, broad engineering body with nacelles on short wings
        return m(D("M24,42 L92,48 L92,72 L24,78 Q18,60 24,42z") + D("M90,55 L184,57 L184,63 L90,65z", "hull2") + E(200, 60, 20, 16) + W(208, 60) + R(20, 52, 7, 16, 3, "glow-red") + D("M30,50 L84,53", "accentline"),
                 D("M40,46 L54,24 L74,24 L80,48z") + R(28, 16, 70, 10, 5, "hull2") + C(98, 21, 3, "glow-red"))
    if h == "battleship":  # Vor'cha: wide flat arrow, head blended in, no long neck
        return m(D("M20,36 L150,44 L226,60 L150,76 L20,84 Q12,60 20,36z") + D("M150,48 L226,60 L150,72z", "hull2") + W(206, 60) + R(16, 50, 7, 20, 3, "glow-red") + L("M30,60 L210,60"),
                 R(36, 18, 92, 12, 6, "hull2") + C(130, 24, 3, "glow-red") + D("M40,30 L120,42", "accentline"))
    if h == "dreadnought":  # Negh'Var: massive head, thick neck, wide drooping wings with four cannons
        return m(D("M20,46 Q70,34 124,46 L124,74 Q70,86 20,74 Q12,60 20,46z") + D("M120,52 L176,54 L176,66 L120,68z", "hull2") + D("M168,40 Q214,40 236,60 Q214,80 168,80 Q178,60 168,40z") + W(208, 60, 3) + R(15, 52, 8, 16, 3, "glow-red"),
                 D("M36,46 L18,8 L60,2 L120,46z") + R(12, 2, 52, 7, 3, "hull2") + C(64, 5.5, 2.8, "glow-red") + R(52, 18, 40, 6, 3, "hull2") + C(94, 21, 2.4, "glow-red") + D("M30,16 L108,42", "accentline"))


def romulan(h):
    if h == "corvette":  # Talon scout: twin forward-swept prongs
        return m(D("M30,46 L150,50 L218,60 L150,70 L30,74 Q20,60 30,46z") + W(190, 60, 3.5) + R(24, 52, 8, 16, 3, "glow-green"),
                 D("M50,48 L110,10 L190,14 L130,32 L100,50z") + D("M120,16 L180,17", "accentline"))
    if h == "frigate":  # Shrike: sharply swept wings and a beak
        return m(D("M30,48 L140,52 L226,60 L140,68 L30,72 Q22,60 30,48z") + W(200, 60) + R(26, 52, 6, 16, 3, "glow-green"),
                 D("M44,48 L20,6 L64,10 L126,50z") + D("M30,12 L60,14 L110,46", "accentline") + P([(70, 30), (92, 33), (84, 38)], "accent"))
    if h == "transport":  # oval freighter pod with fins
        return m(E(120, 60, 90, 30) + E(120, 60, 60, 18, "hull2") + W(200, 60) + R(26, 54, 6, 12, 3, "glow-green"),
                 D("M50,34 L36,12 L74,16 L86,32z") + L("M60,46 h120"))
    if h == "cruiser":  # Mogai: long head, curved wings that don't close into a ring
        return m(D("M30,50 L160,54 L230,60 L160,66 L30,70 Q24,60 30,50z") + D("M150,53 L200,56", "hull2") + W(210, 60) + R(26, 54, 6, 12, 3, "glow-green"),
                 D("M40,50 C40,18 90,6 140,12 L150,22 C110,18 70,26 60,50z") + P([(90, 12), (112, 13), (104, 18)], "accent"))
    if h == "battleship":
        return warbird()
    if h == "dreadnought":  # Scimitar: bat wings ribbed back from a central spine
        return m(D("M20,52 L180,54 L238,60 L180,66 L20,68 Q14,60 20,52z") + W(214, 60) + R(16, 54, 7, 12, 3, "glow-green"),
                 D("M30,52 L10,30 L30,4 L90,10 L150,30 L190,52z") + "".join(L(f"M{40 + i * 28},50 L{30 + i * 26},{14 + i * 2}") for i in range(5)) + D("M24,8 L88,13 L148,32", "accentline"))


def cardassian(h):
    if h == "corvette":  # Hideki: small fan with a long nose
        return mh(D("M30,60 L30,14 L90,30 L214,54 L222,60") + W(200, 60, 3.5) + R(24, 48, 8, 24, 3, "glow-orange"),
                 L("M60,38 L180,54") + D("M44,34 L76,42", "accentline"))
    if h == "frigate":  # light frigate: spine with a broad rear crescent
        return m(D("M60,54 L200,57 L224,60 L200,63 L60,66z") + E(206, 60, 16, 12) + W(214, 60) + R(26, 52, 6, 16, 3, "glow-orange"),
                 D("M30,58 L30,14 Q60,20 74,40 L80,58z") + D("M34,20 Q58,26 70,42", "accentline"))
    if h == "transport":  # Groumall: block with side pods
        return m(R(34, 40, 150, 40, 4) + D("M184,44 L214,52 L214,68 L184,76z") + W(204, 60) + R(28, 50, 7, 20, 3, "glow-orange"),
                 R(60, 22, 90, 16, 2, "hull2") + L("M44,52 h134"))
    if h == "cruiser":  # Galor: the ankh, rear crescent, long spine, round head
        return m(D("M50,54 L180,56 L180,64 L50,66z") + E(196, 60, 28, 18) + W(208, 60) + C(182, 60, 4, "glow-orange") + L("M60,60 h120"),
                 D("M24,58 L24,10 Q58,16 74,36 L86,56z") + D("M30,16 Q56,22 70,38", "accentline") + R(14, 14, 10, 30, 4, "glow-orange"))
    if h == "battleship":  # Keldon: Galor with a dorsal block and side wings
        return m(D("M50,50 L180,54 L180,66 L50,70z") + R(100, 46, 50, 28, 4, "hull2") + E(198, 60, 30, 20) + W(212, 60) + C(182, 60, 4, "glow-orange"),
                 D("M20,58 L20,8 Q56,14 74,34 L86,54z") + D("M110,46 L130,24 L150,24 L150,46z") + D("M26,14 Q54,20 70,36", "accentline") + R(10, 12, 10, 34, 4, "glow-orange"))
    if h == "dreadnought":  # Hutet: a wide flat delta with a raised spine and crescent stern
        return mh(D("M20,60 L20,8 L236,58 L236,62") + D("M40,52 L220,58 L220,62 L40,68z", "hull2") + E(200, 60, 22, 10) + W(216, 60) + C(186, 60, 3.5, "glow-orange"),
                 L("M40,20 L200,54 M80,24 L210,56") + D("M24,14 L180,48", "accentline") + R(12, 10, 10, 40, 4, "glow-orange"))


def dominion(h):
    if h == "corvette":  # attack ship: beetle shell with two forward prongs
        return m(E(90, 60, 66, 34) + E(90, 60, 30, 16, "hull2") + E(150, 60, 14, 10, "glow-blue") + R(20, 54, 6, 12, 3, "glow-blue"),
                 D("M110,32 L214,38 L206,46 L120,44z") + D("M60,30 Q90,24 120,34", "accentline"))
    if h == "frigate":  # strike ship: longer body, four prongs
        return m(E(96, 60, 76, 30) + R(50, 52, 100, 16, 6, "hull2") + E(170, 60, 12, 8, "glow-blue") + R(18, 54, 6, 12, 3, "glow-blue"),
                 D("M120,34 L220,32 L212,40 L126,42z") + D("M80,32 L176,18 L170,26 L90,38z") + D("M50,36 Q100,26 150,36", "accentline"))
    if h == "transport":
        return m(R(30, 36, 170, 48, 20) + R(60, 48, 100, 24, 10, "hull2") + W(196, 60) + R(24, 52, 7, 16, 3, "glow-blue"),
                 L("M50,42 h140"))
    if h == "cruiser":  # battle cruiser: broad shell with side wings and prongs
        return m(E(110, 60, 92, 40) + E(110, 60, 50, 22, "hull2") + E(170, 60, 16, 10, "glow-blue") + R(14, 52, 7, 16, 3, "glow-blue"),
                 D("M130,26 L232,30 L222,40 L140,40z") + D("M40,30 L30,6 L90,16 L100,26z") + D("M50,32 Q110,16 170,30", "accentline"))
    if h == "battleship":  # Jem'Hadar battleship: long hull with stacked arms
        return m(E(120, 60, 110, 28) + R(40, 50, 150, 20, 8, "hull2") + E(206, 60, 12, 8, "glow-blue") + R(8, 52, 8, 16, 3, "glow-blue"),
                 "".join(D(f"M{60 + i * 46},36 L{100 + i * 46},{14 - i * 2} L{110 + i * 46},{20 - i * 2} L{84 + i * 46},38z") for i in range(3)) + D("M30,40 Q120,24 210,42", "accentline"))
    if h == "dreadnought":  # Dominion dreadnought: a vast arrow with fin rows
        return m(D("M10,24 L236,60 L10,96 Q0,60 10,24z") + D("M30,40 L200,60 L30,80z", "hull2") + E(180, 60, 12, 8, "glow-blue") + R(6, 50, 7, 20, 3, "glow-blue"),
                 "".join(D(f"M{40 + i * 40},{28 + i * 6} L{30 + i * 40},{8 + i * 6} L{60 + i * 40},{24 + i * 6}z") for i in range(4)) + D("M14,28 L220,58", "accentline"))


def borg(h):
    rnd = random.Random(h)

    def greeble(x0, y0, x1, y1, n):
        out = ""
        for _ in range(n):
            x, y = rnd.uniform(x0, x1 - 8), rnd.uniform(y0, y1 - 8)
            w, hh = rnd.choice([(8, 3), (3, 8), (6, 6), (12, 4)])
            out += R(round(x, 1), round(y, 1), w, hh, 0, "hull2")
        for _ in range(n // 4):
            x, y = rnd.uniform(x0, x1 - 16), rnd.uniform(y0, y1 - 2)
            out += R(round(x, 1), round(y, 1), rnd.uniform(6, 16), 1.2, 0, "glow-green")
        return out

    if h == "corvette":  # probe
        return R(60, 30, 120, 60) + greeble(60, 30, 180, 90, 26)
    if h == "frigate":  # sphere
        return C(120, 60, 56) + "".join(f'<ellipse class="line" cx="120" cy="60" rx="56" ry="{k}" fill="none"/>' for k in (14, 30, 44)) + "".join(L(f"M{120 + 56 * math.cos(a)},{60 + 56 * math.sin(a)} L{120 - 56 * math.cos(a)},{60 - 56 * math.sin(a)}") for a in (0.4, 1.2, 2.0)) + C(120, 60, 6, "glow-green")
    if h == "transport":  # assimilator: long block
        return R(20, 34, 200, 52) + greeble(20, 34, 220, 86, 40)
    if h == "cruiser":  # diamond
        return P([(30, 60), (120, 4), (210, 60), (120, 116)]) + L("M30,60 L210,60 M120,4 L120,116 M75,32 L165,88 M75,88 L165,32") + C(120, 60, 8, "glow-green")
    if h == "battleship":
        return borg_cube()
    if h == "dreadnought":  # tactical cube: cube with armour blocks on every face
        return R(64, 6, 112, 108) + R(52, 30, 12, 60, 0, "hull2") + R(176, 30, 12, 60, 0, "hull2") + R(90, 0, 60, 6, 0, "hull2") + R(90, 114, 60, 6, 0, "hull2") + greeble(66, 8, 174, 112, 40) + R(64, 6, 112, 108, 0, "accentline")


def ferengi(h):
    if h == "corvette":  # shuttle raider: small horseshoe
        return mh(D("M210,60 C210,26 140,18 90,24 L60,30 L80,44 C120,40 160,42 170,60") + W(196, 60),
                 R(58, 28, 8, 8, 3, "glow-orange"))
    if h == "frigate":  # D'Kora raider: horseshoe with a central bulge
        return mh(D("M214,60 C214,18 130,8 70,16 L30,26 L60,42 C110,34 160,40 176,60") + E(160, 60, 30, 18, "hull2") + C(172, 60, 7, "glow-orange") + W(204, 60),
                 R(26, 22, 10, 10, 3, "glow-orange"))
    if h == "transport":  # trader: round pod with horns
        return mh(E(130, 60, 70, 40) + E(130, 60, 40, 22, "hull2") + C(150, 60, 8, "glow-orange") + W(192, 60),
                 D("M70,30 L30,14 L40,30 L80,40z"))
    if h == "cruiser":  # D'Kora marauder: the crescent with horns to the stern
        return mh(D("M226,60 C226,12 120,0 40,12 L10,28 L50,40 C110,26 180,38 190,60") + E(176, 60, 24, 14, "hull2") + C(188, 60, 7, "glow-orange") + W(216, 60),
                 R(8, 22, 12, 10, 3, "glow-orange") + D("M50,18 C110,10 180,18 210,40", "accentline"))
    if h == "battleship":  # marauder flagship: crescent with extra wing ribs
        return mh(D("M230,60 C230,8 120,-2 40,8 L6,26 L48,38 C110,22 186,36 194,60") + E(178, 60, 26, 16, "hull2") + C(190, 60, 8, "glow-orange") + W(220, 60),
                 D("M80,14 L60,0 L110,4z") + D("M120,12 L110,0 L150,4z") + R(4, 20, 12, 10, 3, "glow-orange") + D("M48,14 C110,6 186,14 214,40", "accentline"))
    if h == "dreadnought":  # Nagus flagship: double crescent
        return mh(D("M234,60 C234,6 120,-4 30,8 L4,24 L44,36 C110,20 190,30 196,60") + D("M196,60 C196,40 150,30 110,36 L90,44 L110,52 C140,48 170,50 172,60", "hull2") + C(186, 60, 9, "glow-orange") + W(224, 60),
                 R(2, 18, 12, 10, 3, "glow-orange") + D("M44,12 C120,2 196,12 222,40", "accentline"))


def vulcan(h):
    def ring(cx, r, w=10):
        return f'<circle class="hull" cx="{cx}" cy="60" r="{r}" style="fill:none;stroke-width:{w}" /><circle class="ringfill" cx="{cx}" cy="60" r="{r}"/>'

    def ringd(cx, ry, rx, t=0.6):
        return D(f"M{cx - rx},60 a{rx},{ry} 0 1 0 {2 * rx},0 a{rx},{ry} 0 1 0 {-2 * rx},0z M{cx - rx * t},60 a{rx * t},{ry * t} 0 1 1 {2 * rx * t},0 a{rx * t},{ry * t} 0 1 1 {-2 * rx * t},0z")

    if h == "corvette":  # Suurok: small ring, short hull
        return m(ringd(70, 40, 40) + D("M70,52 L200,56 L214,60 L200,64 L70,68z", "hull2") + W(200, 60) + C(70, 60, 8, "glow-orange"))
    if h == "frigate":  # Sh'Rath: a long wing-shaped hull over the ring
        return m(ringd(60, 46, 46) + D("M40,40 L200,52 L226,60 L200,68 L40,80z", "hull2") + W(210, 60) + C(60, 60, 8, "glow-orange"),
                 L("M60,46 L200,56"))
    if h == "transport":  # long hull with cargo pods, no ring
        return m(R(20, 50, 200, 20, 8) + E(210, 60, 18, 12) + W(218, 60),
                 "".join(R(40 + i * 40, 30, 32, 18, 4, "hull2") for i in range(4)))
    if h == "cruiser":  # D'Kyr: ring at the stern, long forward hull, side nacelles
        return m(ringd(52, 50, 44) + D("M50,48 L224,54 L236,60 L224,66 L50,72z", "hull2") + W(222, 60) + C(52, 60, 8, "glow-orange"),
                 R(90, 26, 100, 8, 4, "hull") + D("M100,34 L120,50 L126,50 L112,34z"))
    if h == "battleship":  # battle cruiser: big ring and two long hulls
        return m(ringd(70, 56, 62) + W(220, 60) + C(70, 60, 10, "glow-orange"),
                 D("M60,30 L210,38 L232,46 L210,50 L60,46z", "hull2") + L("M80,38 L210,44"))
    if h == "dreadnought":  # defense cruiser: two rings in tandem on a spine
        return m(ringd(48, 50, 42) + ringd(140, 42, 36) + D("M40,54 L230,57 L238,60 L230,63 L40,66z", "hull2") + W(226, 60) + C(48, 60, 8, "glow-orange") + C(140, 60, 6, "glow-orange"))


def tholian(h):
    if h == "corvette":  # web spinner
        return mh(P([(20, 60), (34, 10), (222, 60)]) + P([(60, 60), (66, 38), (184, 60)], "hull2") + W(200, 60, 3.5))
    if h == "frigate":  # arrowhead with side spikes
        return mh(P([(30, 60), (44, 22), (222, 60)]) + P([(70, 60), (76, 44), (190, 60)], "hull2") + W(204, 60),
                 P([(70, 36), (50, 4), (100, 30)]) + P([(120, 44), (110, 16), (150, 40)]))
    if h == "transport":  # crystal diamond
        return mh(P([(20, 60), (120, 20), (220, 60)]) + P([(60, 60), (120, 38), (180, 60)], "hull2") + W(206, 60))
    if h == "cruiser":  # twin arrowheads joined at the stern
        return mh(P([(20, 60), (20, 40), (120, 46), (226, 60)]) + W(210, 60),
                 P([(30, 40), (40, 14), (200, 34), (120, 42)]) + P([(60, 30), (64, 22), (170, 32)], "hull2"))
    if h == "battleship":  # tower ship: hexagonal crystal
        return mh(P([(30, 60), (70, 14), (170, 14), (226, 60)]) + P([(70, 60), (94, 34), (150, 34), (186, 60)], "hull2") + W(210, 60),
                 L("M70,14 L94,34 M170,14 L150,34"))
    if h == "dreadnought":  # star crystal
        pts = []
        for k in range(16):
            a = math.pi * k / 8
            r = 58 if k % 2 == 0 else 26
            pts.append((round(120 + r * 1.9 * math.cos(a) * (1 if k else 1), 1), round(60 + r * math.sin(a), 1)))
        return P(pts) + P([(120 + 30 * math.cos(math.pi * k / 4), 60 + 16 * math.sin(math.pi * k / 4)) for k in range(8)], "hull2") + W(220, 60)


# ------------------------------------------------------------------ STAR WARS

def empire(h):
    if h == "corvette":  # Raider: small wedge with a big engine block
        return m(P([(20, 30), (226, 60), (20, 90)]) + R(14, 40, 50, 40, 3, "hull2") + C(12, 52, 4, "glow-blue") + C(12, 68, 4, "glow-blue") + L("M30,60 L210,60"),
                 D("M20,30 L226,60", "accentline"))
    if h == "frigate":  # Arquitens: long rectangular hull with turrets and a pointed bow
        return m(D("M20,40 L170,40 L230,60 L170,80 L20,80z") + R(30, 48, 110, 24, 3, "hull2") + C(10, 60, 6, "glow-blue") + L("M30,60 L220,60"),
                 C(60, 40, 6, "hull2") + C(120, 40, 6, "hull2") + D("M20,40 L170,40", "accentline"))
    if h == "transport":  # Gozanti: rounded body with cargo clamps
        return m(D("M20,46 L190,46 Q226,48 230,60") + R(60, 40, 90, 40, 6, "hull2") + C(14, 60, 5, "glow-blue") + W(214, 60),
                 R(70, 24, 70, 14, 3) + C(14, 50, 4, "glow-blue"))
    if h == "cruiser":  # Victory: wedge with stepped sides, superstructure aft
        return m(D("M16,14 L120,32 L130,26 L234,60 L16,106z") + D("M24,36 L180,58 L180,62 L24,84z", "hull2") + R(20, 46, 34, 28, 2) + R(22, 40, 9, 40, 2) + C(10, 60, 6, "glow-blue") + L("M20,60 L226,60"),
                 D("M16,14 L120,32", "accentline") + C(10, 46, 4.5, "glow-blue"))
    if h == "battleship":
        return star_destroyer()
    if h == "dreadnought":  # Executor: a very long, thin arrowhead with a city-like spine
        return m(P([(6, 38), (238, 60), (6, 82)]) + R(10, 54, 160, 12, 2, "hull2") + "".join(R(20 + i * 18, 48, 12, 24, 1, "hull") for i in range(7)) + R(12, 40, 16, 40, 2) + L("M12,60 L232,60"),
                 "".join(C(7, 41 + i * 5, 2.4, "glow-blue") for i in range(4)) + D("M6,38 L238,60", "accentline"))


def republic(h):
    red = "accent"
    if h == "corvette":  # Pelta: compact wedge with folded wings
        return m(P([(30, 36), (210, 60), (30, 84)]) + P([(36, 52), (170, 60), (36, 68)], red) + C(26, 60, 5, "glow-blue"),
                 P([(30, 36), (14, 14), (70, 30), (70, 42)]))
    if h == "frigate":  # Consular: hammerhead bow on a slim hull
        return m(R(30, 50, 160, 20, 6) + D("M180,30 L222,40 L222,80 L180,90 Q174,60 180,30z") + R(188, 36, 6, 48, 0, red) + C(26, 54, 4, "glow-blue") + C(26, 66, 4, "glow-blue") + W(212, 60),
                 R(30, 40, 60, 12, 4, "hull2"))
    if h == "transport":  # LAAT carrier: broad wings around a central body
        return m(R(40, 44, 160, 32, 10) + E(200, 60, 22, 16) + W(212, 60) + R(80, 52, 80, 16, 4, red),
                 D("M80,44 L70,10 L120,10 L130,44z") + C(98, 18, 5, "hull2"))
    if h == "cruiser":  # Acclamator: wedge with a rounded stern and red lines
        return m(D("M30,20 L226,60 L30,100 Q14,60 30,20z") + P([(40, 52), (190, 60), (40, 68)], red) + R(36, 44, 28, 32, 3, "hull2") + C(22, 50, 5, "glow-blue") + C(22, 70, 5, "glow-blue"),
                 D("M30,20 L226,60", "accentline"))
    if h == "battleship":  # Venator: wedge split by a long red flight deck, twin bridge towers
        return m(P([(14, 12), (234, 60), (14, 108)]) + P([(20, 54), (210, 60), (20, 66)], red) + C(10, 48, 5, "glow-blue") + C(10, 72, 5, "glow-blue") + C(10, 60, 5, "glow-blue"),
                 R(24, 38, 30, 10, 2, "hull2") + C(34, 36, 4, "hull2") + D("M14,12 L234,60", "accentline") + L("M40,26 L190,54"))
    if h == "dreadnought":  # Mandator: very long, narrow wedge with an armoured spine
        return m(P([(8, 26), (238, 60), (8, 94)]) + R(12, 54, 200, 12, 2, red) + R(14, 42, 40, 36, 2, "hull2") + "".join(C(6, 40 + i * 8, 3, "glow-blue") for i in range(6)),
                 D("M8,26 L238,60", "accentline") + L("M30,34 L200,56"))


def mandalorian(h):
    if h == "corvette":  # Kom'rk: narrow hull, tall swept wings set back
        return m(D("M24,50 L200,54 L230,60 L200,66 L24,70z", "hull2") + E(196, 60, 16, 8, "win") + R(20, 54, 8, 12, 3, "glow-orange"),
                 D("M50,54 L60,10 L84,10 L120,54z") + D("M62,14 L80,14 L110,50", "accentline"))
    if h == "frigate":  # Fang: an arrow with a T-wing at the stern
        return m(P([(40, 50), (226, 60), (40, 70)], "hull2") + R(30, 30, 30, 60, 4) + W(200, 60) + R(26, 52, 6, 16, 3, "glow-orange"),
                 D("M60,44 L100,20 L120,24 L90,50z") + D("M32,32 L58,32", "accentline"))
    if h == "transport":  # boxy hull with fins
        return m(R(30, 40, 170, 40, 4) + D("M200,44 L226,60 L200,76z") + R(26, 50, 6, 20, 3, "glow-orange") + W(210, 60),
                 D("M40,40 L30,14 L70,14 L80,40z") + L("M40,50 h150"))
    if h == "cruiser":  # Kandosii: crescent wings swept forward around the hull
        return m(D("M30,52 L200,56 L230,60 L200,64 L30,68z", "hull2") + W(210, 60) + R(26, 54, 6, 12, 3, "glow-orange"),
                 D("M40,52 C40,20 120,4 200,24 L190,30 C130,18 80,30 70,52z") + D("M60,40 C80,20 140,12 190,26", "accentline"))
    if h == "battleship":  # Keldabe: thick hull, four large fins
        return m(R(20, 40, 190, 40, 10) + D("M200,44 L234,60 L200,76z") + R(40, 52, 140, 16, 4, "hull2") + W(220, 60) + R(16, 50, 6, 20, 3, "glow-orange"),
                 D("M50,40 L40,4 L80,4 L96,40z") + D("M130,40 L130,12 L160,12 L170,40z") + D("M44,8 L78,8", "accentline"))
    if h == "dreadnought":  # supercruiser: long arrow with two pairs of swept wings
        return m(P([(10, 44), (236, 60), (10, 76)]) + R(20, 52, 160, 16, 4, "hull2") + W(220, 60) + R(6, 52, 6, 16, 3, "glow-orange"),
                 D("M30,46 L20,6 L60,6 L96,48z") + D("M120,52 L130,22 L160,24 L170,54z") + D("M24,10 L58,10 L90,44", "accentline"))


def geonosian(h):
    if h == "corvette":  # Nantex: organic needle
        return m(D("M16,60 C30,34 120,40 230,60") + D("M50,58 C90,50 150,52 204,60", "hull2") + E(130, 60, 10, 6, "win"),
                 D("M40,48 L20,16 L80,42z"))
    if h == "frigate":  # hive frigate: ribbed seed
        return m(E(120, 60, 100, 32) + "".join(L(f"M{40 + i * 20},{36 + abs(i - 4) * 2} Q{50 + i * 20},60 {40 + i * 20},{84 - abs(i - 4) * 2}") for i in range(9)) + W(212, 60) + C(22, 60, 5, "glow-orange"))
    if h == "transport":  # core ship: a sphere
        return C(120, 60, 54) + C(120, 60, 34, "hull2") + "".join(L(f"M{120 + 54 * math.cos(a)},{60 + 54 * math.sin(a)} L{120 + 34 * math.cos(a)},{60 + 34 * math.sin(a)}") for a in [i * math.pi / 6 for i in range(12)]) + C(120, 60, 8, "glow-orange")
    if h == "cruiser":  # twin pods joined
        return m(E(80, 60, 60, 26) + E(170, 60, 50, 20) + R(110, 52, 40, 16, 4, "hull2") + W(212, 60) + C(24, 60, 5, "glow-orange"))
    if h == "battleship":  # hive carrier: three spheres clustered
        return m(E(124, 60, 108, 30) + "".join(C(60 + i * 50, 60, 18, "hull2") for i in range(3)) + W(220, 60) + C(18, 60, 6, "glow-orange"),
                 "".join(E(60 + i * 50, 30, 20, 10) for i in range(3)))
    if h == "dreadnought":  # hive world-ship: sphere with radiating spines
        spines = "".join(P([(120 + 46 * math.cos(a - 0.12), 60 + 46 * math.sin(a - 0.12) * 0.9), (120 + 74 * math.cos(a), 60 + 58 * math.sin(a)), (120 + 46 * math.cos(a + 0.12), 60 + 46 * math.sin(a + 0.12) * 0.9)]) for a in [i * math.pi / 5 for i in range(10)])
        return spines + E(120, 60, 50, 46) + E(120, 60, 30, 28, "hull2") + C(120, 60, 9, "glow-orange")


def wookiee(h):
    if h == "corvette":  # gunship: chunky hull, big stern fins
        return m(E(130, 60, 80, 26) + R(60, 54, 120, 12, 6, "hull2") + W(200, 60) + C(52, 60, 5, "glow-orange"),
                 D("M40,46 L20,8 L64,16 L80,40z"))
    if h == "frigate":  # catamaran: twin hulls
        return m(R(80, 52, 60, 16, 6, "hull2") + W(150, 60),
                 E(120, 30, 100, 16) + R(30, 26, 160, 8, 4, "hull2") + C(22, 30, 5, "glow-orange") + W(212, 30))
    if h == "transport":  # ribbed rounded freighter
        return m(E(120, 60, 100, 40) + "".join(L(f"M{50 + i * 22},{28} Q{56 + i * 22},60 {50 + i * 22},92") for i in range(7)) + W(208, 60) + C(24, 60, 6, "glow-orange"))
    if h == "cruiser":  # long organic body with fins
        return m(D("M20,50 C80,40 180,40 230,60 C180,80 80,80 20,70z") + R(50, 54, 140, 12, 6, "hull2") + W(214, 60) + C(18, 60, 5, "glow-orange"),
                 D("M50,46 L40,14 L80,24 L90,44z") + D("M120,44 L118,24 L150,30 L156,44z"))
    if h == "battleship":  # broad wedge with branching fins
        return m(D("M20,30 C100,30 200,44 234,60 C200,76 100,90 20,90z") + D("M40,48 L200,58 L200,62 L40,72z", "hull2") + W(218, 60) + C(16, 50, 5, "glow-orange") + C(16, 70, 5, "glow-orange"),
                 D("M60,32 L50,6 L74,4 L90,30z") + D("M66,12 L44,2", "hull2") + D("M120,36 L118,14 L140,14 L150,38z"))
    if h == "dreadnought":  # flagship: massive, many fins
        return m(D("M10,26 C100,20 210,40 236,60 C210,80 100,100 10,94z") + D("M30,44 L210,58 L210,62 L30,76z", "hull2") + W(222, 60) + "".join(C(8, 40 + i * 10, 4, "glow-orange") for i in range(5)),
                 "".join(D(f"M{40 + i * 50},{28 - i} L{30 + i * 50},{2 + i * 2} L{60 + i * 50},{2 + i * 2} L{74 + i * 50},{30 - i}z") for i in range(3)))


def hutt(h):
    if h == "corvette":  # small bulbous corvette
        return m(E(110, 60, 80, 30) + E(196, 60, 26, 16, "hull2") + W(212, 60) + C(30, 60, 6, "glow-orange") + E(100, 60, 40, 14, "accentline"))
    if h == "frigate":  # Szajin: elongated with a forward spike
        return m(E(100, 60, 80, 26) + P([(170, 52), (234, 60), (170, 68)], "hull2") + W(186, 60) + C(22, 60, 5, "glow-orange"),
                 D("M60,38 L50,16 L90,30z"))
    if h == "transport":  # big round freighter
        return m(E(100, 60, 80, 46) + E(96, 60, 46, 26, "hull2") + D("M160,38 C200,40 230,50 234,60 C230,70 200,80 160,82z") + W(218, 60, 3.5) + C(22, 60, 7, "glow-orange"))
    if h == "cruiser":  # Kaloth battlecruiser: wide with forward prongs
        return m(E(110, 60, 90, 40) + E(110, 60, 50, 20, "hull2") + W(200, 60) + C(24, 60, 6, "glow-orange"),
                 D("M150,32 L226,26 L220,38 L160,44z") + E(80, 24, 24, 8, "accent"))
    if h == "battleship":  # Hutt dreadnaught: a slug with towers
        return m(D("M10,40 C80,24 200,30 236,60 C200,90 80,96 10,80z") + E(120, 60, 50, 18, "hull2") + W(220, 60) + C(10, 60, 6, "glow-orange"),
                 C(80, 34, 9, "accent") + C(140, 36, 7, "accent"))
    if h == "dreadnought":  # flagship: palace barge with domes
        return m(R(20, 26, 180, 68, 30) + D("M190,36 L236,60 L190,84z") + E(110, 60, 60, 18, "hull2") + C(110, 60, 14, "accent") + W(222, 60) + C(16, 60, 7, "glow-orange"),
                 C(60, 36, 10, "accent") + C(160, 38, 9, "accent") + L("M40,30 h140"))


def separatist(h):
    if h == "corvette":  # Hyena bomber wing: two small bombers in formation
        return m("", D("M30,14 L170,24 L214,34 L170,44 L30,54 L54,34z") + D("M80,16 L100,0 L120,2 L110,20z") + W(186, 34, 3) + C(34, 34, 5, "glow-blue"))
    if h == "frigate":  # Munificent: long spine with a tall bow fin
        return m(R(16, 50, 170, 20, 4) + D("M150,8 L214,46 L214,74 L150,112 L172,60z") + C(12, 60, 6, "glow-blue") + L("M20,60 h180"),
                 R(50, 40, 60, 10, 2, "hull2"))
    if h == "transport":  # C-9979: wide wings and a central body
        return m(R(30, 46, 180, 28, 12) + E(210, 60, 18, 14) + W(220, 60),
                 D("M90,46 L80,4 L140,4 L150,46z") + L("M86,20 h60"))
    if h == "cruiser":  # Recusant: long needle with a bow fork
        return m(D("M10,52 L200,54 L236,46 L226,60 L236,74 L200,66 L10,68z") + R(60, 46, 60, 28, 4, "hull2") + C(8, 60, 5, "glow-blue"),
                 L("M20,56 h170"))
    if h == "battleship":  # Providence: long rounded hull with a bow cleft
        return m(D("M10,40 L190,40 C220,40 236,50 236,56 L210,60 L236,64 C236,70 220,80 190,80 L10,80z") + R(40, 50, 120, 20, 6, "hull2") + C(8, 48, 5, "glow-blue") + C(8, 72, 5, "glow-blue") + W(160, 60),
                 R(60, 30, 50, 10, 3, "hull2") + L("M20,46 h170"))
    if h == "dreadnought":
        return lucrehulk()


def chiss(h):
    if h == "corvette":  # clawcraft: ball cockpit and claw wings
        return m(C(150, 60, 22, "hull2") + W(160, 60, 5) + R(110, 56, 30, 8, 3) + C(104, 60, 5, "glow-blue"),
                 D("M120,52 L60,6 L84,4 L150,44z") + D("M60,6 L40,22 L56,26z"))
    if h == "frigate":  # Chaf destroyer: sleek arrow of hexagonal plates
        return m(P([(20, 40), (190, 46), (236, 60), (190, 74), (20, 80)]) + "".join(P([(40 + i * 34, 52), (52 + i * 34, 46), (66 + i * 34, 52), (66 + i * 34, 68), (52 + i * 34, 74), (40 + i * 34, 68)], "hull2") for i in range(5)) + C(16, 60, 5, "glow-blue"),
                 D("M30,40 L20,14 L60,30z"))
    if h == "transport":  # wedge with pods
        return m(P([(30, 40), (220, 60), (30, 80)]) + C(26, 60, 5, "glow-blue"),
                 R(50, 24, 80, 14, 6, "hull2"))
    if h == "cruiser":  # sleek triangle with swept fins
        return m(P([(20, 30), (236, 60), (20, 90)]) + P([(40, 50), (180, 60), (40, 70)], "hull2") + C(14, 60, 5, "glow-blue"),
                 D("M40,34 L20,4 L90,26z") + D("M20,30 L236,60", "accentline"))
    if h == "battleship":  # heavy cruiser: wide angular hull, double fins
        return m(P([(14, 22), (120, 30), (238, 60), (120, 90), (14, 98)]) + P([(30, 46), (200, 60), (30, 74)], "hull2") + C(10, 50, 5, "glow-blue") + C(10, 70, 5, "glow-blue"),
                 D("M40,26 L24,2 L80,22z") + D("M100,30 L90,10 L130,28z") + D("M14,22 L120,30 L238,60", "accentline"))
    if h == "dreadnought":  # Chiss star destroyer: segmented wedge with swept fins
        return m(P([(10, 14), (238, 60), (10, 106)]) + "".join(P([(20 + i * 36, 60 - (46 - i * 8)), (56 + i * 36, 60 - (40 - i * 8)), (56 + i * 36, 60 + (40 - i * 8)), (20 + i * 36, 60 + (46 - i * 8))], "hull2") for i in range(4)) + C(8, 60, 6, "glow-blue"),
                 D("M30,18 L10,0 L80,10z") + D("M10,14 L238,60", "accentline"))


def rebels(h):
    if h == "corvette":
        return cr90()
    if h == "frigate":  # Nebulon-B: engine block, thin spar, big forward block
        return m(R(10, 38, 50, 44, 4) + R(56, 55, 70, 10, 2, "hull2") + D("M120,26 L226,40 L226,80 L120,94z") + R(126, 30, 6, 60, 0, "accent") + "".join(C(9, 44 + i * 8, 3, "glow-orange") for i in range(5)) + W(214, 60),
                 L("M130,36 L220,46"))
    if h == "transport":  # GR-75: a long seed pod with an open cargo spine
        return m(D("M20,60 C40,28 180,24 230,60") + R(50, 54, 150, 12, 3, "hull2") + "".join(R(60 + i * 26, 46, 18, 8, 2, "hull") for i in range(5)) + C(18, 60, 6, "glow-orange") + W(220, 60))
    if h == "cruiser":  # MC75: tall organic wedge with an arched bow
        return m(D("M20,30 C80,22 170,30 230,60 C170,90 80,98 20,90 Q10,60 20,30z") + D("M40,50 C100,46 170,50 210,60 C170,70 100,74 40,70z", "hull2") + W(218, 60) + C(16, 46, 5, "glow-blue") + C(16, 74, 5, "glow-blue"),
                 D("M30,34 C90,26 170,34 220,56", "accentline") + "".join(C(50 + i * 22, 38 + i, 1.2, "win") for i in range(7)))
    if h == "battleship":
        return mc80()
    if h == "dreadnought":  # MC85: very long, smooth organic hull
        return m(E(122, 60, 116, 34) + E(160, 60, 60, 14, "hull2") + W(230, 60) + "".join(C(8, 48 + i * 8, 3.5, "glow-blue") for i in range(4)),
                 D("M20,44 Q122,18 228,48", "accentline") + "".join(C(30 + i * 12, 40 - 8 * math.sin(i / 16 * math.pi), 1, "win") for i in range(17)) + E(90, 28, 22, 6))


TREK = [("terran", "#4fa3ff", fed), ("ursoni", "#e53935", klingon), ("felari", "#27ae60", romulan), ("kraal", "#a1887f", cardassian),
        ("saurak", "#9b59b6", dominion), ("mekkan", "#b0bec5", borg), ("aviari", "#ff9800", ferengi), ("psyrrh", "#ffd54f", vulcan), ("lithari", "#ff6fb5", tholian)]
SW = [("terran", "#cfd8dc", empire), ("lithari", "#e53935", rebels), ("mekkan", "#7e57c2", separatist), ("saurak", "#81d4fa", republic), ("felari", "#43a047", mandalorian),
      ("aviari", "#9e9d24", hutt), ("psyrrh", "#1e88e5", chiss), ("ursoni", "#8d6e63", wookiee), ("kraal", "#d4a03c", geonosian)]
