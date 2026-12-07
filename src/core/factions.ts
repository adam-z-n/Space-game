/**
 * Faction flavour: each species' own homeworld, ship class names, design and officer names and ranks in the active
 * theme (content `factions`). Names only: nothing here changes a rule.
 */
import type { ContentPack, FactionData } from "../content/schema";

const NONE: FactionData = { hulls: {}, sprites: {}, art: {}, startingDesigns: {}, aiDesignNames: {}, greetings: {}, ui: { palette: {} }, names: {}, voice: {}, neighbours: [] };

export function faction(pack: ContentPack, species: string): FactionData {
  return pack.factions[species] ?? NONE;
}

/** The hull's class name as this species builds it. */
export function hullName(pack: ContentPack, species: string, hullId: string): string {
  return faction(pack, species).hulls[hullId] ?? pack.hulls.find((h) => h.id === hullId)?.name ?? hullId;
}

/** A starting design's name for this species. */
export function startingDesignName(pack: ContentPack, species: string, designId: string): string {
  return faction(pack, species).startingDesigns[designId] ?? pack.startingDesigns.find((d) => d.id === designId)?.name ?? designId;
}

/** The AI's name template for a design line ("#" is the mark number or warship name). */
export function aiDesignTemplate(pack: ContentPack, species: string, line: keyof ContentPack["aiDesignNames"]): string {
  return faction(pack, species).aiDesignNames[line] ?? pack.aiDesignNames[line];
}

export function officerNames(pack: ContentPack, species: string): string[] {
  return faction(pack, species).officerNames ?? pack.combat.command.officerNames;
}

/** Officer rank names, lowest first. */
export function officerRankNames(pack: ContentPack, species: string): string[] {
  return faction(pack, species).officerRanks ?? pack.combat.command.officerRanks.map((r) => r.name);
}
