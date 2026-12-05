import factions from "../../content/default/factions.json";
import raw from "../../content/default/pack.json";
import { loadContentPack, type ContentPack } from "./schema";

/** The built-in content pack (rules plus the classic factions' names and art), validated on first use. */
let cached: ContentPack | undefined;
export function defaultPack(): ContentPack {
  return (cached ??= loadContentPack({ ...raw, factions }));
}
