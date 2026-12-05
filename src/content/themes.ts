import trekRaw from "../../content/themes/trek.json";
import starwarsRaw from "../../content/themes/starwars.json";
import { defaultPack } from "./defaultPack";
import type { ContentPack } from "./schema";
import { applySkin, loadSkin, type Skin } from "./skin";

/** The themes the game ships with. Classic is the content pack as it is; the others are skins over it. */
export interface ThemeInfo {
  id: string;
  name: string;
  description: string;
}

export const DEFAULT_THEME = "classic";

const RAW: Record<string, unknown> = { trek: trekRaw, starwars: starwarsRaw };

const skins = new Map<string, Skin>();
const packs = new Map<string, ContentPack>();

function skin(id: string): Skin | undefined {
  const raw = RAW[id];
  if (!raw) return undefined;
  let loaded = skins.get(id);
  if (!loaded) skins.set(id, (loaded = loadSkin(defaultPack(), raw)));
  return loaded;
}

export function themes(): ThemeInfo[] {
  return [
    { id: DEFAULT_THEME, name: "Classic", description: "Retro space opera: nine invented species, pixel ships and real star names." },
    ...Object.keys(RAW).map((id) => {
      const s = skin(id)!;
      return { id, name: s.name, description: s.description };
    }),
  ];
}

/** The content pack under a theme (Classic, or an unknown id, gives the pack as it is). Cached. */
export function themedPack(id: string): ContentPack {
  const s = id === DEFAULT_THEME ? undefined : skin(id);
  if (!s) return defaultPack();
  let pack = packs.get(id);
  if (!pack) packs.set(id, (pack = applySkin(defaultPack(), s)));
  return pack;
}

/** A theme's words for the screens ("credits" and the like), falling back to the word given. */
export function term(id: string, key: string, fallback: string): string {
  return (id === DEFAULT_THEME ? undefined : skin(id)?.terms[key]) ?? fallback;
}
