import { z } from "zod";

/**
 * Content pack schema. A theme is a content pack over the fixed rules engine:
 * everything here is data, validated when the pack loads.
 */

const id = z.string().regex(/^[a-z][a-zA-Z0-9_-]*$/, "ids are lowercase-first identifiers");
const weight = z.number().int().nonnegative();
export const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, "colors are #rrggbb");

export const BODY_KINDS = ["planet", "asteroids", "gasGiant", "anomaly"] as const;
export type BodyKind = (typeof BODY_KINDS)[number];

const GalaxySize = z.object({
  id,
  name: z.string().min(1),
  systems: z.number().int().min(8).max(200),
  /** Half-width and half-height of the elliptical galaxy, in distance units. */
  radiusX: z.number().int().positive(),
  radiusY: z.number().int().positive(),
  /** Minimum distance between two stars. */
  minStarDistance: z.number().int().positive(),
});

export const GALAXY_LAYOUTS = ["scatter", "clusters", "spiral", "ring"] as const;
export type GalaxyLayout = (typeof GALAXY_LAYOUTS)[number];

/** Map styles offered at setup; the first is the default. */
const GalaxyType = z.object({
  id,
  name: z.string().min(1),
  description: z.string().min(1),
  layout: z.enum(GALAXY_LAYOUTS),
  /** Share of systems with no planets at all: only gas giants, asteroids, anomalies or nothing. */
  emptyPercent: z.number().int().min(0).max(100),
  /** Scales the galaxy size's radii (layouts that leave space empty need more room). */
  spreadPercent: z.number().int().min(50).max(300).default(100),
});

const StarType = z.object({
  id,
  name: z.string().min(1),
  color,
  weight,
  minBodies: z.number().int().min(0).max(5),
  maxBodies: z.number().int().min(0).max(5),
});

const PlanetType = z.object({
  id,
  name: z.string().min(1),
  /** Base habitability 0-100 for a typical species; species traits will modify this later. */
  habitability: z.number().int().min(0).max(100),
  /** Food produced per farmer. 0 means colonies here can't feed themselves. */
  foodYield: z.number().int().nonnegative(),
  /** Bonus to defending troops, in percent: rough terrain is hard to take. */
  groundDefensePercent: z.number().int().nonnegative().default(0),
  weight,
});

const PlanetSize = z.object({
  id,
  name: z.string().min(1),
  /** Relative population capacity. */
  capacity: z.number().int().positive(),
  weight,
});

const Richness = z.object({
  id,
  name: z.string().min(1),
  /** Yield multiplier in percent (100 = normal). */
  yieldPercent: z.number().int().positive(),
  weight,
});


/**
 * Modifiers granted by buildings (to their colony) and techs (to every colony
 * or the whole empire). Flat yields are per colony; percents stack additively.
 */
export const EffectsSchema = z
  .object({
    industry: z.number().int(),
    research: z.number().int(),
    food: z.number().int(),
    credits: z.number().int(),
    industryPercent: z.number().int(),
    researchPercent: z.number().int(),
    foodPercent: z.number().int(),
    creditsPercent: z.number().int(),
    growthPercent: z.number().int(),
    /** Flat max population. */
    maxPop: z.number().int(),
    maxPopPercent: z.number().int(),
    /** Change to the minimum habitability a planet needs to be colonized (negative = more planets). */
    minHabitability: z.number().int(),
    /** Added to every ship's speed. */
    speed: z.number().int(),
    /** Added to every ship's and colony's sensor range. */
    sensorRange: z.number().int(),
    /** Added to the supply range of every colony (lane distance). */
    supplyRange: z.number().int(),
    /** Added to every ship's endurance (turns of onboard supply). */
    endurance: z.number().int(),
    /** Added to every weapon's damage, in percent. */
    damagePercent: z.number().int(),
    /** Added to troop strength (attacking and defending), in percent. */
    groundPercent: z.number().int(),
    /** Added to colony defense hit points and weapon damage, in percent. */
    defensePercent: z.number().int(),
    /** Added to every ship's maneuver (combat agility). */
    maneuver: z.number().int(),
    /** Extra component slots on every hull. */
    slots: z.number().int(),
    /** Added to the accuracy of every ship weapon. */
    weaponAccuracy: z.number().int(),
    /** Extra slots on cruisers and larger (hulls of 5+ slots). */
    largeHullSlots: z.number().int(),
    /** Ship build cost and upkeep, in percent (negative is cheaper). */
    shipCostPercent: z.number().int(),
    shipUpkeepPercent: z.number().int(),
    /** Ship hull structure, in percent. */
    structurePercent: z.number().int(),
    /** Evasion added to every ship. */
    shipEvasion: z.number().int(),
    /** Percent of hull every ship repairs each turn, anywhere. */
    fieldRepairPercent: z.number().int(),
    /** Extra craft launched by every hangar. */
    hangarShots: z.number().int(),
    /** Accuracy added by command networks. */
    commandBonus: z.number().int(),
    /** Experience gained in battle, in percent. */
    xpPercent: z.number().int(),
    /** Supply hold stores, in percent. */
    storesPercent: z.number().int(),
    /** Credits to buy a build, in percent. */
    buyCostPercent: z.number().int(),
    /** Mining outpost income, in percent. */
    miningPercent: z.number().int(),
    /** Added to sabotage odds and to the chance of capturing a tech with a colony. */
    sabotagePercent: z.number().int(),
    techCapturePercent: z.number().int(),
    /** Points added to every naval command. */
    commandPoints: z.number().int(),
    /** Officers (fleets) added to every naval command. */
    commandOfficers: z.number().int(),
  })
  .partial()
  .strict();
export type Effects = z.infer<typeof EffectsSchema>;

export const SHIP_ROLES = ["combat", "transport", "recon", "support"] as const;
export type ShipRole = (typeof SHIP_ROLES)[number];
/** Who takes fire first: front line ships are targeted most, support least. */
export const FORMATIONS = ["front", "screen", "support"] as const;
export type Formation = (typeof FORMATIONS)[number];

