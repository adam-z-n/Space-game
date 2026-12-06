"""Vector ship artwork (shared shapes for vector_fleet.py): top-down, bow to the right, viewBox 0 0 240 120. Each ship has centre
elements and half elements (top half, mirrored to the bottom). Roles (CSS classes): hull, hull2, line, accent,
accentline, win, glow-blue/red/green/orange."""
import math
import random

M = 'transform="translate(0,120) scale(1,-1)"'


def mirror(center, half):
    return center + f"<g>{half}</g><g {M}>{half}</g>"


def galaxy():
    half = """
<path class="hull2" d="M22,16 h86 a7,7 0 0 1 0,14 h-86 a7,7 0 0 1 0,-14z"/>
<rect class="glow-blue" x="30" y="21" width="72" height="4" rx="2"/>
<circle class="glow-red" cx="110" cy="23" r="5.5"/>
<path class="hull2" d="M68,30 L96,52 L104,52 L84,30z"/>
<path class="line" d="M26,19 h80"/>
"""
    center = """
<path class="hull" d="M56,51 h62 q12,9 0,18 h-62 q-9,-9 0,-18z"/>
<path class="line" d="M62,56 h52 M62,64 h52"/>
<circle class="glow-blue" cx="120" cy="60" r="4.5"/>
<path class="hull" d="M112,54 L140,55 L140,65 L112,66z"/>
<ellipse class="hull" cx="172" cy="60" rx="58" ry="50"/>
<ellipse class="accentline" cx="172" cy="60" rx="53" ry="45"/>
<ellipse class="line" cx="172" cy="60" rx="40" ry="34"/>
<ellipse class="line" cx="172" cy="60" rx="22" ry="19"/>
<ellipse class="hull2" cx="176" cy="60" rx="11" ry="10"/>
<circle class="win" cx="178" cy="60" r="3.5"/>
<path class="line" d="M118,60 L230,60"/>
"""
    win = "".join(f'<circle class="win" cx="{172 + 46 * math.cos(a)}" cy="{60 + 39 * math.sin(a)}" r="0.9"/>' for a in [i * math.pi / 14 for i in range(28)])
    return mirror(center + win, half)


def bird_of_prey():
    half = """
<path class="hull" d="M66,52 C58,32 46,16 34,6 L50,3 C76,18 100,38 114,52z"/>
<path class="line" d="M56,30 L98,48 M46,16 L84,40"/>
<path class="accentline" d="M44,12 C66,24 88,38 104,50"/>
<rect class="hull2" x="28" y="0.5" width="26" height="6" rx="2.5"/>
<circle class="glow-red" cx="55" cy="3.5" r="2.4"/>
"""
    center = """
<path class="hull" d="M36,47 Q72,38 112,49 L112,71 Q72,82 36,73 Q26,60 36,47z"/>
<path class="line" d="M46,54 Q74,48 104,54 M46,66 Q74,72 104,66"/>
<rect class="glow-red" x="31" y="53" width="7" height="14" rx="3"/>
<path class="hull2" d="M108,55 L174,57 L174,63 L108,65z"/>
<path class="hull" d="M168,47 Q200,44 218,60 Q200,76 168,73 Q177,60 168,47z"/>
<path class="line" d="M178,52 Q200,52 210,60 Q200,68 178,68"/>
<circle class="win" cx="198" cy="60" r="3"/>
<circle class="glow-red" cx="216" cy="60" r="2.6"/>
"""
    return mirror(center, half)


def borg_cube():
    rnd = random.Random(7)
    parts = ['<rect class="hull" x="62" y="2" width="116" height="116"/>']
    for _ in range(90):
        x, y = rnd.uniform(64, 170), rnd.uniform(4, 110)
        w, h = rnd.choice([(8, 3), (3, 8), (6, 6), (12, 4), (4, 12)])
        parts.append(f'<rect class="hull2" x="{x:.1f}" y="{y:.1f}" width="{w}" height="{h}"/>')
    for _ in range(26):
        x, y = rnd.uniform(64, 172), rnd.uniform(4, 114)
        if rnd.random() < 0.5:
            parts.append(f'<rect class="glow-green" x="{x:.1f}" y="{y:.1f}" width="{rnd.uniform(6, 20):.1f}" height="1.2"/>')
        else:
            parts.append(f'<rect class="glow-green" x="{x:.1f}" y="{y:.1f}" width="1.2" height="{rnd.uniform(6, 20):.1f}"/>')
    parts.append('<path class="line" d="M62,40 h116 M62,80 h116 M101,2 v116 M140,2 v116"/>')
    parts.append('<rect class="accentline" x="64" y="4" width="112" height="112" fill="none"/>')
    return "".join(parts)


def warbird():
    half = """
<path class="hull" d="M28,58 C28,20 70,4 120,6 C152,7 168,20 174,42 L162,44 C152,28 132,20 110,20 C72,22 48,36 46,58z"/>
<path class="line" d="M40,50 C44,26 76,14 112,13 C140,13 156,24 166,40"/>
<path class="accent" d="M86,9 L112,11 L104,16 L96,13 L88,17z"/>
"""
    center = """
<path class="hull2" d="M24,48 h24 v24 h-24 q-6,-12 0,-24z"/>
<rect class="glow-green" x="21" y="52" width="5" height="16" rx="2"/>
<path class="hull" d="M154,40 L178,42 L178,78 L154,80z"/>
<path class="hull2" d="M176,55 L206,56 L206,64 L176,65z"/>
<path class="hull" d="M200,48 Q228,50 236,60 Q228,70 200,72z"/>
<circle class="win" cx="222" cy="60" r="2.6"/>
<circle class="glow-green" cx="235" cy="60" r="2"/>
"""
    return mirror(center, half)


