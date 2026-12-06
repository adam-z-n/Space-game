import type { ContentPack, ShipArtData } from "../core";

type Sprite = ContentPack["presentation"]["hullSprites"][string];

/** The palette entry that means "this empire's color". */
const EMPIRE = "empire";

/**
 * SVG markup for a pixel-art sprite with its top-left corner at (x, y), each pixel `pixel`
 * units square. Horizontal runs of one color become a single rect to keep the DOM small.
 */
export function spriteMarkup(sprite: Sprite, color: string, x: number, y: number, pixel: number, extra = ""): string {
  const parts: string[] = [];
  sprite.rows.forEach((row, r) => {
    let c = 0;
    while (c < row.length) {
      const ch = row[c]!;
      let end = c + 1;
      while (end < row.length && row[end] === ch) end++;
      if (ch !== ".") {
        const fill = sprite.palette[ch] === EMPIRE ? color : sprite.palette[ch];
        parts.push(`<rect x="${x + c * pixel}" y="${y + r * pixel}" width="${(end - c) * pixel}" height="${pixel}" fill="${fill}"/>`);
      }
      c = end;
    }
  });
  return `<g shape-rendering="crispEdges"${extra}>${parts.join("")}</g>`;
}

export function spriteSize(sprite: Sprite): { width: number; height: number } {
  return { width: sprite.rows[0]!.length, height: sprite.rows.length };
}

/** A hull's sprite as the species builds it: the faction's own, else the theme's. */
export function hullSprite(pack: ContentPack, hullId: string, species?: string): Sprite {
  return (species ? pack.factions[species]?.sprites[hullId] : undefined) ?? pack.presentation.hullSprites[hullId] ?? Object.values(pack.presentation.hullSprites)[0]!;
}

/** A faction's vector ship for a hull, where its theme has one. */
export function shipArt(pack: ContentPack, hullId: string, species?: string): ShipArtData | undefined {
  return species ? pack.factions[species]?.art[hullId] : undefined;
}

/**
 * Width of a vector ship on screen, in units where a pixel sprite pixel is 1: classes grow from escort to
 * dreadnought like the pixel ships do.
 */
export function artWidth(hullId: string): number {
  return ART_WIDTH[hullId] ?? 16;
}

const ART_WIDTH: Record<string, number> = { corvette: 11, frigate: 14, transport: 13, cruiser: 18, battleship: 22, dreadnought: 26 };

/** The art's 240 by 120 box, with a little room for outlines. */
export const ART_BOX = { x: -4, y: -4, w: 248, h: 128 };

/**
 * SVG markup for a vector ship: the centre shapes, the half and its mirror image. Paint comes from CSS
 * classes (`sa-hull` and so on) and the `--fc` faction colour, so the same art draws in any colour.
 */
export function artMarkup(art: ShipArtData, color: string, transform = "", extra = ""): string {
  const shapes = (list: ShipArtData["center"]) =>
    list.map((e) => `<${e.t} class="sa-${e.c}"${Object.entries(e.a).map(([k, v]) => ` ${k}="${v}"`).join("")}/>`).join("");
  const half = shapes(art.half);
  return `<g class="ship-art" style="--fc:${color}"${transform ? ` transform="${transform}"` : ""}${extra}>${shapes(art.center)}<g>${half}</g><g transform="translate(0,120) scale(1,-1)">${half}</g></g>`;
}

/** A standalone <svg> icon for HTML panels, drawn as the given species builds the hull. */
export function spriteIcon(pack: ContentPack, hullId: string, color: string, pixel = 2, dim = false, species?: string): SVGSVGElement {
  const art = shipArt(pack, hullId, species);
  if (art) {
    const width = artWidth(hullId) * pixel * 1.6;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", String(Math.round(width)));
    svg.setAttribute("height", String(Math.round((width * ART_BOX.h) / ART_BOX.w)));
    svg.setAttribute("viewBox", `${ART_BOX.x} ${ART_BOX.y} ${ART_BOX.w} ${ART_BOX.h}`);
    svg.setAttribute("class", `sprite art${dim ? " dim" : ""}`);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = artMarkup(art, color);
    return svg;
  }
  const sprite = hullSprite(pack, hullId, species);
  const { width, height } = spriteSize(sprite);
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", String(width * pixel));
  svg.setAttribute("height", String(height * pixel));
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("class", `sprite${dim ? " dim" : ""}`);
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = spriteMarkup(sprite, color, 0, 0, 1);
  return svg;
}