const Hull = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  slots: z.number().int().min(1).max(12),
  /** Hit points before armor. */
  structure: z.number().int().positive(),
  cost: z.number().int().positive(),
  /** Credits per turn. */
  upkeep: z.number().int().nonnegative(),
  speed: z.number().int().positive(),
  sensorRange: z.number().int().nonnegative(),
  /** Percent subtracted from enemy hit chance. */
  evasion: z.number().int().min(0).max(90),
  /** Combat agility: the faster side sets the battle range; each point also adds evasion. */
  maneuver: z.number().int().min(0).max(10),
  /** Accuracy and evasion gained per experience rank: big ships make more of veteran crews. */
  veteranBonus: z.number().int().min(0).max(20),
  /** Turns a ship can operate outside supply. */
  endurance: z.number().int().nonnegative(),
  /** Cargo hull: unarmed ships on it caught without an escort by armed enemies are destroyed, not driven off. */
  freighter: z.boolean().default(false),
  /**
   * Small enough to slip in unseen: a group made only of cloaked ships on such hulls, carrying commandos, may
   * enter enemy systems and sabotage without being formed into a fleet.
   */
  infiltrator: z.boolean().default(false),
  /** Naval command points an armed ship on this hull uses (unarmed ships use the command block's supportPoints). */
  commandPoints: z.number().int().nonnegative().default(1),
  requires: id.optional(),
});

export const COMPONENT_KINDS = ["weapon", "hangar", "armor", "shield", "engine", "sensor", "electronics", "colony", "outpost", "fuel", "supply", "troops", "commandos", "repair", "mines", "bomb"] as const;
/** Weapon ranges: battles start at long range (3) and close (or open) each round. */
export const RANGE_NAMES = { 1: "short", 2: "medium", 3: "long" } as const;
/**
 * missile: point defense and ECM work against it. fighters: also hunt support ships past screens. pierce: ignores shields.
 * pin: a hit holds the target's fleet in the battle (no withdrawing). emp: a hit always knocks out a component.
 * nanite: a hit keeps eating the target for 3 more rounds, through shields. area: a hit strikes every ship in the
 * target's fleet. ion: no hull damage; a hit wears the target's shields down for the rest of the battle.
 * phase: hunts support ships past screens, and point defense can't stop it.
 */
export const WEAPON_SPECIALS = ["missile", "fighters", "pierce", "pin", "emp", "nanite", "area", "ion", "phase"] as const;
export type WeaponSpecial = (typeof WEAPON_SPECIALS)[number];

const Component = z.object({
  id,
  name: z.string().min(1),
  kind: z.enum(COMPONENT_KINDS),
  description: z.string(),
  cost: z.number().int().nonnegative(),
  /** Weapons and hangars: damage per hit and percent chance to hit. */
  damage: z.number().int().nonnegative().default(0),
  accuracy: z.number().int().min(0).max(100).default(0),
  /** Shots per round (hangars launch several craft). */
  shots: z.number().int().positive().default(1),
  /** Missiles: salvos carried before the launcher must resupply at a colony or depot (0: unlimited). */
  ammo: z.number().int().nonnegative().default(0),
  /** Longest range the weapon fires at: 1 short, 2 medium, 3 long. */
  range: z.number().int().min(1).max(3).default(2),
  special: z.enum(WEAPON_SPECIALS).optional(),
  /** Smallest and largest hull (by slots) that can mount it. */
  minSlots: z.number().int().min(1).default(1),
  maxSlots: z.number().int().min(1).default(12),
  /** Special forces for sabotage. */
  commandos: z.number().int().nonnegative().default(0),
  /** Supply holds: stores, in ship-turns, that keep a fleet supplied in the field. */
  stores: z.number().int().nonnegative().default(0),
  /** Fleet command: accuracy added to every ship in the fleet (evasion gets half) while this ship lives. */
  command: z.number().int().nonnegative().default(0),
  /** Cloaking: a fleet whose ships all have it is hard to see. */
  stealth: z.number().int().nonnegative().default(0),
  /** Electronics. */
  accuracyBonus: z.number().int().nonnegative().default(0),
  jamming: z.number().int().nonnegative().default(0),
  pointDefense: z.number().int().nonnegative().default(0),
  cyber: z.number().int().nonnegative().default(0),
  cyberDefense: z.number().int().nonnegative().default(0),
  /** Engines: maneuver added. */
  maneuver: z.number().int().nonnegative().default(0),
  /** Bombs: damage dealt to a colony per turn of bombardment. */
  bombard: z.number().int().nonnegative().default(0),
  /** Plague bombs: their bombardment kills three times the population, and a colony they wipe out leaves the planet blighted. */
  plague: z.boolean().default(false),
  /** Planet crackers: destroy a colony outright once its orbital defenses are down. */
  cracker: z.boolean().default(false),
  /** Colony modules: founds a colony on a gas giant (Gas Giant Habitats) instead of a planet. */
  habitat: z.boolean().default(false),
  /** Slots the component takes up. */
  size: z.number().int().min(1).max(12).default(1),
  /** Armor: extra hit points. */
  hp: z.number().int().nonnegative().default(0),
  /** Shields: damage blocked per hit. */
  shield: z.number().int().nonnegative().default(0),
  speed: z.number().int().nonnegative().default(0),
  sensorRange: z.number().int().nonnegative().default(0),
  /** Fuel: extra turns of supply for the whole fleet. */
  fuel: z.number().int().nonnegative().default(0),
  /** Troops: ground troops carried for invasions. */
  troops: z.number().int().nonnegative().default(0),
  /** Repair: percent of every ship's hull repaired each turn, even outside supply. */
  repair: z.number().int().nonnegative().default(0),
  /** Mines: mine strength laid per turn in the system the ship stays in. */
  mines: z.number().int().nonnegative().default(0),
  requires: id.optional(),
});

const Design = z.object({
  id,
  name: z.string().min(1),
  hull: id,
  components: z.array(id),
  formation: z.enum(FORMATIONS),
});
export type DesignData = z.infer<typeof Design>;

/** What a building adds to its colony's defenses. */
const DefenseSchema = z
  .object({
    /** Orbital defense hit points. */
    hp: z.number().int().nonnegative(),
    /** Damage blocked per hit on the defenses. */
    shield: z.number().int().nonnegative(),
    weapons: z.array(z.object({ damage: z.number().int().positive(), accuracy: z.number().int().min(1).max(100), count: z.number().int().positive() })),
    /** Garrison troops. */
    troops: z.number().int().nonnegative(),
    /** Hunter-killer satellites: shots a turn at enemy ships in orbit, whether or not the main defenses stand. */
    satellites: z.number().int().nonnegative(),
    /** Minefield strength kept up in the colony's system. */
    mines: z.number().int().nonnegative(),
  })
  .partial()
  .strict();
export type DefenseData = z.infer<typeof DefenseSchema>;

const Building = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  cost: z.number().int().positive(),
  upkeep: z.number().int().nonnegative(),
  effects: EffectsSchema,
  defense: DefenseSchema.default({}),
  requires: id.optional(),
  /** Only granted to capitals at game start, never built. */
  buildable: z.boolean().default(true),
  /** A warp gate: fleets jump between colonies that have one. */
  warpGate: z.boolean().default(false),
  /** Experience new ships built at this colony start with. */
  trainingXp: z.number().int().nonnegative().default(0),
});

