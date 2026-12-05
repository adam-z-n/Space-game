/**
 * Themes ("skins"): renames and restyles the game without touching its rules. A skin holds names, descriptions,
 * star and officer names, empire names and colours, sprites, colours, a font and a page style, keyed by the content
 * pack's ids. Applying one gives a pack with the same rules (same ids, numbers and tree) and new words and looks, so
 * balance, saves and replays are the same under every theme.
 */
import { z } from "zod";
import { Faction, Presentation, color, factionIssues, type ContentPack } from "./schema";

const Named = z.object({ name: z.string().min(1), description: z.string().min(1).optional() });
const names = z.record(z.string(), Named);

export const SkinSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  presentation: Presentation,
  names: z
    .object({
      techs: names,
      components: names,
      buildings: names,
      hulls: names,
      startingDesigns: names,
      species: names,
      researchFields: names,
      researchSchools: names,
      planetTypes: names,
      starTypes: names,
      aiPersonalities: names,
      outposts: names,
    })
    .partial()
    .prefault({}),
  /** One per empire in the pack, in the same order: name and colour (species and traits stay). */
  empires: z.array(z.object({ name: z.string().min(1), color })).optional(),
  systemNames: z.array(z.string().min(1)).optional(),
  officerNames: z.array(z.string().min(1)).optional(),
  /** One name per officer rank, in order. */
  officerRanks: z.array(z.string().min(1)).optional(),
  aiDesignNames: z.record(z.string(), z.string()).optional(),
  /** Each species' own homeworld, ships, officers, title and greetings; replaces the pack's factions. */
  factions: z.record(z.string(), Faction).optional(),
  /** Words the screens use, such as "credits". */
  terms: z.record(z.string(), z.string()).prefault({}),
});
export type Skin = z.infer<typeof SkinSchema>;

export class SkinError extends Error {}

/** Validate a skin against a pack: every key must name something the pack has, every list must be long enough. */
export function loadSkin(pack: ContentPack, raw: unknown): Skin {
  const skin = SkinSchema.parse(raw);
  const problems: string[] = [];
  const has = (list: { id: string }[], key: string) => list.some((x) => x.id === key);
  const lists: Record<keyof Skin["names"], (key: string) => boolean> = {
    techs: (k) => has(pack.techs, k),
    components: (k) => has(pack.components, k),
    buildings: (k) => has(pack.buildings, k),
    hulls: (k) => has(pack.hulls, k),
    startingDesigns: (k) => has(pack.startingDesigns, k),
    species: (k) => has(pack.species, k),
    researchFields: (k) => has(pack.researchFields, k),
    researchSchools: (k) => has(pack.researchSchools, k),
    planetTypes: (k) => has(pack.planetTypes, k),
    starTypes: (k) => has(pack.starTypes, k),
    aiPersonalities: (k) => has(pack.aiPersonalities, k),
    outposts: (k) => ["combat", "mining", "depot"].includes(k),
  };
  for (const [list, entries] of Object.entries(skin.names) as [keyof Skin["names"], Record<string, unknown>][]) {
    for (const key of Object.keys(entries ?? {})) if (!lists[list](key)) problems.push(`names.${list}.${key}: no such ${list} id`);
  }
  if (skin.empires && skin.empires.length !== pack.empires.length) problems.push(`empires: needs ${pack.empires.length}, has ${skin.empires.length}`);
  const most = Math.max(...pack.galaxySizes.map((g) => g.systems));
  if (skin.systemNames && skin.systemNames.length < most) problems.push(`systemNames: needs at least ${most}, has ${skin.systemNames.length}`);
  if (skin.systemNames && new Set(skin.systemNames).size !== skin.systemNames.length) problems.push("systemNames: names repeat");
  if (skin.officerRanks && skin.officerRanks.length !== pack.combat.command.officerRanks.length) problems.push(`officerRanks: needs ${pack.combat.command.officerRanks.length}`);
  for (const key of Object.keys(skin.aiDesignNames ?? {})) if (!(key in pack.aiDesignNames)) problems.push(`aiDesignNames.${key}: no such design line`);
  for (const hull of Object.keys(skin.presentation.hullSprites)) if (!has(pack.hulls, hull)) problems.push(`presentation.hullSprites.${hull}: no such hull`);
  if (skin.factions) for (const text of factionIssues({ ...pack, factions: skin.factions })) problems.push(`factions: ${text}`);
  if (problems.length > 0) throw new SkinError(`skin ${skin.id}: ${problems.join("; ")}`);
  return skin;
}

/** The pack with a skin's names and looks: a copy, with the same rules. */
export function applySkin(pack: ContentPack, skin: Skin): ContentPack {
  const out = JSON.parse(JSON.stringify(pack)) as ContentPack;
  const rename = <T extends { id: string; name: string; description?: string }>(list: T[], entries?: Record<string, { name: string; description?: string }>) => {
    for (const item of list) {
      const entry = entries?.[item.id];
      if (!entry) continue;
      item.name = entry.name;
      if (entry.description !== undefined && "description" in item) item.description = entry.description;
    }
  };
  const n = skin.names;
  rename(out.techs, n.techs);
  rename(out.components, n.components);
  rename(out.buildings, n.buildings);
  rename(out.hulls, n.hulls);
  rename(out.startingDesigns, n.startingDesigns);
  rename(out.species, n.species);
  rename(out.researchFields, n.researchFields);
  rename(out.researchSchools, n.researchSchools);
  rename(out.planetTypes, n.planetTypes);
  rename(out.starTypes, n.starTypes);
  rename(out.aiPersonalities, n.aiPersonalities);
  for (const kind of ["combat", "mining", "depot"] as const) {
    const entry = n.outposts?.[kind];
    if (!entry) continue;
    out.outposts[kind].name = entry.name;
    if (entry.description) out.outposts[kind].description = entry.description;
  }
  if (skin.empires) out.empires = out.empires.map((e, i) => ({ ...e, ...skin.empires![i]! }));
  if (skin.systemNames) out.systemNames = [...skin.systemNames];
  if (skin.officerNames) out.combat.command.officerNames = [...skin.officerNames];
  if (skin.officerRanks) out.combat.command.officerRanks = out.combat.command.officerRanks.map((r, i) => ({ ...r, name: skin.officerRanks![i]! }));
  if (skin.aiDesignNames) out.aiDesignNames = { ...out.aiDesignNames, ...skin.aiDesignNames };
  // A theme's factions replace the classic ones entirely: classic homeworlds make no sense in another setting.
  out.factions = JSON.parse(JSON.stringify(skin.factions ?? {})) as ContentPack["factions"];
  out.presentation = { ...skin.presentation, hullSprites: { ...pack.presentation.hullSprites, ...skin.presentation.hullSprites } };
  return out;
}
