import { describe, expect, it } from "vitest";
import { Game, type ContentPack, type GameSettings } from "../src/core";
import { defaultPack } from "../src/content/defaultPack";
import { factionPack, themedPack, themes } from "../src/content/themes";
import { loadSkin } from "../src/content/skin";
import trekRaw from "../content/themes/trek.json";

const classic = defaultPack();
const others = themes().filter((t) => t.id !== "classic");

/** The pack with everything a theme may change taken out: what is left are the rules. */
function rules(pack: ContentPack): unknown {
  const copy = JSON.parse(JSON.stringify(pack)) as Record<string, unknown> & ContentPack;
  const strip = (list: { name?: string; description?: string }[]) => list.forEach((x) => (delete x.name, delete x.description));
  for (const key of ["techs", "components", "buildings", "hulls", "startingDesigns", "species", "researchFields", "researchSchools", "planetTypes", "starTypes", "aiPersonalities"] as const) {
    strip(copy[key] as { name?: string; description?: string }[]);
  }
  for (const kind of ["combat", "mining", "depot"] as const) strip([copy.outposts[kind]]);
  copy.empires.forEach((e) => (delete (e as Partial<typeof e>).name, delete (e as Partial<typeof e>).color));
  copy.combat.command.officerRanks.forEach((r) => delete (r as Partial<typeof r>).name);
  delete (copy as Partial<ContentPack>).systemNames;
  delete (copy.combat.command as Partial<typeof copy.combat.command>).officerNames;
  delete (copy as Partial<ContentPack>).aiDesignNames;
  delete (copy as Partial<ContentPack>).presentation;
  delete (copy as Partial<ContentPack>).factions;
  return copy;
}

const numbers = (text: string) => (text.match(/\d+/g) ?? []).sort().join(",");

describe("themes", () => {
  it("are Classic (the default), Star Trek and Star Wars", () => {
    expect(themes().map((t) => t.id)).toEqual(["classic", "trek", "starwars"]);
    expect(themedPack("classic")).toBe(classic);
    expect(themedPack("no-such-theme")).toBe(classic);
  });

  for (const theme of others) {
    describe(theme.name, () => {
      const pack = themedPack(theme.id);

      it("change names and looks, never rules", () => {
        expect(rules(pack)).toEqual(rules(classic));
        expect(pack.presentation.style).toBe(theme.id);
      });

      it("keep the numbers in every description", () => {
        const lists = ["techs", "components", "buildings", "species", "researchSchools", "aiPersonalities"] as const;
        for (const list of lists) {
          for (const item of pack[list] as { id: string; description?: string }[]) {
            const base = (classic[list] as { id: string; description?: string }[]).find((x) => x.id === item.id)!;
            if (base.description && item.description) expect(numbers(item.description), `${list}.${item.id}`).toBe(numbers(base.description));
          }
        }
      });

      it("play the same game: a themed all-AI game matches Classic's turn for turn", () => {
        const settings = { seed: `theme-${theme.id}`, galaxySize: "small", aiCount: 3, allAI: true, turnLimit: 40 } as GameSettings;
        const a = Game.create(settings, classic);
        const b = Game.create(settings, pack);
        while (!a.state.outcome) a.endTurn();
        while (!b.state.outcome) b.endTurn();
        const shape = (g: Game) => ({
          systems: g.state.galaxy.systems.map((x) => [x.x, x.y, x.starType]),
          colonies: g.state.colonies.map((c) => [c.empireId, c.systemId, c.population]),
          fleets: g.state.fleets.map((f) => [f.empireId, f.systemId, f.ships.length]),
          techs: g.state.empires.map((e) => e.techs.length),
          credits: g.state.empires.map((e) => e.credits),
        });
        expect(shape(b)).toEqual(shape(a));
      }, 30_000);
    });
  }

  it("refuse names for things the game doesn't have", () => {
    const bad = { ...trekRaw, names: { techs: { warp_drive_xyz: { name: "Nope" } } } };
    expect(() => loadSkin(classic, bad)).toThrow(/no such techs id/);
  });
});

describe("theme words", () => {
  it("swaps credits for the theme's currency and leaves other themes alone", async () => {
    const { say, useThemeWords } = await import("../src/web/words");
    useThemeWords("trek");
    expect(say("You get 5 credits back. Credits: 3. 1 credit each.")).toBe("You get 5 latinum back. Latinum: 3. 1 latinum each.");
    useThemeWords("starwars");
    expect(say("5 credits")).toBe("5 credits");
    useThemeWords("classic");
    expect(say("Credits")).toBe("Credits");
  });
});