/** Special rules a tech switches on, handled in code (see hasFlag). */
export const TECH_FLAGS = [
  "hitAndRun",
  "tractorBeams",
  "solarSails",
  "stealthHulls",
  "tachyonScanners",
  "galacticSurvey",
  "sensorSpoofing",
  "gasMining",
  "fieldRepair",
  "cureBlight",
  "gasGiantHabitats",
  "heavyMines",
  /** Fleets change course in flight and take any order anywhere. */
  "subspaceCommand",
  /** A fleet that loses its flagship holds together under a new one. */
  "chainOfCommand",
  /** Unlocks the Flagship target priority. */
  "flagshipTargeting",
  /** Enemies aiming at this empire's flagships often pick the wrong ship (combat.command.decoyPercent). */
  "flagshipDecoys",
] as const;
export type TechFlag = (typeof TECH_FLAGS)[number];

const Tech = z.object({
  id,
  name: z.string().min(1),
  field: id,
  description: z.string(),
  cost: z.number().int().positive(),
  requires: z.array(id).default([]),
  effects: EffectsSchema.default({}),
  /** A school within the field: races with limited research may follow only one school per field. Core techs have none. */
  school: id.optional(),
  flags: z.array(z.enum(TECH_FLAGS)).default([]),
});

/** One of the mutually exclusive branches of a research field. */
const ResearchSchool = z.object({
  id,
  name: z.string().min(1),
  field: id,
  description: z.string(),
});

const ResearchField = z.object({ id, name: z.string().min(1) });

/** Naval commands, officers and fleets (see docs/FLEET_COMMAND.md). */
const NavalCommandRules = z.object({
  /** One command, plus one per this many colonies. */
  coloniesPerCommand: z.number().int().positive(),
  /** Points every command starts with, shared by its fleets, and one more per this much population. */
  basePoints: z.number().int().nonnegative(),
  populationPerPoint: z.number().int().positive(),
  /** Points an unarmed ship uses (armed ships use their hull's commandPoints). */
  supportPoints: z.number().int().nonnegative(),
  /** Points a Command Network flagship adds to its command. */
  networkPoints: z.number().int().nonnegative(),
  /** Officers (fleets) per command before techs. */
  officers: z.number().int().positive(),
  /** Turns until a new officer replaces one killed with the flagship. */
  officerReplaceTurns: z.number().int().nonnegative(),
  /** Turns before a newly placed command, or a moved one, can form fleets. */
  newCommandTurns: z.number().int().nonnegative(),
  relocateTurns: z.number().int().nonnegative(),
  /** Cohesion (percent) of a new fleet, gained per turn, lost per ship added and per flagship change. */
  cohesionStart: z.number().int().min(0).max(100),
  cohesionPerTurn: z.number().int().nonnegative(),
  cohesionPerShip: z.number().int().nonnegative(),
  cohesionFlagship: z.number().int().nonnegative(),
  /** Accuracy lost at cohesionStart, scaling to none at 100%. */
  cohesionAccuracy: z.number().int().nonnegative(),
  /** Officer ranks, lowest first: experience needed and the accuracy and evasion they add to their fleet. */
  officerRanks: z.array(z.object({ name: z.string().min(1), xp: z.number().int().nonnegative(), bonus: z.number().int().nonnegative() })).min(1),
  /** Officer experience per battle fought, and extra for a win. */
  officerXpPerBattle: z.number().int().nonnegative(),
  officerXpPerWin: z.number().int().nonnegative(),
  /** Chance a flagship-targeted shot is taken by a screening ship, and that decoys send it at the wrong ship. */
  flagshipScreenPercent: z.number().int().min(0).max(100),
  decoyPercent: z.number().int().min(0).max(100),
  officerNames: z.array(z.string().min(1)).min(1),
});

const Combat = z.object({
  rounds: z.number().int().positive(),
  /** Militia troops every colony raises per population. */
  militiaPerPop: z.number().int().nonnegative(),
  /** Garrison troops and orbital defense hit points restored per turn, in percent of max. */
  garrisonRegenPercent: z.number().int().min(0).max(100),
  defenseRepairPercent: z.number().int().min(0).max(100),
  /** Population lost when a colony changes hands, in percent. */
  captureLossPercent: z.number().int().min(0).max(100),
  /** Rounds nanites keep eating a ship after the hit. */
  naniteRounds: z.number().int().nonnegative(),
  /** Damage per hunter-killer satellite shot. */
  satelliteDamage: z.number().int().nonnegative(),
  /** Turns a planet stays blighted after plague bombs wipe out its colony. */
  blightTurns: z.number().int().nonnegative(),
  /** A normal invasion lands troops until they reach this percent of the defenders, and waits if it can't. */
  invasionMarginPercent: z.number().int().min(100),
  /** Each hostile ship in a minefield has this chance per turn to hit a mine, which deals mineDamage. */
  mineHitPercent: z.number().int().min(0).max(100),
  mineDamage: z.number().int().nonnegative(),
  /** Most mine strength one empire can keep in a system. */
  maxMines: z.number().int().nonnegative(),
  /** Damage dealt and taken, in percent, by stance. */
  stanceDamage: z.object({ aggressive: z.number().int(), balanced: z.number().int(), cautious: z.number().int() }),
  stanceDefense: z.object({ aggressive: z.number().int(), balanced: z.number().int(), cautious: z.number().int() }),
  /** Relative chance each formation is picked as a target. */
  formationWeight: z.object({ front: z.number().int().positive(), screen: z.number().int().positive(), support: z.number().int().positive() }),
  /** Damage penalty, in percent, for fleets out of supply. */
  outOfSupplyDamagePercent: z.number().int().min(0).max(100),
  /** Speed penalty, in percent, for fleets out of supply. */
  outOfSupplySpeedPercent: z.number().int().min(0).max(100),
  /** Hit points lost per turn (percent of max) while out of supply. */
  attritionPercent: z.number().int().min(0).max(100),
  /** Hit points repaired per turn (percent of max): in supply, and at a friendly colony. */
  repairPercent: z.number().int().min(0).max(100),
  dockRepairPercent: z.number().int().min(0).max(100),
  /** Hull repaired per turn in the field by a fleet's supply ships (with the fieldRepair flag) while stores last. */
  supplyRepairPercent: z.number().int().min(0).max(100),
  /** Extra evasion for support-formation ships, which hang back. */
  supportEvasion: z.number().int().min(0).max(90),
  /** Evasion per point of maneuver. */
  maneuverEvasion: z.number().int().min(0).max(20),
  /** Chance that a shot aimed at a support ship is taken by a screen ship instead, while the side has screens. */
  screenInterceptPercent: z.number().int().min(0).max(100),
  /** Chance per point defense mount to stop a missile or fighter aimed at its fleet, and the cap. */
  pointDefensePercent: z.number().int().min(0).max(100),
  pointDefenseMax: z.number().int().min(0).max(100),
  /** How much more fighters favor support and transport ships as targets. */
  fighterSupportWeight: z.number().int().positive(),
  /** Cap on the chance that cyber attack shuts down an enemy ship for a round. */
  cyberMax: z.number().int().min(0).max(100),
  /** Bombardment damage that kills one population. */
  bombardDamagePerPop: z.number().int().positive(),
  /** Every colony's own planetary defenses: hit points per population, and one gun per so many population. */
  colonyDefenseHpPerPop: z.number().int().nonnegative(),
  colonyPopPerGun: z.number().int().positive(),
  colonyGunDamage: z.number().int().nonnegative(),
  colonyGunAccuracy: z.number().int().min(0).max(100),
  /** Militia lost to a failed invasion that returns each turn (when not under siege). */
  militiaRegenPerTurn: z.number().int().nonnegative(),
  /** A hit can knock out one of the target's components: chance is the damage as a share of the ship's hull, capped here. */
  criticalMaxPercent: z.number().int().min(0).max(100),
  /** Groups (ships not formed into a fleet) with more warships than this fight less well together. */
  fleetSizeLimit: z.number().int().positive(),
  /** Accuracy and evasion lost per ship over the limit, and the most it can cost. */
  oversizePenalty: z.number().int().nonnegative(),
  oversizePenaltyMax: z.number().int().nonnegative(),
  /** Chance, in percent, that capturing a colony yields one of its old owner's techs. */
  techCapturePercent: z.number().int().min(0).max(100),
  /** Experience ranks, lowest first: the experience needed for each. */
  ranks: z.array(z.object({ name: z.string().min(1), xp: z.number().int().nonnegative() })).min(1),
  /** Experience a ship earns for a battle it survives, per enemy ship it destroys, and for fighting outnumbered. */
  xpPerBattle: z.number().int().nonnegative(),
  xpPerKill: z.number().int().nonnegative(),
  xpOutnumbered: z.number().int().nonnegative(),
  command: NavalCommandRules,
});