def star_destroyer():
    half = """
<path class="line" d="M14,8 L232,60"/>
<path class="accentline" d="M16,12 L226,60"/>
<path class="line" d="M40,26 L200,57 M70,30 L160,52"/>
<circle class="hull2" cx="30" cy="35" r="4.5"/>
<circle class="glow-blue" cx="9" cy="47" r="5"/>
"""
    center = """
<path class="hull" d="M14,8 L232,60 L14,112 L8,100 L8,20z"/>
<path class="hull2" d="M22,30 L184,58 L184,62 L22,90z"/>
<path class="line" d="M20,60 L226,60"/>
<rect class="hull" x="22" y="44" width="44" height="32" rx="2"/>
<rect class="hull2" x="27" y="50" width="32" height="20"/>
<path class="line" d="M27,55 h32 M27,60 h32 M27,65 h32"/>
<rect class="hull" x="24" y="38" width="11" height="44" rx="2"/>
<circle class="glow-blue" cx="9" cy="60" r="6"/>
<circle class="win" cx="31" cy="60" r="1.6"/>
"""
    return mirror(center, half)


def cr90():
    engines = "".join(f'<circle class="glow-orange" cx="19" cy="{30 + i * 6}" r="2.6"/>' for i in range(11))
    center = f"""
<path class="hull" d="M20,22 L86,32 L86,88 L20,98 Q14,60 20,22z"/>
<path class="line" d="M30,30 L80,36 M30,90 L80,84 M40,40 v40 M60,40 v40"/>
<rect class="hull" x="82" y="48" width="114" height="24" rx="7"/>
<path class="line" d="M90,54 h100 M90,66 h100"/>
<rect class="hull2" x="120" y="44" width="30" height="32" rx="4"/>
<path class="hull" d="M190,28 L224,33 L224,87 L190,92 Q183,60 190,28z"/>
<rect class="accent" x="196" y="34" width="6" height="52"/>
<rect class="accent" x="206" y="35" width="3" height="50"/>
<circle class="win" cx="218" cy="60" r="2.4"/>
{engines}
"""
    return center


def mc80():
    pods = "".join(f'<ellipse class="hull" cx="{x}" cy="{60 - 40 * math.sqrt(max(0, 1 - ((x - 122) / 112) ** 2))}" rx="9" ry="6"/>' for x in range(30, 220, 18))
    wins = "".join(f'<circle class="win" cx="{x}" cy="{y}" r="0.9"/>' for x in range(40, 210, 7) for y in (44, 50) if abs(x - 122) < 95)
    half = pods + wins + '<path class="accentline" d="M30,46 Q122,26 214,46"/>'
    center = """
<ellipse class="hull" cx="122" cy="60" rx="112" ry="40"/>
<path class="line" d="M16,60 L234,60 M30,48 Q122,36 214,48 M30,72 Q122,84 214,72"/>
<ellipse class="hull2" cx="170" cy="60" rx="28" ry="14"/>
<circle class="win" cx="214" cy="60" r="3"/>
<ellipse class="glow-blue" cx="12" cy="52" rx="4" ry="5"/><ellipse class="glow-blue" cx="12" cy="68" rx="4" ry="5"/><ellipse class="glow-blue" cx="10" cy="60" rx="4" ry="5"/>
"""
    return mirror(center, half)


def lucrehulk():
    cx, cy, ro, ri = 112, 60, 58, 36
    a0, a1 = math.radians(32), math.radians(328)

    def pt(r, a):
        return f"{cx + r * math.cos(a):.1f},{cy + r * math.sin(a):.1f}"

    ring = f'<path class="hull" d="M{pt(ro, a0)} A{ro},{ro} 0 1 1 {pt(ro, a1)} L{pt(ri, a1)} A{ri},{ri} 0 1 0 {pt(ri, a0)}z"/>'
    arms = f'<path class="hull" d="M{pt(ro, a0)} L{cx + 92},{cy + 26} L{cx + 92},{cy + 14} L{pt(ri, a0)}z"/><path class="hull" d="M{pt(ro, a1)} L{cx + 92},{cy - 26} L{cx + 92},{cy - 14} L{pt(ri, a1)}z"/>'
    lines = f'<circle class="line" cx="{cx}" cy="{cy}" r="{(ro + ri) / 2}" fill="none" stroke-dasharray="3 4"/>'
    accent = f'<circle class="accentline" cx="{cx}" cy="{cy}" r="{ro - 3}" fill="none" stroke-dasharray="60 400"/>'
    sphere = f'<circle class="hull2" cx="{cx}" cy="{cy}" r="22"/><circle class="line" cx="{cx}" cy="{cy}" r="14" fill="none"/><circle class="win" cx="{cx + 8}" cy="{cy}" r="2.5"/>'
    engines = "".join(f'<circle class="glow-blue" cx="{cx - ro - 2}" cy="{cy + d}" r="3"/>' for d in (-16, -8, 0, 8, 16))
    return ring + arms + lines + accent + sphere + engines
