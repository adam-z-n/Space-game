import { faction } from "./factions";
import { commandCapacity, fleetPoints, freeOfficers, newCommand, suggestedFlagship, takeOfficer } from "./command";
import type { ContentPack } from "../content/schema";
import { generateGalaxy, installHomeworld, pickHomeSystems } from "./galaxy";
import { Rng } from "./rng";
import { updateSightings } from "./vision";
import { newColony } from "./economy";
import { colonyDefense } from "./defense";
import { newFleet, startingDesigns } from "./ships";
import { STATE_VERSION, type Empire, type GameSettings, type GameState, type StarSystem } from "./state";

export const MIN_AI = 2;
export const MAX_AI = 5;

export function validateSettings(settings: GameSettings, pack: ContentPack): string | null {
  if (!settings.seed) return "seed is required";
  if (!pack.galaxySizes.some((g) => g.id === settings.galaxySize)) return `unknown galaxy size "${settings.galaxySize}"`;
  if (settings.galaxyType !== undefined && !pack.galaxyTypes.some((g) => g.id === settings.galaxyType)) return `unknown galaxy type "${settings.galaxyType}"`;
  if (!Number.isInteger(settings.aiCount) || settings.aiCount < MIN_AI || settings.aiCount > MAX_AI) {
    return `AI count must be ${MIN_AI}-${MAX_AI}`;
  }
  if (settings.aiCount + 1 > pack.empires.length) return "content pack has too few empires";
  if (settings.playerEmpire !== undefined && !(Number.isInteger(settings.playerEmpire) && settings.playerEmpire >= 0 && settings.playerEmpire < pack.empires.length)) {
    return "unknown player empire";
  }
  if (settings.difficulty !== undefined && !pack.difficulties.some((d) => d.id === settings.difficulty)) return `unknown difficulty "${settings.difficulty}"`;
  if (settings.victory !== undefined && !pack.victory.modes.some((m) => m.id === settings.victory)) return `unknown victory condition "${settings.victory}"`;
  if (settings.turnLimit !== undefined && (!Number.isInteger(settings.turnLimit) || settings.turnLimit < 10)) return "turn limit must be at least 10";
  return null;
}

/** Build the starting state. Same settings + same pack = identical state, on any device. */
export function createInitialState(settings: GameSettings, pack: ContentPack): GameState {
  const error = validateSettings(settings, pack);
  if (error) throw new Error(error);

  const rng = Rng.fromSeed(settings.seed);
  const generated = generateGalaxy(rng.fork("galaxy"), pack, settings.galaxySize, 1, settings.galaxyType ?? pack.galaxyTypes[0]!.id);
  const galaxy = generated.galaxy;
  let nextId = generated.nextId;

  const empireCount = settings.aiCount + 1;
  const homes = pickHomeSystems(rng.fork("homes"), galaxy, empireCount);
  // The player takes the chosen empire (the pack's first by default); AIs draw from the rest.
  const playerIndex = settings.playerEmpire ?? 0;
  const playerTemplate = pack.empires[playerIndex]!;
  const others = pack.empires.filter((_, i) => i !== playerIndex);
  const templates = [playerTemplate, ...rng.fork("empires").shuffle(others)];

  // AI temperaments are dealt from a shuffled deck so a game rarely repeats one.
  const personalities = rng.fork("personalities").shuffle(pack.aiPersonalities.map((p) => p.id));
  const difficulty = settings.difficulty ?? "normal";
  const empires: Empire[] = [];
  const homeworldIds: number[] = [];
  for (let i = 0; i < empireCount; i++) {
    const home = homes[i]!;
    homeworldIds.push(nextId);
    installHomeworld(galaxy.systems[home]!, pack, nextId++);
    empires.push({
      id: i,
      name: templates[i]!.name,
      color: templates[i]!.color,
      species: templates[i]!.species,
      isAI: i !== 0 || settings.allAI === true,
      personality: i !== 0 || settings.allAI === true ? personalities[i % personalities.length]! : null,
      // Empire 0 never gets difficulty modifiers, even when the AI plays it: in batch runs it is the
      // stand-in for a human, so its win rate measures how hard each difficulty is.
      difficulty: i !== 0 ? difficulty : null,
      homeSystemId: home,
      explored: [home],
      charted: [home],
      capitalSensorRange: pack.economy.capitalSensorRange,
      colonySensorRange: pack.economy.colonySensorRange,
      sightings: [],
      colonySightings: [],
      outpostSightings: [],
      credits: pack.economy.startingCredits,
      food: pack.economy.startingFood,
      foodReserve: pack.economy.foodStockCap,
      taxLevel: "normal",
      techs: [],
      schools: [],
      research: { current: null, progress: 0 },
      shipsBuilt: {},
      designs: startingDesigns(pack, templates[i]!.species),
      navalCommands: [],
      eliminated: false,
    });
  }

  const state: GameState = {
    version: STATE_VERSION,
    contentPack: { id: pack.id, version: pack.version },
    settings: { ...settings },
    turn: 1,
    rngState: rng.fork("turns").state,
    galaxy,
    empires,
    fleets: [],
    colonies: [],
    nextId,
    lastTurnEvents: [],
    lastBattles: [],
    outcome: null,
    coalition: false,
    minefields: [],
    outposts: [],
  };

  for (const empire of empires) nameHomeworld(state, pack, empire);
  nameNeighbours(state, pack, empires);
  for (const empire of empires) {
    const capital = newColony(state, empire, empire.homeSystemId, homeworldIds[empire.id]!, pack.economy.capitalPopulation, true);
    const home = faction(pack, empire.species).homeworld;
    if (home) capital.name = home.colony;
    capital.buildings = [...pack.start.capitalBuildings];
    const defense = colonyDefense(pack, empire, capital);
    capital.defenseHp = defense.maxHp;
    capital.troops = defense.maxTroops;
    state.colonies.push(capital);
    const base = newCommand(state, empire, empire.homeSystemId, 0);
    for (const start of pack.start.fleets) {
      const fleet = newFleet(state, pack, empire, start.ships, empire.homeSystemId);
      state.fleets.push(fleet);
      // The starting warships begin as a fleet in the first command, ready to fight.
      const flagship = suggestedFlagship(pack, state, fleet);
      if (flagship && freeOfficers(state, pack, empire, base) > 0 && fleetPoints(pack, state, fleet) <= commandCapacity(state, pack, empire, base)) {
        fleet.command = { commandId: base.id, officer: takeOfficer(state, pack, base), flagshipId: flagship.id, cohesion: 100 };
      }
    }
  }
  updateSightings(state, pack, null, state.turn);
  return state;
}