const scale = z.number().int().min(0).max(10);

/** An AI temperament: data, not code, so themes can ship their own rivals. */
const Personality = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  /** Appetites on a 0-10 scale. */
  expansion: scale,
  military: scale,
  research: scale,
  economy: scale,
  /** Willingness to start fights and hit rival colonies. */
  aggression: scale,
  /** Higher = needs better odds, retreats sooner. */
  caution: scale,
  /** Garrisons colonies and holds chokepoints. */
  defense: scale,
  /** raider: small fast hulls; line: balanced warships; fortress: heavy armor and shields. */
  designStyle: z.enum(["raider", "line", "fortress"]),
  /** Weight per research field id (missing fields count as 1). */
  researchFields: z.record(z.string(), z.number().int().min(0).max(10)),
  /** Bonuses this temperament's empires get (like a species trait). */
  effects: EffectsSchema.default({}),
});
export type PersonalityData = z.infer<typeof Personality>;

/** How well AI empires play at a difficulty. The defaults are Normal's play. */
export const AiSkillSchema = z.object({
  /** Added to every personality's aggression, caution, military and expansion (each kept within 0-10). */
  aggression: z.number().int().min(-10).max(10).default(0),
  caution: z.number().int().min(-10).max(10).default(0),
  military: z.number().int().min(-10).max(10).default(0),
  expansion: z.number().int().min(-10).max(10).default(0),
  /** Cohesion (percent) a strike fleet waits for before it launches, and a campaign fleet needs to push on. */
  launchCohesion: z.number().int().min(0).max(100).default(80),
  campaignCohesion: z.number().int().min(0).max(100).default(60),
  /** A new warship design replaces the current one when it is better by this percent. */
  designSwitchPercent: z.number().int().min(0).max(100).default(10),
  /** Research weight added to techs that improve the current warship (a better gun, armor, shield or hull). */
  upgradeResearch: z.number().int().min(0).max(50).default(0),
  /**
   * Banked credits count toward upkeep room: those above `runwayThreshold`, one upkeep per `runwayCredits` of them
   * (a lower number spends the war chest faster; 1 counts them like steady income).
   */
  runwayThreshold: z.number().int().nonnegative().default(60),
  runwayCredits: z.number().int().positive().default(40),
  /** A colony with nothing better to build adds a warship whenever the empire can carry its upkeep (no idle industry). */
  busyQueues: z.boolean().default(false),
  /** Credits kept back before buying builds: this much plus this much per colony. */
  buyReserve: z.number().int().nonnegative().default(30),
  buyReservePerColony: z.number().int().nonnegative().default(8),
  /**
   * How much the human player's colonies cost as war targets, in percent of what they would otherwise (strategic
   * play only): below 100 the AI comes after the player first. In all-AI batch runs empire 0 stands in for the player.
   */
  playerTargetPercent: z.number().int().min(1).max(100).default(100),
  /** Strategic play: war targets by value and cost, strikes sized for nearby rival fleets, turning on a runaway leader. */
  strategic: z.boolean().default(false),
});
export type AiSkill = z.infer<typeof AiSkillSchema>;

const Difficulty = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  /** Applied to AI empires only. */
  effects: EffectsSchema,
  /** How AI empires play (applied to AI empires only). */
  ai: AiSkillSchema.prefault({}),
});

/** A win condition chosen at setup. Being the last empire standing always wins too. */
const VictoryMode = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  /** The game ends after this many turns and the highest score wins; null for no limit. */
  turnLimit: z.number().int().positive().nullable(),
  /** Holding this share of all population wins outright. */
  dominationPercent: z.number().int().min(1).max(100),
});

const Victory = z.object({
  /** The first mode is the default (and applies to saves from before modes existed). */
  modes: z.array(VictoryMode).min(1),
  /** Domination can't be won before this turn. */
  dominationMinTurn: z.number().int().nonnegative(),
  /**
   * Games with no turn limit: from `turn` on, once the human players together hold `startPercent` of the
   * galaxy's population every AI turns on them, until they fall below `endPercent`.
   */
  coalition: z.object({ turn: z.number().int().nonnegative(), startPercent: z.number().int().min(1).max(100), endPercent: z.number().int().min(0).max(100) }),
  score: z.object({
    population: z.number().int().nonnegative(),
    colony: z.number().int().nonnegative(),
    tech: z.number().int().nonnegative(),
    /** Points per 10 strength of warships. */
    military: z.number().int().nonnegative(),
  }),
});

