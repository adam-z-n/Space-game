import { term } from "../content/themes";

let themeId = "classic";

/** Sets the theme whose key words (credits) appear in the screens' fixed text. */
export function useThemeWords(id: string): void {
  themeId = id;
}

/** A fixed UI or help string in the active theme's words: "credits" becomes "latinum" under Star Trek. */
export function say(text: string): string {
  return text.replace(/\b([Cc])redit(s?)\b/g, (word, initial: string) => term(themeId, initial === "C" ? "Credits" : "credits", word));
}