/**
 * The capital's star system takes the faction's home system name. If that name was dealt to another star, the two
 * swap, so names stay unique. Names only: the layout, the rng and the rules are untouched.
 */
function nameHomeworld(state: GameState, pack: ContentPack, empire: Empire): void {
  const home = faction(pack, empire.species).homeworld;
  if (!home) return;
  const capital = state.galaxy.systems[empire.homeSystemId]!;
  const other = state.galaxy.systems.find((s) => s.name === home.system && s.id !== capital.id);
  if (other) other.name = capital.name;
  capital.name = home.system;
}

/**
 * The stars around each capital take names from its faction's region (`neighbours`), nearest first: each star goes
 * to the capital nearest it (ties to the lower empire id). A name dealt to another star swaps with it; names held by
 * a capital or an already named neighbour are skipped. Names only: the layout, the rng and the rules are untouched.
 */
function nameNeighbours(state: GameState, pack: ContentPack, empires: Empire[]): void {
  const systems = state.galaxy.systems;
  const capitals = empires.map((e) => systems[e.homeSystemId]!);
  const capitalIds = new Set(capitals.map((s) => s.id));
  const dist = (a: StarSystem, b: StarSystem) => (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
  const near = new Map<number, StarSystem[]>(empires.map((e) => [e.id, []]));
  for (const system of systems) {
    if (capitalIds.has(system.id)) continue;
    let best = 0;
    for (let i = 1; i < capitals.length; i++) if (dist(system, capitals[i]!) < dist(system, capitals[best]!)) best = i;
    near.get(empires[best]!.id)!.push(system);
  }
  const fixed = new Set(capitals.map((s) => s.name));
  for (const [index, empire] of empires.entries()) {
    const names = faction(pack, empire.species).neighbours.filter((n) => !fixed.has(n));
    const around = near.get(empire.id)!.sort((a, b) => dist(a, capitals[index]!) - dist(b, capitals[index]!) || a.id - b.id);
    for (const [i, system] of around.slice(0, names.length).entries()) {
      const name = names[i]!;
      const other = systems.find((s) => s.name === name && s.id !== system.id);
      if (other) other.name = system.name;
      system.name = name;
      fixed.add(name);
    }
  }
}