/** A playable species: flavor plus trait effects applied to its whole empire. */
const Species = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  /** Short trait summary shown when choosing, e.g. "+25% research". */
  traits: z.array(z.string()),
  effects: EffectsSchema.default({}),
  /**
   * full: may research every school. limited: one school per field, two in the affinity
   * field (where research also goes affinityPercent faster) and in each of twoSchools.
   */
  research: z
    .object({
      access: z.enum(["full", "limited"]),
      affinity: id.optional(),
      affinityPercent: z.number().int().min(0).max(200).default(0),
      /** Further fields where a limited race may follow two schools. */
      twoSchools: z.array(id).default([]),
    })
    .default({ access: "full", affinityPercent: 0, twoSchools: [] }),
});

const EmpireTemplate = z.object({
  name: z.string().min(1),
  color,
  species: id,
});

/**
 * Pixel-art sprite: rows of characters, one per pixel. "." is empty; other
 * characters map to colors in the palette, where "@" means the empire's color.
 */
export const Sprite = z.object({
  rows: z.array(z.string().min(1)).min(1),
  palette: z.record(z.string().length(1), z.string()),
});
export type SpriteData = z.infer<typeof Sprite>;

/** One shape of a vector ship: an SVG element with a paint role, numbers only (no markup, no styles). */
const ArtElement = z.object({
  t: z.enum(["path", "ellipse", "rect", "circle", "polygon"]),
  c: z.enum(["hull", "hull2", "line", "accent", "accentline", "win", "glow-blue", "glow-red", "glow-green", "glow-orange"]),
  a: z.partialRecord(
    z.enum(["x", "y", "width", "height", "rx", "ry", "cx", "cy", "r", "d", "points", "fill", "stroke-dasharray"]),
    z.string().regex(/^(none|[-0-9.,\sMLHVCSQTAZmlhvcsqtaz]*)$/),
  ),
});

/** A vector ship, top-down with the bow to the right, in a 240 by 120 box: shapes on the centre line, and a top half mirrored below. */
export const ShipArt = z.object({ center: z.array(ArtElement), half: z.array(ArtElement).default([]) });
export type ShipArtData = z.infer<typeof ShipArt>;

const FactionNames = z.record(z.string(), z.object({ name: z.string().min(1), description: z.string().min(1).optional() }));

/**
 * One species' own flavour in a theme: its homeworld, ship class names and sprites, design and officer names, ranks,
 * leader title and greetings. Names and art only; the rules never read it except to name things.
 */
/** Turn-report events a faction can voice. */
export const VOICE_EVENTS = ["battleWon", "battleLost", "battleDrawn", "colonyFounded", "colonyCaptured", "colonyLost", "techResearched", "empireEliminated"] as const;

export const Faction = z.object({
  /** The capital's star system and colony names. */
  homeworld: z.object({ system: z.string().min(1), colony: z.string().min(1) }).optional(),
  /** Hull class names by hull id. */
  hulls: z.record(z.string(), z.string().min(1)).default({}),
  /** Hull sprites by hull id; hulls without one use the theme's. */
  sprites: z.record(z.string(), Sprite).default({}),
  /** Vector ships by hull id, drawn instead of sprites where present. */
  art: z.record(z.string(), ShipArt).default({}),
  /** Starting design names by design id. */
  startingDesigns: z.record(z.string(), z.string().min(1)).default({}),
  /** AI design name templates by line ("#" is the mark number or warship name); missing lines use the pack's. */
  aiDesignNames: z.record(z.string(), z.string().min(1)).default({}),
  officerNames: z.array(z.string().min(1)).min(1).optional(),
  /** Officer rank names, lowest first, one per rank in the command rules. */
  officerRanks: z.array(z.string().min(1)).optional(),
  /** What the empire's ruler is called. */
  leaderTitle: z.string().min(1).optional(),
  /**
   * The faction's own screens when you play it: `style` names a fully custom interface and map (the web client's
   * `data-faction` CSS and map looks); `palette` recolours the theme's base (LCARS bars c1 to c3, Star Wars screen
   * colour ph); `header` is the line on the map frame.
   */
  ui: z
    .object({
      style: z.enum(["borg", "romulan", "klingon", "empire", "separatist", "mandalore"]).optional(),
      palette: z.partialRecord(z.enum(["c1", "c2", "c3", "ph", "text", "muted", "accent", "warn"]), color).default({}),
      header: z.string().min(1).optional(),
    })
    .prefault({}),
  /**
   * The faction's own names for techs, parts, buildings, research schools and outposts (and their descriptions),
   * shown when you play it: its own ship classes, weapons and institutions. Names only.
   */
  names: z
    .object({
      techs: FactionNames,
      components: FactionNames,
      buildings: FactionNames,
      researchSchools: FactionNames,
      outposts: FactionNames,
    })
    .partial()
    .prefault({}),
  /**
   * Turn-report lines in the faction's voice, by event: placeholders {system}, {colony}, {tech} and {empire}.
   * Events without a line use the plain report.
   */
  voice: z.partialRecord(z.enum(VOICE_EVENTS), z.string().min(1)).default({}),
  /** Star names for the systems around the capital, nearest first (names only; taken when not already in use). */
  neighbours: z.array(z.string().min(1)).default([]),
  /** Lines in the faction's voice for the first turn, and for winning and losing. */
  greetings: z.object({ start: z.string().optional(), victory: z.string().optional(), defeat: z.string().optional() }).default({}),
});
export type FactionData = z.infer<typeof Faction>;

/** How the theme looks: fonts, UI colors and art. The rules engine never reads this. */
export const Presentation = z.object({
  /** Display font for headings and labels (bundled by the web client). */
  displayFont: z.string(),
  /** The page style the web client switches to (`data-theme` on the page): classic, trek, starwars. */
  style: z.string().default("classic"),
  colors: z.object({
    background: color,
    panel: color,
    panelEdge: color,
    text: color,
    muted: color,
    accent: color,
    warn: color,
    danger: color,
  }),
  /** Map colors for systems by what the player has learned about their worlds. */
  surveyColors: z.object({
    unexplored: color,
    habitable: color,
    hostile: color,
    barren: color,
  }),
  /** Sprite per hull id; ships of that hull use it. */
  hullSprites: z.record(z.string(), Sprite),
});

