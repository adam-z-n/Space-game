"""Writes the CSS for the six factions with a fully custom interface (Borg, Romulans, Klingons, Empire, Separatists,
Mandalorians) into src/web/factions.css, from one template so every element the theme styles is covered.
Run: python3 scripts/themes/faction_css.py"""

GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
SCRATCH = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='240' height='240'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.004 0.55' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .45 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"
MONO = "ui-monospace, Menlo, Consolas, monospace"
BESKAR = f"{SCRATCH}, linear-gradient(105deg, #b8c2ca, #7d8891 45%, #9aa5ae 60%, #5d666e)"
TAN = f"{GRAIN}, linear-gradient(#a8936d, #6f5f44)"

STYLES = {
    "borg": dict(
        body="#000", display=MONO, text="#9fffb8", muted="#5f8a6a", accent="#3fdc6a",
        bar_bg="#000 linear-gradient(#3fdc6a14 1px, transparent 1px) 0 0 / 100% 8px", bar_edge="1px solid #3fdc6a",
        title="#3fdc6a", subtitle="#5f8a6a", tracking=".2em",
        btn_bg="#031a0a", btn_fg="#3fdc6a", btn_border="1px solid #3fdc6a", btn_radius="0", btn_shadow="inset 0 0 8px #3fdc6a33", btn_clip="none", btn_font=MONO,
        primary_bg="#3fdc6a", primary_fg="#000",
        sheet_bg="linear-gradient(90deg, #3fdc6a10 1px, transparent 1px) 0 0 / 12px 12px, linear-gradient(#3fdc6a10 1px, transparent 1px) 0 0 / 12px 12px, #000",
        sheet_border="1px solid #3fdc6a", sheet_radius="0", sheet_shadow="0 0 0 3px #000, 0 0 0 4px #3fdc6a55, 0 0 20px #3fdc6a33", sheet_clip="none", sheet_font=MONO, sheet_fg="#9fffb8",
        h2="#3fdc6a", h2_font=MONO, h2_tracking=".3em", h2_shadow="0 0 8px #3fdc6a", line="#3fdc6a33", fill="#3fdc6a",
        lane="#3fdc6a", lane_op=".6", label="#5f8a6a", label_own="#3fdc6a", label_foe="#9fc8ff", label_font=MONO, grid="#3fdc6a", grid_minor=".07", grid_major=".16", sensors="#3fdc6a",
        extra="""
:root[data-faction="borg"] .sheet::before { content: ""; position: absolute; right: 54px; top: 14px; width: 18px; height: 18px; border: 2px solid #3fdc6a; box-shadow: 5px 5px 0 -2px #000, 5px 5px 0 0 #3fdc6a; pointer-events: none; }
:root[data-faction="borg"] .sheet.panel::before { right: 60px; }
""",
    ),
    "romulan": dict(
        body="radial-gradient(ellipse at 45% 55%, #0c2a1e, #030a07 75%)", display="Antonio, sans-serif", text="#d8f0e2", muted="#6fae8c", accent="#e4cd7a",
        bar_bg="linear-gradient(#0f241b, #07140e)", bar_edge="1px solid #c9b36a",
        title="#e4cd7a", subtitle="#6fae8c", tracking=".08em",
        btn_bg="linear-gradient(#173a2b, #0c2219)", btn_fg="#e4cd7a", btn_border="1px solid #c9b36a", btn_radius="14px 4px", btn_shadow="none", btn_clip="none", btn_font="Antonio, sans-serif",
        primary_bg="linear-gradient(#e4cd7a, #9c7f2e)", primary_fg="#08140e",
        sheet_bg="radial-gradient(ellipse at 50% 0%, #1e4a37, #0a1a13 70%)", sheet_border="1px solid #c9b36a", sheet_radius="70px 70px 8px 8px / 26px 26px 8px 8px",
        sheet_shadow="inset 0 2px 0 #3aa57a66, 0 8px 24px #000c", sheet_clip="none", sheet_font="inherit", sheet_fg="#d8f0e2",
        h2="#e4cd7a", h2_font="Antonio, sans-serif", h2_tracking=".14em", h2_shadow="none", line="#c9b36a44", fill="#e4cd7a",
        lane="#c9b36a", lane_op=".45", label="#6fae8c", label_own="#e4cd7a", label_foe="#9fc8ff", label_font="Antonio, sans-serif", grid="#3aa57a", grid_minor=".1", grid_major=".2", sensors="#3aa57a",
        extra=""":root[data-faction="romulan"] .sheet { padding-top: 18px; }
:root[data-faction="romulan"] .sheet h2 { justify-content: center; }
""",
    ),
    "klingon": dict(
        body="radial-gradient(ellipse at 45% 55%, #2a0705, #070101 75%)", display="Antonio, sans-serif", text="#f1d6c8", muted="#c08a4a", accent="#ff5a4a",
        bar_bg="linear-gradient(#2a0c08, #120302)", bar_edge="2px solid #c08a4a",
        title="#ff5a4a", subtitle="#c08a4a", tracking=".1em",
        btn_bg="linear-gradient(#5a1a12, #2a0805)", btn_fg="#f1c08a", btn_border="1px solid #c08a4a", btn_radius="0", btn_shadow="none", btn_clip="polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)", btn_font="Antonio, sans-serif",
        primary_bg="linear-gradient(#e0433a, #8a1a12)", primary_fg="#fff",
        sheet_bg="linear-gradient(170deg, #2a0805, #0c0201 60%)", sheet_border="0", sheet_radius="0",
        sheet_shadow="inset 0 3px 0 #c08a4a", sheet_clip="polygon(0 18px, 18px 0, 60% 0, 64% 10px, 100% 10px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%)",
        sheet_font="inherit", sheet_fg="#f1d6c8",
        h2="#ff5a4a", h2_font="Antonio, sans-serif", h2_tracking=".16em", h2_shadow="none", line="#c08a4a55", fill="#ff5a4a",
        lane="#c08a4a", lane_op=".55", label="#c08a4a", label_own="#ff5a4a", label_foe="#9fc8ff", label_font="Antonio, sans-serif", grid="#d1453b", grid_minor=".09", grid_major=".14", sensors="#d1453b",
        extra=""":root[data-faction="klingon"] .sheet { padding-top: 20px; }
""",
    ),
    "empire": dict(
        body="#000", display="Orbitron, sans-serif", text="#d8dde4", muted="#8a9099", accent="#ff3b2f",
        bar_bg="linear-gradient(#16181c, #08090b)", bar_edge="3px solid #c8ccd2",
        title="#ffffff", subtitle="#8a9099", tracking=".2em",
        btn_bg="#0c0d10", btn_fg="#e8ecf2", btn_border="1px solid #3a3f47", btn_radius="0", btn_shadow="inset 3px 0 0 #ff3b2f", btn_clip="none", btn_font="Orbitron, sans-serif",
        primary_bg="#c8ccd2", primary_fg="#000",
        sheet_bg="linear-gradient(#111317, #060708)", sheet_border="1px solid #2a2e35", sheet_radius="0",
        sheet_shadow="inset 0 6px 0 #c8ccd2, 0 8px 24px #000c", sheet_clip="none", sheet_font="inherit", sheet_fg="#d8dde4",
        h2="#ffffff", h2_font="Orbitron, sans-serif", h2_tracking=".24em", h2_shadow="none", line="#22262c", fill="#ff3b2f",
        lane="#c8ccd2", lane_op=".35", label="#8a9099", label_own="#ffffff", label_foe="#ff3b2f", label_font="Orbitron, sans-serif", grid="#c8ccd2", grid_minor=".035", grid_major=".1", sensors="#c8ccd2",
        extra=""":root[data-faction="empire"] .sheet { padding-top: 18px; }
:root[data-faction="empire"] .sheet h2 { font-weight: 500; }
:root[data-faction="empire"] button.primary { box-shadow: inset 6px 0 0 #ff3b2f; }
""",
    ),
    "separatist": dict(
        body="radial-gradient(circle at 40% 55%, #0b1d33, #03070d 80%)", display="Orbitron, sans-serif", text="#cfe8ff", muted="#5a8ab8", accent="#7cc4ff",
        bar_bg=TAN, bar_edge="3px solid #3a2f1f",
        title="#2a2216", subtitle="#3a2f1f", tracking=".08em",
        btn_bg="#0a1626", btn_fg="#7cc4ff", btn_border="2px solid #3a2f1f", btn_radius="12px", btn_shadow="inset 0 0 8px #7cc4ff33", btn_clip="none", btn_font=MONO,
        primary_bg="#7cc4ff", primary_fg="#06090f",
        sheet_bg="radial-gradient(circle at calc(100% - 40px) 70px, transparent 30px, #7cc4ff22 31px 33px, transparent 34px), #0a1626", sheet_border="10px solid #8a7656",
        sheet_radius="22px", sheet_shadow="inset 0 0 18px #000, 0 0 0 2px #3a2f1f, 0 8px 24px #000c", sheet_clip="none", sheet_font=MONO, sheet_fg="#cfe8ff",
        h2="#7cc4ff", h2_font=MONO, h2_tracking=".2em", h2_shadow="0 0 8px #7cc4ff88", line="#7cc4ff22", fill="#7cc4ff",
        lane="#7cc4ff", lane_op=".5", label="#7cc4ff", label_own="#ffd08a", label_foe="#ffffff", label_font=MONO, grid="#7cc4ff", grid_minor=".06", grid_major=".14", sensors="#7cc4ff",
        extra=""":root[data-faction="separatist"] .topbar .title { font-weight: 700; }
""",
    ),
    "mandalore": dict(
        body="linear-gradient(160deg, #18222b, #0a0f14)", display="Orbitron, sans-serif", text="#e3ecf2", muted="#7d8891", accent="#e86a2a",
        bar_bg=BESKAR, bar_edge="3px solid #e86a2a",
        title="#0c1218", subtitle="#3a2014", tracking=".14em",
        btn_bg="#10181f", btn_fg="#ffb07a", btn_border="1px solid #0c1218", btn_radius="2px", btn_shadow="inset 0 1px 0 #fff2", btn_clip="none", btn_font="Orbitron, sans-serif",
        primary_bg="linear-gradient(#e86a2a, #a8400f)", primary_fg="#fff",
        sheet_bg="#0c1620", sheet_border="8px solid #8a949c", sheet_radius="0",
        sheet_shadow="inset 0 0 14px #000, 0 0 0 1px #5d666e, 0 8px 24px #000c", sheet_clip="none", sheet_font="inherit", sheet_fg="#e3ecf2",
        h2="#ffb07a", h2_font="Orbitron, sans-serif", h2_tracking=".2em", h2_shadow="none", line="#9aa7b233", fill="#e86a2a",
        lane="#e86a2a", lane_op=".6", label="#9aa7b2", label_own="#ffb07a", label_foe="#ff6a5a", label_font="Orbitron, sans-serif", grid="#9aa7b2", grid_minor=".06", grid_major=".1", sensors="#9aa7b2",
        extra=f""":root[data-faction="mandalore"] .sheet {{ border-image: {BESKAR} 8; }}
""",
    ),
}