describe("factions", () => {
  it("start each empire at its faction's homeworld, with its own design and officer names", () => {
    for (const id of ["classic", "trek", "starwars"]) {
      const pack = themedPack(id);
      const state = Game.create({ seed: "factions", galaxySize: "small", aiCount: 3, playerEmpire: 4 } as GameSettings, pack).state;
      for (const empire of state.empires) {
        const f = pack.factions[empire.species]!;
        expect(f.homeworld, `${id} ${empire.species}`).toBeDefined();
        expect(state.galaxy.systems[empire.homeSystemId]!.name).toBe(f.homeworld!.system);
        expect(state.colonies.find((c) => c.empireId === empire.id && c.capital)!.name).toBe(f.homeworld!.colony);
        if (f.startingDesigns.frigate) expect(empire.designs.find((d) => d.id === "frigate")!.name).toBe(f.startingDesigns.frigate);
        const officer = state.fleets.find((x) => x.empireId === empire.id && x.command)?.command?.officer;
        if (officer && f.officerNames) expect(f.officerNames).toContain(officer.name);
      }
      const names = state.galaxy.systems.map((s) => s.name);
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it("names the stars around each capital from its faction's region, and changes nothing else", () => {
    for (const id of ["trek", "starwars"]) {
      const pack = themedPack(id);
      for (const size of ["small", "medium"]) {
        const settings = { seed: `neighbours-${size}`, galaxySize: size, aiCount: 5, playerEmpire: 1 } as GameSettings;
        const state = Game.create(settings, pack).state;
        const names = state.galaxy.systems.map((s) => s.name);
        expect(new Set(names).size).toBe(names.length);
        for (const empire of state.empires) {
          const home = state.galaxy.systems[empire.homeSystemId]!;
          const nearest = state.galaxy.systems
            .filter((s) => s.id !== home.id && !state.empires.some((e) => e.homeSystemId === s.id))
            .sort((a, b) => (a.x - home.x) ** 2 + (a.y - home.y) ** 2 - ((b.x - home.x) ** 2 + (b.y - home.y) ** 2))[0]!;
          // The nearest star belongs to this capital unless it is nearer another; then it is someone's neighbour.
          const all = state.empires.flatMap((e) => pack.factions[e.species]!.neighbours);
          expect(all, `${id} ${size} ${empire.species}`).toContain(nearest.name);
        }
        // Same layout and rules as a game without neighbour names: only names differ.
        const plain = { ...pack, factions: Object.fromEntries(Object.entries(pack.factions).map(([k, f]) => [k, { ...f, neighbours: [] }])) };
        const other = Game.create(settings, plain).state;
        const strip = (s: typeof state) => JSON.stringify({ ...s, galaxy: { ...s.galaxy, systems: s.galaxy.systems.map((x) => ({ ...x, name: "" })) } });
        expect(strip(state)).toBe(strip(other));
      }
    }
  });

  it("every Star Trek and Star Wars faction names its whole fleet, every AI design line and its capital, and has a voice", () => {
    for (const id of ["trek", "starwars"]) {
      const pack = themedPack(id);
      for (const s of pack.species) {
        const f = pack.factions[s.id]!;
        for (const d of pack.startingDesigns) expect(f.startingDesigns[d.id], `${id} ${s.id} ${d.id}`).toBeDefined();
        for (const line of Object.keys(pack.aiDesignNames)) expect(f.aiDesignNames[line], `${id} ${s.id} ${line}`).toBeDefined();
        expect(f.names.buildings?.capitol, `${id} ${s.id} capitol`).toBeDefined();
        expect(Object.keys(f.voice).length, `${id} ${s.id} voice`).toBe(8);
        expect(f.neighbours.length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("every Star Trek and Star Wars faction has its own screens: a custom style or a palette, and a header", () => {
    const custom: Record<string, string[]> = { trek: ["borg", "klingon", "romulan"], starwars: ["empire", "mandalore", "separatist"] };
    for (const id of ["trek", "starwars"]) {
      const pack = themedPack(id);
      const styles: string[] = [];
      for (const s of pack.species) {
        const ui = pack.factions[s.id]!.ui;
        expect(ui.header, `${id} ${s.id}`).toBeTruthy();
        expect(Object.keys(ui.palette).length, `${id} ${s.id}`).toBeGreaterThan(0);
        if (ui.style) styles.push(ui.style);
      }
      expect(styles.sort()).toEqual(custom[id]);
    }
    expect(Object.values(themedPack("classic").factions).every((f) => !f.ui.style && !f.ui.header)).toBe(true);
  });

  it("a faction's names never mention another faction's ship classes or branded items", () => {
    // Branded words and the factions that own them.
    const owners: Record<string, Record<string, string[]>> = {
      trek: { Starfleet: ["terran"], Daystrom: ["terran"], Peregrine: ["terran"], Phaser: ["terran", "aviari", "psyrrh"] },
      starwars: { TIE: ["terran"], Imperial: ["terran"], Stormtrooper: ["terran"], "Base Delta": ["terran"], Kuat: ["terran", "saurak"], Kaminoan: ["saurak"], Beskar: ["felari"], Bothan: ["lithari"], "Banking Clan": ["mekkan"], "X-wing": ["lithari"] },
    };
    for (const id of ["trek", "starwars"]) {
      const base = themedPack(id);
      for (const s of base.species) {
        const pack = factionPack(base, s.id);
        const own = pack.factions[s.id]!.hulls;
        const foreign = new Set<string>();
        for (const other of base.species) for (const [hull, name] of Object.entries(base.factions[other.id]!.hulls)) if (name !== own[hull]) foreign.add(name);
        for (const hull of base.hulls) if (hull.name !== own[hull.id]) foreign.add(hull.name);
        for (const name of [...foreign]) if (Object.values(own).some((mine) => mine.includes(name))) foreign.delete(name);
        const texts = [...pack.techs, ...pack.components, ...pack.buildings, ...pack.researchSchools, ...(["combat", "mining", "depot"] as const).map((k) => pack.outposts[k])].flatMap((x) => [x.name, (x as { description?: string }).description ?? ""]);
        for (const text of texts) {
          for (const name of foreign) expect(text.includes(name), `${id} ${s.id}: "${text}" mentions ${name}`).toBe(false);
          for (const [word, allowed] of Object.entries(owners[id]!)) {
            if (!allowed.includes(s.id)) expect(text.includes(word), `${id} ${s.id}: "${text}" mentions ${word}`).toBe(false);
          }
        }
      }
    }
  });

  it("faction names change no rules", () => {
    const base = themedPack("trek");
    const strip = (p: ContentPack) => JSON.stringify([p.techs, p.components, p.buildings].map((list) => list.map((x) => ({ ...x, name: "", description: "" }))));
    for (const s of base.species) expect(strip(factionPack(base, s.id))).toBe(strip(base));
  });

  it("Star Trek and Star Wars factions draw every class as vector art", () => {
    for (const id of ["trek", "starwars"]) {
      const pack = themedPack(id);
      for (const s of pack.species) {
        const art = pack.factions[s.id]!.art;
        for (const hull of pack.hulls) expect((art[hull.id]?.center.length ?? 0) + (art[hull.id]?.half.length ?? 0), `${id} ${s.id} ${hull.id}`).toBeGreaterThan(0);
      }
    }
    expect(Object.keys(themedPack("classic").factions.terran!.art)).toEqual([]);
  });

  it("every species has a faction in every theme, with valid sprites", () => {
    for (const id of ["classic", "trek", "starwars"]) {
      const pack = themedPack(id);
      for (const s of pack.species) {
        const f = pack.factions[s.id]!;
        expect(f, `${id} ${s.id}`).toBeDefined();
        expect(Object.keys(f.hulls).sort()).toEqual(pack.hulls.map((h) => h.id).sort());
        expect(f.leaderTitle).toBeTruthy();
        expect(f.greetings.start && f.greetings.victory && f.greetings.defeat).toBeTruthy();
      }
    }
  });

});

describe("faction words in fixed text", () => {
  it("names your own ship classes and parts", async () => {
    const { say, useFactionWords } = await import("../src/web/words");
    useFactionWords(classic);
    expect(say("{transports} carry troops. Two {frigates}, {parts:bomb_bay}.")).toBe("Freighters carry troops. Two destroyers, Orbital Bomb Bays.");
    const trek = themedPack("trek");
    useFactionWords(factionPack(trek, "mekkan"), "mekkan");
    expect(say("Two {frigates} and a {cruiser}.")).toBe("Two Borg Spheres and a Borg Diamond.");
  });
});