const OutpostBodies = z.array(z.enum(BODY_KINDS)).min(1);
/** Outposts on asteroid fields and gas giants: no population, built by ships with an outpost kit. */
const Outposts = z.object({
  combat: z.object({
    name: z.string().min(1),
    description: z.string(),
    hp: z.number().int().positive(),
    weapons: z.array(z.object({ damage: z.number().int().positive(), accuracy: z.number().int().min(1).max(100), count: z.number().int().positive() })),
    sensorRange: z.number().int().nonnegative(),
    upkeep: z.number().int().nonnegative(),
    bodies: OutpostBodies,
    requires: id.optional(),
  }),
  mining: z.object({
    name: z.string().min(1),
    description: z.string(),
    credits: z.number().int().nonnegative(),
    sensorRange: z.number().int().nonnegative(),
    upkeep: z.number().int().nonnegative(),
    bodies: OutpostBodies,
    requires: id.optional(),
  }),
  depot: z.object({
    name: z.string().min(1),
    description: z.string(),
    /** Credits to upgrade a combat outpost. */
    cost: z.number().int().nonnegative(),
    upkeep: z.number().int().nonnegative(),
    supplyRange: z.number().int().nonnegative(),
    requires: id.optional(),
  }),
  /**
   * Upgrades for combat outposts and depots, Mark I first. Each needs this many Weapons-field techs and the
   * credits, and replaces the outpost's hit points, guns and upkeep.
   */
  marks: z.array(
    z.object({
      weaponsTechs: z.number().int().nonnegative(),
      cost: z.number().int().nonnegative(),
      hp: z.number().int().positive(),
      weapons: z.array(z.object({ damage: z.number().int().positive(), accuracy: z.number().int().min(1).max(100), count: z.number().int().positive() })),
      upkeep: z.number().int().nonnegative(),
    }),
  ).default([]),
  /** The research field whose techs unlock marks. */
  marksField: id.default("weapons"),
});
export type OutpostsData = z.infer<typeof Outposts>;

const Economy = z.object({
  startingCredits: z.number().int(),
  startingFood: z.number().int().nonnegative(),
  capitalPopulation: z.number().int().positive(),
  colonyPopulation: z.number().int().positive(),
  /** Food eaten per population per turn. */
  foodPerPop: z.number().int().nonnegative(),
  workerIndustry: z.number().int().nonnegative(),
  /** Industry every colony makes regardless of workers, so new colonies can build. */
  colonyBaseIndustry: z.number().int().nonnegative(),
  workerResearch: z.number().int().nonnegative(),
  /** Growth points needed for one population. */
  growthThreshold: z.number().int().positive(),
  /** Growth points every colony below max gets per turn. */
  growthBase: z.number().int().nonnegative(),
  /** Scales logistic growth: pop * (max - pop) * rate / max. */
  growthRate: z.number().int().nonnegative(),
  /** Growth points lost per turn while the empire is starving. */
  starvationLoss: z.number().int().nonnegative(),
  /** Planets below this habitability can't be colonized. */
  minHabitability: z.number().int().min(0).max(100),
  colonySensorRange: z.number().int().nonnegative(),
  /** Lane distance within which colonies supply fleets. */
  colonySupplyRange: z.number().int().nonnegative(),
  capitalSupplyRange: z.number().int().nonnegative(),
  /** Industry to found a colony on another planet in the same system (a colony base). */
  colonyBaseCost: z.number().int().positive(),
  /** Population room on a gas giant habitat (before bonuses); habitats grow no food. */
  gasGiantCapacity: z.number().int().positive(),
  capitalSensorRange: z.number().int().nonnegative(),
  foodStockCap: z.number().int().nonnegative(),
  /** Share of industry turned into credits when a colony has nothing to build. */
  idleIndustryCreditsPercent: z.number().int().min(0).max(100),
  /** Credits per point of industry when buying the rest of a build outright. */
  buyCreditsPerIndustry: z.number().int().positive(),
  /** Industry and research lost while the treasury is negative. */
  debtPenaltyPercent: z.number().int().min(0).max(100),
  /** Credits per 100 food for food above the empire's reserve (it is sold rather than wasted). */
  foodSalePercent: z.number().int().min(0).max(100),
  /** Share of the build cost refunded as credits when scrapping a building or a ship. */
  scrapRefundPercent: z.number().int().min(0).max(100),
});

/** An empire-wide tax setting: income per population against growth and output. */
const TaxLevel = z.object({
  id,
  name: z.string().min(1),
  description: z.string(),
  /** Credits per population per turn, in percent (50 = half a credit per population). */
  taxPercentPerPop: z.number().int().nonnegative(),
  effects: EffectsSchema,
});

const StartingFleet = z.object({
  /** Design ids from startingDesigns; each becomes one ship. */
  ships: z.array(id).min(1),
});