TEMPLATE = """
/* ---- {name} ---- */
:root[data-faction="{name}"] body {{ background: {body}; }}
:root[data-faction="{name}"] .topbar,
:root[data-faction="{name}"] .bottombar .actions {{ background: {bar_bg}; box-shadow: none; }}
:root[data-faction="{name}"] .topbar {{ border-bottom: {bar_edge}; padding-bottom: 8px; }}
:root[data-faction="{name}"] .bottombar .actions {{ border-top: {bar_edge};
  margin: 0 calc(-12px - var(--safe-right)) calc(-12px - var(--safe-bottom)) calc(-12px - var(--safe-left));
  padding: 8px calc(10px + var(--safe-right)) calc(10px + var(--safe-bottom)) calc(10px + var(--safe-left)); }}
:root[data-faction="{name}"] .topbar .title {{ color: {title}; font-family: {display}; letter-spacing: {tracking}; }}
:root[data-faction="{name}"] .topbar .title small {{ color: {subtitle}; }}
:root[data-faction="{name}"] button,
:root[data-faction="{name}"] select,
:root[data-faction="{name}"] input,
:root[data-faction="{name}"] .resources .chip {{ background: {btn_bg}; color: {btn_fg}; border: {btn_border}; border-radius: {btn_radius};
  box-shadow: {btn_shadow}; clip-path: {btn_clip}; font-family: {btn_font}; text-shadow: none; }}
:root[data-faction="{name}"] button.on {{ background: {primary_bg}; color: {primary_fg}; box-shadow: none; }}
:root[data-faction="{name}"] button.primary {{ background: {primary_bg}; color: {primary_fg}; border-color: transparent; font-weight: 800; }}
:root[data-faction="{name}"] button.attention {{ background: {btn_bg}; color: {accent}; border-color: {accent}; }}
:root[data-faction="{name}"] button:active {{ filter: brightness(1.3); }}
:root[data-faction="{name}"] .sheet,
:root[data-faction="{name}"] .menu,
:root[data-faction="{name}"] .sheet.panel {{ background: {sheet_bg}; border: {sheet_border}; border-image: none; border-radius: {sheet_radius}; outline: none;
  box-shadow: {sheet_shadow}; clip-path: {sheet_clip}; font-family: {sheet_font}; color: {sheet_fg}; text-shadow: none; backdrop-filter: none; }}
:root[data-faction="{name}"] .sheet h2 {{ color: {h2}; font-family: {h2_font}; letter-spacing: {h2_tracking}; text-shadow: {h2_shadow}; text-transform: uppercase; }}
:root[data-faction="{name}"] .sheet h2::before {{ display: none; }}
:root[data-faction="{name}"] .sheet h3 {{ color: {muted}; font-family: {h2_font}; }}
:root[data-faction="{name}"] .sheet li {{ border-color: {line}; }}
:root[data-faction="{name}"] .bar {{ background: #0006; border: 1px solid {line}; border-radius: 0; }}
:root[data-faction="{name}"] .bar-fill {{ background: {fill}; box-shadow: none; border-radius: 0; }}
:root[data-faction="{name}"] .empire-card {{ background: {sheet_bg}; color: {sheet_fg}; }}
:root[data-faction="{name}"] input {{ color: {sheet_fg}; }}
:root[data-faction="{name}"] .designer-preview {{ background: radial-gradient(circle, color-mix(in srgb, {accent} 16%, transparent) 0%, transparent 70%); }}
:root[data-faction="{name}"] .lane {{ stroke: {lane}; stroke-opacity: {lane_op}; }}
:root[data-faction="{name}"] .star-label {{ fill: {label}; font-family: {label_font}; text-transform: uppercase; letter-spacing: 0.08em; }}
:root[data-faction="{name}"] .star-label.own {{ fill: {label_own}; }}
:root[data-faction="{name}"] .star-label.foe {{ fill: {label_foe}; }}
:root[data-faction="{name}"] .grid-minor {{ fill: none; stroke: {grid}; stroke-opacity: {grid_minor}; stroke-width: 1px; vector-effect: non-scaling-stroke; }}
:root[data-faction="{name}"] .grid-major {{ fill: none; stroke: {grid}; stroke-opacity: {grid_major}; stroke-width: 1px; vector-effect: non-scaling-stroke; }}
:root[data-faction="{name}"] .territory circle {{ opacity: 0.1; }}
:root[data-faction="{name}"] .sensors {{ fill: {sensors}; opacity: 0.05; }}
:root[data-faction="{name}"] .navi-readout {{ color: {accent}; font-family: {label_font}; text-transform: uppercase; }}
{extra}"""

HEADER = """/* Generated by scripts/themes/faction_css.py: the six factions with a fully custom interface and map, applied
   with data-faction on the page when you play them (design: docs/THEMES.md section 10). Edit the script, not this file. */
"""

if __name__ == "__main__":
    css = HEADER + "".join(TEMPLATE.format(name=name, **style) for name, style in STYLES.items())
    open("src/web/factions.css", "w").write(css)
    print("factions.css", len(css), "bytes")
