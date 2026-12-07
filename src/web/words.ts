import { hullName, type ContentPack } from "../core";
import { term } from "../content/themes";

let themeId = "classic";
let names: { pack: ContentPack; species: string | undefined } | null = null;

/** Sets the theme whose key words (credits) appear in the screens' fixed text. */
export function useThemeWords(id: string): void {
  themeId = id;
}

/** Sets whose ship classes and parts fixed text names: the theme's, or the faction you play. */
export function useFactionWords(pack: ContentPack, species?: string): void {
  names = { pack, species };
}

function plural(word: string): string {
  return /[^aeiou]y$/.test(word) ? `${word.slice(0, -1)}ies` : word.endsWith("s") ? word : `${word}s`;
}

/**
 * A fixed UI or help string in the active theme's and faction's words: "credits" becomes "latinum" under Star Trek,
 * `{frigate}` / `{frigates}` become your faction's frigate class ("destroyers" in Classic, "Borg Spheres"), and
 * `{part:bomb_bay}` the part's name.
 */
export function say(text: string): string {
  let out = text;
  if (names) {
    const { pack, species } = names;
    const classic = pack.presentation.style === "classic";
    // A word at the start of a sentence keeps its capital, even when Classic's class names are lower case.
    const capitalize = (word: string, offset: number, whole: string) =>
      offset === 0 || /[.!?]\s*$/.test(whole.slice(0, offset)) ? word.charAt(0).toUpperCase() + word.slice(1) : word;
    out = out.replace(/\{part(s?):([a-z_]+)\}/g, (token, many: string, id: string) => {
      const name = pack.components.find((c) => c.id === id)?.name;
      return name ? (many ? plural(name) : name) : token;
    });
    out = out.replace(/\{([a-z]+?)(s?)\}/g, (token, id: string, many: string, offset: number, whole: string) => {
      if (!pack.hulls.some((h) => h.id === id)) return token;
      const name = species ? hullName(pack, species, id) : pack.hulls.find((h) => h.id === id)!.name;
      const word = classic ? name.toLowerCase() : name;
      return capitalize(many ? plural(word) : word, offset, whole);
    });
  }
  return out.replace(/\b([Cc])redit(s?)\b/g, (word, initial: string) => term(themeId, initial === "C" ? "Credits" : "credits", word));
}