export const ContentPackSchema = z
  .object({
    id,
    name: z.string().min(1),
    version: z.string().regex(/^\d+\.\d+\.\d+$/),
    galaxySizes: z.array(GalaxySize).min(1),
    galaxyTypes: z.array(GalaxyType).min(1),
    starTypes: z.array(StarType).min(1),
    bodyKindWeights: z.object({
      planet: weight,
      asteroids: weight,
      gasGiant: weight,
      anomaly: weight,
    }),
    planetTypes: z.array(PlanetType).min(1),
    planetSizes: z.array(PlanetSize).min(1),
    richness: z.array(Richness).min(1),
    systemNames: z.array(z.string().min(1)).min(1),
    species: z.array(Species).min(1),
    empires: z.array(EmpireTemplate).min(6),
    presentation: Presentation,
    /**
     * Names the AI gives its designs, by line ("#" is the mark number, or for a guard the warship's name).
     * Names only: the AI recognizes its designs by what they are.
     */
    aiDesignNames: z
      .object({
        line: z.string().default("Lancer Mk #"),
        raider: z.string().default("Striker Mk #"),
        fortress: z.string().default("Bastion Mk #"),
        guard: z.string().default("# Guard"),
        siege: z.string().default("Siege Mk #"),
        blight: z.string().default("Blight Mk #"),
        shade: z.string().default("Shade Mk #"),
        cracker: z.string().default("Sundering Mk #"),
      })
      .prefault({}),
    /** Each species' own names and art, by species id. */
    factions: z.record(z.string(), Faction).default({}),
    economy: Economy,
    researchFields: z.array(ResearchField).min(1),
    researchSchools: z.array(ResearchSchool).default([]),
    techs: z.array(Tech),
    buildings: z.array(Building),
    combat: Combat,
    victory: Victory,
    aiPersonalities: z.array(Personality).min(1),
    difficulties: z.array(Difficulty).min(1),
    taxLevels: z.array(TaxLevel).min(1),
    outposts: Outposts,
    hulls: z.array(Hull).min(1),
    components: z.array(Component).min(1),
    /** Designs every empire starts with. */
    startingDesigns: z.array(Design).min(1),
    start: z.object({
      homeworldPlanetType: id,
      homeworldSize: id,
      homeworldRichness: id,
      capitalBuildings: z.array(id),
      fleets: z.array(StartingFleet),
    }),
  })
  .superRefine((pack, ctx) => {
    const unique = (path: string, ids: string[]) => {
      const seen = new Set<string>();
      for (const value of ids) {
        if (seen.has(value)) ctx.addIssue({ code: "custom", path: [path], message: `duplicate id "${value}"` });
        seen.add(value);
      }
    };
    unique("galaxySizes", pack.galaxySizes.map((g) => g.id));
    unique("galaxyTypes", pack.galaxyTypes.map((g) => g.id));
    unique("starTypes", pack.starTypes.map((s) => s.id));
    unique("planetTypes", pack.planetTypes.map((p) => p.id));
    unique("planetSizes", pack.planetSizes.map((p) => p.id));
    unique("richness", pack.richness.map((r) => r.id));
    unique("systemNames", pack.systemNames);
    unique("researchFields", pack.researchFields.map((f) => f.id));
    unique("techs", pack.techs.map((t) => t.id));
    unique("buildings", pack.buildings.map((b) => b.id));
    unique("hulls", pack.hulls.map((t) => t.id));
    unique("components", pack.components.map((t) => t.id));
    unique("startingDesigns", pack.startingDesigns.map((t) => t.id));
    unique("aiPersonalities", pack.aiPersonalities.map((t) => t.id));
    unique("species", pack.species.map((t) => t.id));
    unique("difficulties", pack.difficulties.map((t) => t.id));
    unique("taxLevels", pack.taxLevels.map((t) => t.id));

    const techIds = new Set(pack.techs.map((t) => t.id));
    const fieldIds = new Set(pack.researchFields.map((f) => f.id));
    const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
    const speciesIds = new Set(pack.species.map((t) => t.id));
    pack.empires.forEach((e, i) => {
      if (!speciesIds.has(e.species)) issue(["empires", i, "species"], `unknown species "${e.species}"`);
    });
    for (const hull of pack.hulls) if (!pack.presentation.hullSprites[hull.id]) issue(["presentation", "hullSprites"], `no sprite for hull "${hull.id}"`);
    for (const [hullId, sprite] of Object.entries(pack.presentation.hullSprites)) {
      const width = sprite.rows[0]!.length;
      if (sprite.rows.some((r) => r.length !== width)) issue(["presentation", "hullSprites", hullId], "sprite rows must all be the same width");
      for (const ch of new Set(sprite.rows.join("").replace(/\./g, ""))) {
        if (!sprite.palette[ch]) issue(["presentation", "hullSprites", hullId], `sprite uses "${ch}" but the palette doesn't define it`);
      }
    }
    for (const issueText of factionIssues(pack)) issue(["factions"], issueText);
    if (!pack.difficulties.some((d) => d.id === "normal")) issue(["difficulties"], `needs a "normal" difficulty`);
    if (!pack.taxLevels.some((t) => t.id === "normal")) issue(["taxLevels"], `needs a "normal" tax level`);
    pack.aiPersonalities.forEach((p, i) => {
      for (const field of Object.keys(p.researchFields)) if (!fieldIds.has(field)) issue(["aiPersonalities", i, "researchFields"], `unknown research field "${field}"`);
    });
    pack.techs.forEach((tech, i) => {
      if (!fieldIds.has(tech.field)) issue(["techs", i, "field"], `unknown research field "${tech.field}"`);
      for (const req of tech.requires) if (!techIds.has(req)) issue(["techs", i, "requires"], `unknown tech "${req}"`);
    });
    // Every tech must be reachable: no cycles in prerequisites.
    const resolved = new Set<string>();
    let progress = true;
    while (progress) {
      progress = false;
      for (const tech of pack.techs) {
        if (!resolved.has(tech.id) && tech.requires.every((r) => resolved.has(r))) {
          resolved.add(tech.id);
          progress = true;
        }
      }
    }
    for (const tech of pack.techs) if (!resolved.has(tech.id) && tech.requires.every((r) => techIds.has(r))) issue(["techs"], `${tech.id}: prerequisite cycle`);
    pack.buildings.forEach((b, i) => {
      if (b.requires && !techIds.has(b.requires)) issue(["buildings", i, "requires"], `unknown tech "${b.requires}"`);
    });
    pack.hulls.forEach((t, i) => {
      if (t.requires && !techIds.has(t.requires)) issue(["hulls", i, "requires"], `unknown tech "${t.requires}"`);
    });
    pack.components.forEach((t, i) => {
      if (t.requires && !techIds.has(t.requires)) issue(["components", i, "requires"], `unknown tech "${t.requires}"`);
    });
    // Schools: they belong to a field, and their techs build only on core techs or their own school.
    unique("researchSchools", pack.researchSchools.map((s) => s.id));
    const schoolById = new Map(pack.researchSchools.map((s) => [s.id, s]));
    const techById = new Map(pack.techs.map((t) => [t.id, t]));
    for (const s of pack.researchSchools) if (!fieldIds.has(s.field)) issue(["researchSchools"], `${s.id}: unknown research field "${s.field}"`);
    pack.techs.forEach((tech, i) => {
      if (!tech.school) return;
      const school = schoolById.get(tech.school);
      if (!school) return issue(["techs", i, "school"], `unknown school "${tech.school}"`);
      if (school.field !== tech.field) issue(["techs", i, "school"], `school "${tech.school}" belongs to another field`);
      for (const req of tech.requires) {
        const other = techById.get(req)?.school;
        if (other && other !== tech.school && schoolById.get(other)?.field === tech.field) issue(["techs", i, "requires"], `${tech.id} needs ${req} from a rival school`);
      }
    });
    pack.species.forEach((s, i) => {
      if (s.research.affinity && !fieldIds.has(s.research.affinity)) issue(["species", i, "research"], `unknown affinity field "${s.research.affinity}"`);
      for (const f of s.research.twoSchools) if (!fieldIds.has(f)) issue(["species", i, "research"], `unknown field "${f}" in twoSchools`);
    });
    for (const kind of ["combat", "mining", "depot"] as const) {
      const req = pack.outposts[kind].requires;
      if (req && !techIds.has(req)) issue(["outposts", kind, "requires"], `unknown tech "${req}"`);
    }
    const hullById = new Map(pack.hulls.map((h) => [h.id, h]));
    const componentIds = new Set(pack.components.map((c) => c.id));
    pack.startingDesigns.forEach((d, i) => {
      const hull = hullById.get(d.hull);
      if (!hull) issue(["startingDesigns", i, "hull"], `unknown hull "${d.hull}"`);
      else if (d.components.reduce((n, c) => n + (pack.components.find((x) => x.id === c)?.size ?? 1), 0) > hull.slots) issue(["startingDesigns", i], `${d.id}: ${d.components.length} components but ${hull.slots} slots`);
      for (const c of d.components) if (!componentIds.has(c)) issue(["startingDesigns", i, "components"], `unknown component "${c}"`);
    });
    const buildingIds = new Set(pack.buildings.map((b) => b.id));
    pack.start.capitalBuildings.forEach((b, i) => {
      if (!buildingIds.has(b)) issue(["start", "capitalBuildings", i], `unknown building "${b}"`);
    });
    const designIds = new Set(pack.startingDesigns.map((t) => t.id));
    pack.start.fleets.forEach((f, i) => {
      for (const d of f.ships) if (!designIds.has(d)) issue(["start", "fleets", i, "ships"], `unknown design "${d}"`);
    });

    const refs: [string, string, { id: string }[]][] = [
      ["homeworldPlanetType", pack.start.homeworldPlanetType, pack.planetTypes],
      ["homeworldSize", pack.start.homeworldSize, pack.planetSizes],
      ["homeworldRichness", pack.start.homeworldRichness, pack.richness],
    ];
    for (const [field, ref, list] of refs) {
      if (!list.some((item) => item.id === ref)) {
        ctx.addIssue({ code: "custom", path: ["start", field], message: `unknown id "${ref}"` });
      }
    }

    for (const star of pack.starTypes) {
      if (star.minBodies > star.maxBodies) {
        ctx.addIssue({ code: "custom", path: ["starTypes"], message: `${star.id}: minBodies > maxBodies` });
      }
    }

    const largest = Math.max(...pack.galaxySizes.map((g) => g.systems));
    if (pack.systemNames.length < largest) {
      ctx.addIssue({
        code: "custom",
        path: ["systemNames"],
        message: `need at least ${largest} system names for the largest galaxy, have ${pack.systemNames.length}`,
      });
    }

    for (const [field, list] of [
      ["starTypes", pack.starTypes],
      ["planetTypes", pack.planetTypes],
      ["planetSizes", pack.planetSizes],
      ["richness", pack.richness],
    ] as const) {
      if (!list.some((item) => item.weight > 0)) {
        ctx.addIssue({ code: "custom", path: [field], message: "needs at least one positive weight" });
      }
    }
    if (!Object.values(pack.bodyKindWeights).some((w) => w > 0)) {
      ctx.addIssue({ code: "custom", path: ["bodyKindWeights"], message: "needs at least one positive weight" });
    }
  });

export type ContentPack = z.infer<typeof ContentPackSchema>;

export class ContentError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Invalid content pack:\n${issues.map((i) => `  - ${i}`).join("\n")}`);
    this.name = "ContentError";
  }
}

/** Validate raw pack data (parsed JSON). Throws ContentError listing every problem. */
export function loadContentPack(raw: unknown): ContentPack {
  const result = ContentPackSchema.safeParse(raw);
  if (!result.success) {
    throw new ContentError(result.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`));
  }
  return result.data;
}

/** Problems with a pack's factions: unknown ids, bad sprites, the wrong number of rank names. */
export function factionIssues(pack: {
  factions: Record<string, FactionData>;
  species: { id: string }[];
  hulls: { id: string }[];
  startingDesigns: { id: string }[];
  aiDesignNames: Record<string, string>;
  combat: { command: { officerRanks: unknown[] } };
  techs: { id: string }[];
  components: { id: string }[];
  buildings: { id: string }[];
  researchSchools: { id: string }[];
}): string[] {
  const out: string[] = [];
  const species = new Set(pack.species.map((s) => s.id));
  const hulls = new Set(pack.hulls.map((h) => h.id));
  const designs = new Set(pack.startingDesigns.map((d) => d.id));
  const homes = new Set<string>();
  for (const [id, f] of Object.entries(pack.factions)) {
    if (!species.has(id)) out.push(`unknown species "${id}"`);
    for (const hull of [...Object.keys(f.hulls), ...Object.keys(f.sprites), ...Object.keys(f.art)]) if (!hulls.has(hull)) out.push(`${id}: unknown hull "${hull}"`);
    for (const d of Object.keys(f.startingDesigns)) if (!designs.has(d)) out.push(`${id}: unknown starting design "${d}"`);
    for (const line of Object.keys(f.aiDesignNames)) if (!(line in pack.aiDesignNames)) out.push(`${id}: unknown AI design line "${line}"`);
    const known = { techs: pack.techs, components: pack.components, buildings: pack.buildings, researchSchools: pack.researchSchools, outposts: ["combat", "mining", "depot"].map((k) => ({ id: k })) };
    for (const [list, entries] of Object.entries(f.names) as [keyof typeof known, Record<string, unknown>][]) {
      for (const key of Object.keys(entries ?? {})) if (!known[list].some((x) => x.id === key)) out.push(`${id}: names.${list}.${key}: no such id`);
    }
    if (f.officerRanks && f.officerRanks.length !== pack.combat.command.officerRanks.length) out.push(`${id}: needs ${pack.combat.command.officerRanks.length} officer ranks`);
    if (f.homeworld) {
      if (homes.has(f.homeworld.system)) out.push(`${id}: homeworld system "${f.homeworld.system}" used twice`);
      homes.add(f.homeworld.system);
    }
    for (const [hull, sprite] of Object.entries(f.sprites)) {
      const width = sprite.rows[0]!.length;
      if (sprite.rows.some((r) => r.length !== width)) out.push(`${id}: sprite "${hull}" rows must all be the same width`);
      for (const ch of new Set(sprite.rows.join("").replace(/\./g, ""))) if (!sprite.palette[ch]) out.push(`${id}: sprite "${hull}" uses "${ch}" without a palette entry`);
    }
  }
  // Neighbour stars are named once: not twice in the theme, and never another faction's home system.
  const seen = new Set<string>();
  for (const [id, f] of Object.entries(pack.factions)) {
    for (const name of f.neighbours) {
      if (seen.has(name) || homes.has(name)) out.push(`${id}: neighbour star "${name}" is used elsewhere`);
      seen.add(name);
    }
  }
  return out;
}
