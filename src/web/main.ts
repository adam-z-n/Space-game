import { faction } from "../core";
import {
  knownHostileSystems,
  defensesDown,
  Game,
  MAX_AI,
  MIN_AI,
  attentionItems,
  bodyName,
  colonizeBlocker,
  colonyOnBody,
  deserializeSave,
  findColony,
  findFleet,
  fleetTroops,
  fleetShipStats,
  estimateOdds,
  fleetCanColonize,
  settlerIndex,
  fleetStrength,
  getTech,
  prospectiveMaxPop,
  turnLimit,
  empireView,
  empireEffects,
  omniscientView,
  planMove,
  scrapValue,
  serializeSave,
  OUTPOST_KINDS,
  SABOTAGE_MISSIONS,
  outpostConversionBlocker,
  outpostName,
  outpostTechOk,
  sabotageOdds,
  type ColonyId,
  type EmpireView,
  type FleetId,
  type FleetView,
  type GameEvent,
  type GameSettings,
  type SystemId,
} from "../core";
import { DEFAULT_THEME, factionPack, term, themedPack, themes } from "../content/themes";
import { onAppBackground } from "../platform/lifecycle";
import { LocalSaveStore } from "../platform/storage";
import { GalaxyMap, type MapTarget, type RoutePreview } from "./map";
import { applyTheme } from "./theme";
import { spriteIcon } from "./sprites";
import { button, h, turnsText } from "./dom";
import { colonyPanel, empirePanel, gameOverPanel, planetsPanel, queueEverywhere, researchPanel, resourceBar, type PanelContext } from "./economyPanels";
import { planetPlans, plannerLabels, plannerPanel, techTreePanel } from "./planningPanels";
import { Coach, coachCard, helpPanel } from "./help";
import { say, useFactionWords, useThemeWords } from "./words";
import { battlePanel, designerPanel, designsPanel, fleetDetail, startDraft, type ShipContext } from "./shipPanels";
import { commandLine, commandSites, commandsList, fleetCommandSection, markLabel, outpostHp, outpostMarkControl, placingText, type CommandContext } from "./commandPanels";

const AUTOSAVE = "autosave";
const APP_VERSION = __APP_VERSION__;
const ARCHIVE = import.meta.env.VITE_ARCHIVE;
// The theme (a skin over the same rules) is remembered on the device, not in the save.
const THEME_KEY = ARCHIVE ? `space4x:v${ARCHIVE}:theme` : "space4x:theme";
const RESUME_KEY = "space4x:resume";
const readStored = (storage: () => Storage, key: string): string | null => {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
};
const themeId = themes().some((t) => t.id === readStored(() => localStorage, THEME_KEY)) ? readStored(() => localStorage, THEME_KEY)! : DEFAULT_THEME;
/** The theme's pack; `pack` is it as the faction you play sees it (its own names for techs, parts, buildings). */
const basePack = themedPack(themeId);
let pack = basePack;
applyTheme(pack);
useThemeWords(themeId);
useFactionWords(basePack);
// Archived releases (served at /vX.Y/) keep their own saves, so playing an old
// version never upgrades or overwrites the save of the current one.
const store = new LocalSaveStore(ARCHIVE ? `space4x:v${ARCHIVE}:save:` : undefined);
const coach = new Coach(ARCHIVE ? `space4x:v${ARCHIVE}:coach` : "space4x:coach");
const root = document.getElementById("app")!;

// ---------- helpers ----------

function randomSeed(): string {
  const words = ["amber", "cobalt", "ember", "frost", "nova", "onyx", "quasar", "rift", "solar", "vanta", "zenith", "drift"];
  const pick = () => words[Math.floor(Math.random() * words.length)]!;
  return `${pick()}-${pick()}-${Math.floor(Math.random() * 1000)}`;
}

function download(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = h("a", { href: url, download: filename });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pickFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = h("input", { type: "file", accept: ".json,application/json" });
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      file.text().then(resolve, () => resolve(null));
    };
    input.click();
  });
}


// ---------- themes ----------

/**
 * Switch theme: remember it, save the game in progress, and reload with the new skin, picking the game up again
 * where it was. Rules are the same under every theme, so the save carries over unchanged.
 */
async function switchTheme(id: string, game?: Game): Promise<void> {
  try {
    localStorage.setItem(THEME_KEY, id);
    if (game) {
      await store.write(AUTOSAVE, serializeSave(game));
      sessionStorage.setItem(RESUME_KEY, "1");
    }
  } catch {
    // Storage unavailable: the theme lasts until the page reloads.
  }
  location.reload();
}

/** A theme picker, with its description underneath. */
function themePicker(game?: Game): HTMLElement {
  const select = h("select");
  for (const t of themes()) select.append(h("option", { value: t.id, textContent: t.name, selected: t.id === themeId }));
  const hint = h("div", { className: "hint", textContent: themes().find((t) => t.id === themeId)?.description ?? "" });
  select.onchange = () => void switchTheme(select.value, game);
  return h("label", {}, "Theme", select, hint);
}

// ---------- setup screen ----------

async function showSetup(message?: string): Promise<void> {
  pack = basePack;
  useFactionWords(basePack);
  clearFactionLook();
  root.replaceChildren();
  const saved = await store.read(AUTOSAVE);

  const seed = h("input", { value: randomSeed(), autocomplete: "off", spellcheck: false });
  const size = h("select");
  for (const g of pack.galaxySizes) size.append(h("option", { value: g.id, textContent: `${g.name} (${g.systems} systems)`, selected: g.id === "medium" }));
  const galaxyType = h("select");
  for (const t of pack.galaxyTypes) galaxyType.append(h("option", { value: t.id, textContent: t.name }));
  const galaxyTypeHint = h("div", { className: "hint" });
  const describeGalaxyType = () => (galaxyTypeHint.textContent = pack.galaxyTypes.find((t) => t.id === galaxyType.value)?.description ?? "");
  galaxyType.onchange = describeGalaxyType;
  describeGalaxyType();
  const ai = h("select");
  for (let n = MIN_AI; n <= MAX_AI; n++) ai.append(h("option", { value: String(n), textContent: `${n} rivals`, selected: n === 3 }));
  const difficulty = h("select");
  for (const d of pack.difficulties) difficulty.append(h("option", { value: d.id, textContent: d.name, selected: d.id === "normal" }));
  const difficultyHint = h("div", { className: "hint" });
  const describeDifficulty = () => (difficultyHint.textContent = pack.difficulties.find((d) => d.id === difficulty.value)?.description ?? "");
  difficulty.onchange = describeDifficulty;
  describeDifficulty();
  const victory = h("select");
  for (const m of pack.victory.modes) victory.append(h("option", { value: m.id, textContent: m.name }));
  const victoryHint = h("div", { className: "hint" });
  const describeVictory = () => (victoryHint.textContent = pack.victory.modes.find((m) => m.id === victory.value)?.description ?? "");
  victory.onchange = describeVictory;
  describeVictory();
  const error = h("p", { className: "error", textContent: message ?? "" });

  // Empire picker: one card per playable empire, showing its species, traits and a ship in its colors.
  let chosen = 0;
  const empires = h("div", { className: "empire-grid" });
  const drawEmpires = () => {
    empires.replaceChildren(
      ...pack.empires.map((e, i) => {
        const species = pack.species.find((s) => s.id === e.species)!;
        const card = button("", () => {
          chosen = i;
          drawEmpires();
        }, { className: `empire-card${i === chosen ? " on" : ""}`, ariaPressed: String(i === chosen) });
        card.append(
          spriteIcon(pack, "frigate", e.color, 3, false, e.species),
          h("div", { className: "empire-name", textContent: e.name }),
          h("div", { className: "muted small", textContent: `${species.name}: ${species.description}` }),
          ...(faction(pack, e.species).leaderTitle ? [h("div", { className: "muted small", textContent: `Led by the ${faction(pack, e.species).leaderTitle}` })] : []),
          h("div", { className: "small trait", textContent: species.traits.join(" · ") }),
          h("div", {
            className: "muted small",
            textContent:
              species.research.access === "full"
                ? "Research: every school open"
                : `Research: one school per field, two in ${[species.research.affinity, ...species.research.twoSchools].map((f) => pack.researchFields.find((x) => x.id === f)?.name ?? f).join(" and ")}; ${pack.researchFields.find((f) => f.id === species.research.affinity)?.name ?? "affinity"} +${species.research.affinityPercent}%`,
          }),
        );
        return card;
      }),
    );
  };
  drawEmpires();

  const start = button(
    "Start new game",
    () => {
      const settings: GameSettings = { seed: seed.value.trim(), galaxySize: size.value, galaxyType: galaxyType.value, aiCount: Number(ai.value), difficulty: difficulty.value, victory: victory.value, playerEmpire: chosen };
      try {
        pack = factionPack(basePack, basePack.empires[settings.playerEmpire ?? 0]!.species);
        startGame(Game.create(settings, pack));
      } catch (e) {
        error.textContent = (e as Error).message;
      }
    },
    { className: "primary" },
  );

  const importBtn = button("Import save file", async () => {
    const text = await pickFile();
    if (text) loadAndStart(text);
  });

  root.append(
    h(
      "div",
      { className: "setup" },
      h("div", { className: "title-art" }, spriteIcon(pack, "dreadnought", pack.presentation.colors.accent, 4, false, pack.empires[0]?.species)),
      h("h1", { textContent: "Space 4X" }),
      h("p", { className: "version" }, `Version ${APP_VERSION}`),
      ARCHIVE
        ? h("p", { className: "archive-note" }, "This is an archived version with its own saves. ", h("a", { href: "../", textContent: "Play the latest version" }))
        : null,
      h("p", { textContent: term(themeId, "tagline", "A turn-based space empire game.") }),
      saved ? button("Continue", () => loadAndStart(saved), { className: "primary" }) : null,
      h("h3", { textContent: "Choose your empire" }),
      empires,
      h("label", {}, "Galaxy seed", h("div", { className: "row" }, seed, button("Random", () => (seed.value = randomSeed()), { type: "button" }))),
      h("label", {}, "Galaxy size", size),
      h("label", {}, "Galaxy type", galaxyType, galaxyTypeHint),
      h("label", {}, "AI empires", ai),
      h("label", {}, "Difficulty", difficulty, difficultyHint),
      themePicker(),
      h("label", {}, "Victory", victory, victoryHint),
      start,
      importBtn,
      error,
    ),
  );
}

function loadAndStart(json: string): void {
  try {
    const probe = deserializeSave(json, basePack);
    pack = factionPack(basePack, probe.state.empires[probe.playerId]!.species);
    startGame(deserializeSave(json, pack));
  } catch (e) {
    void showSetup(`Could not load save: ${(e as Error).message}`);
  }
}

// ---------- game screen ----------

let stopAutosave: (() => void) | null = null;

interface UiState {
  selectedSystem: SystemId | null;
  selectedFleet: FleetId | null;
  /** A destination being considered for the selected fleet, waiting for confirmation. */
  preview: (RoutePreview & { destinationId: SystemId }) | null;
  report: GameEvent[] | null;
  panel: "none" | "menu" | "help" | "fleets" | "research" | "techtree" | "planner" | "planets" | "empire" | "colony" | "designs" | "designer" | "battle" | "gameover";
  /** Show the colonization planner's planet values on the map. */
  showPlanetValues: boolean;
  /** Battle shown when panel is "battle", and the replay round. */
  battleId: number | null;
  battleRound: number;
  /** Colony shown when panel is "colony". */
  colonyId: ColonyId | null;
  /** Open topic on the How to play screen. */
  helpTopic: string | null;
  contextMenu: { target: MapTarget; x: number; y: number } | null;
  revealMap: boolean;
  /** The attention item the "to do" button showed last, so the next press moves on from it. */
  lastAttention: string | null;
  /** Choosing a home system for a naval command: a new one (null) or a displaced one. */
  placing: { commandId: number | null } | null;
  /** Why the destination just tapped for the selected fleet isn't allowed. */
  moveBlocked: { fleetId: FleetId; destinationId: SystemId; reason: string } | null;
}

function startGame(game: Game): void {
  stopAutosave?.();
  root.replaceChildren();

  // Resuming mid-game shows the last turn's report; a new game starts on the home system.
  const lastReport = game.state.lastTurnEvents.some((e) => e.empireId === game.playerId) ? game.state.lastTurnEvents : null;
  const ui: UiState = {
    selectedSystem: lastReport ? null : game.state.empires[game.playerId]!.homeSystemId,
    selectedFleet: null,
    preview: null,
    helpTopic: null,
    report: lastReport,
    panel: "none",
    colonyId: null,
    battleId: null,
    battleRound: 0,
    contextMenu: null,
    revealMap: false,
    showPlanetValues: false,
    lastAttention: null,
    placing: null,
    moveBlocked: null,
  };

  // The player's faction colour heads the screens, and a new game opens with the faction's greeting.
  const playerEmpire = game.state.empires[game.playerId]!;
  document.documentElement.style.setProperty("--faction", playerEmpire.color);
  useFactionWords(pack, playerEmpire.species);
  const look = faction(pack, playerEmpire.species).ui;
  applyFactionLook(look);
  const greeting = faction(pack, playerEmpire.species).greetings.start;
  if (greeting && !lastReport && game.state.turn === 1) {
    const banner = h("div", { className: "greeting", textContent: `“${greeting}”` });
    banner.onclick = () => banner.remove();
    document.body.append(banner);
    setTimeout(() => banner.remove(), 6000);
  }

  const save = () => store.write(AUTOSAVE, serializeSave(game)).catch(() => {});
  stopAutosave = onAppBackground(() => void save());
  void save();

  let view: EmpireView = empireView(game.state, pack, game.playerId);
  const fleetView = (id: FleetId | null) => (id === null ? undefined : view.fleets.find((f) => f.id === id));
  const systemName = (id: SystemId) => view.systems[id]!.name;
  const empire = (id: number) => view.empires[id]!;

  const map = new GalaxyMap(root, pack, {
    onTap: (target) => {
      if (ui.contextMenu || ui.panel !== "none") {
        ui.contextMenu = null;
        ui.panel = "none";
        return update();
      }
      if (ui.placing && target?.kind === "system") {
        const placing = ui.placing;
        if (ctx.issue({ type: "placeCommand", empireId: game.playerId, commandId: placing.commandId, systemId: target.id })) ui.placing = null;
        return;
      }
      const selected = fleetView(ui.selectedFleet);
      if (target?.kind === "system" && selected?.own) {
        if (ui.preview?.destinationId === target.id) return confirmPreview();
        return setPreview(selected.id, target.id);
      }
      selectTarget(target);
    },
    onLongPress: (target, x, y) => {
      ui.contextMenu = { target, x, y };
      update();
    },
    onDragOrder: (fleetId, systemId, final) => {
      ui.selectedFleet = fleetId;
      ui.selectedSystem = null;
      ui.contextMenu = null;
      if (systemId === null) {
        ui.preview = null;
        return update();
      }
      setPreview(fleetId, systemId);
      if (final) confirmPreview();
    },
  });

  // Theme map furniture: the LCARS frame (Star Trek) or the navicomputer readout (Star Wars), under the HUD.
  if (pack.presentation.style === "trek" && !look.style) {
    root.append(h("div", { className: "lcars-frame", ariaHidden: "true" }, h("div", { className: "elbow" }), h("div", { className: "bar-top" }, h("span", { textContent: look.header ?? "Stellar cartography" })), h("div", { className: "bar-side" }, h("i", { textContent: "02" }), h("i", { className: "l", textContent: "47" }), h("i", { className: "b", textContent: "113" }))));
  } else if (pack.presentation.style === "trek" || pack.presentation.style === "starwars") {
    root.append(h("div", { className: "navi-readout", ariaHidden: "true", textContent: look.header ?? "NAVCOMP ▸ HYPERLANE CHART" }));
  }
  const hud = h("div", { className: "hud" });
  root.append(hud);

  const openPanel = (panel: UiState["panel"], colonyId: ColonyId | null = null) => {
    ui.panel = panel;
    ui.colonyId = colonyId;
    ui.contextMenu = null;
    update();
  };
  const ctx: PanelContext = {
    game,
    pack,
    issue: (command) => {
      const error = game.issue(command);
      if (error) alert(error);
      update();
      return error === null;
    },
    openColony: (colonyId) => openPanel("colony", colonyId),
    openResearch: () => openPanel("research"),
    openTechTree: () => openPanel("techtree"),
    openEmpire: () => openPanel("empire"),
    close: () => openPanel("none"),
    refresh: () => update(),
    newGame: () => {
      stopAutosave?.();
      void showSetup();
    },
  };
  const shipCtx: ShipContext = {
    game,
    pack,
    issue: ctx.issue,
    rerender: () => update(),
    newDesign: (base) => {
      startDraft(pack, game.state.empires[game.playerId]!, base);
      openPanel("designer");
    },
    openDesigner: () => openPanel("designer"),
    openDesigns: () => openPanel("designs"),
    close: () => openPanel("none"),
    empireName: (id) => empire(id).name,
    empireColor: (id) => empire(id).color,
    empireSpecies: (id) => empire(id).species,
    systemName: (id) => systemName(id),
    // Ships you fought were seen up close, so their hulls can be shown; defenses have no sprite.
    hullOf: (_shipId, empireId, designName) => game.state.empires[empireId]?.designs.find((d) => d.name === designName)?.hull ?? null,
  };
  const commandCtx: CommandContext = { game, pack, issue: ctx.issue, systemName: (id) => systemName(id) };
  const openBattle = (battleId: number) => {
    ui.battleId = battleId;
    ui.battleRound = 0;
    openPanel("battle");
  };

  function selectTarget(target: MapTarget | null): void {
    ui.preview = null;
    ui.moveBlocked = null;
    ui.contextMenu = null;
    ui.selectedFleet = target?.kind === "fleet" ? target.id : null;
    ui.selectedSystem = target?.kind === "system" ? target.id : null;
    if (target) ui.report = null;
    update();
  }

  function setPreview(fleetId: FleetId, destinationId: SystemId): void {
    const plan = planMove(game.state, fleetId, destinationId, pack);
    ui.preview = typeof plan === "string" ? null : { fleetId, route: plan.route, turns: plan.turns, destinationId };
    // Say why a destination is off limits (the command rules), rather than ignoring the tap.
    ui.moveBlocked = typeof plan === "string" ? { fleetId, destinationId, reason: plan } : null;
    update();
  }

  function confirmPreview(): void {
    const preview = ui.preview;
    if (!preview) return;
    const error = game.issue({ type: "moveFleet", empireId: game.playerId, fleetId: preview.fleetId, destinationId: preview.destinationId });
    if (error) alert(error);
    ui.preview = null;
    navigator.vibrate?.(8);
    update();
  }

  function setHold(fleetId: FleetId, hold: boolean): void {
    const error = game.issue({ type: "setHold", empireId: game.playerId, fleetId, hold });
    if (error) alert(error);
    update();
  }

  function focusFleet(fleetId: FleetId): void {
    const fleet = fleetView(fleetId);
    if (!fleet) return;
    selectTarget({ kind: "fleet", id: fleetId });
    map.centerOn(fleet.x, fleet.y);
  }

  /** Step through things that need a decision: research, empty queues, colony ships, idle fleets. */
  function nextAttention(): void {
    const items = attentionItems(game.state, pack, game.playerId);
    if (items.length === 0) return;
    const key = (i: (typeof items)[number]) => JSON.stringify(i);
    const last = items.findIndex((i) => key(i) === ui.lastAttention);
    const item = items[(last + 1) % items.length]!;
    ui.lastAttention = key(item);
    switch (item.type) {
      case "chooseResearch":
        return openPanel("research");
      case "emptyQueue": {
        const system = view.systems[item.systemId]!;
        map.centerOn(system.x, system.y);
        ui.selectedSystem = system.id;
        ui.selectedFleet = null;
        return openPanel("colony", item.colonyId);
      }
      case "canColonize":
      case "idleFleet":
        ui.panel = "none";
        return focusFleet(item.fleetId);
      case "placeCommand":
        return startPlacing(item.commandId);
    }
  }

  /** Pick a home system for a naval command on the map. */
  function startPlacing(commandId: number | null): void {
    ui.placing = { commandId };
    ui.panel = "none";
    ui.selectedFleet = null;
    ui.selectedSystem = null;
    ui.preview = null;
    map.fitGalaxy();
    update();
  }

  /** Planets in a system that one of the player's colony ships there could settle right now. */
  function colonizeOptions(systemId: SystemId): { fleetId: FleetId; bodyId: number; name: string; maxPop: number }[] {
    const empireState = game.state.empires[game.playerId]!;
    const ships = game.state.fleets.filter(
      (f) => f.empireId === game.playerId && f.systemId === systemId && f.progress === 0 && fleetCanColonize(pack, game.state, f),
    );
    if (ships.length === 0) return [];
    const system = game.state.galaxy.systems[systemId]!;
    return system.bodies
      .filter((b) => !colonyOnBody(game.state, b.id) && !game.state.outposts.some((o) => o.bodyId === b.id && o.empireId !== game.playerId) && colonizeBlocker(pack, empireState, b) === null)
      .flatMap((b) => {
        // A habitat ship for a gas giant, a colony ship for a planet.
        const fleet = ships.find((f) => settlerIndex(pack, game.state, f, b) >= 0);
        return fleet ? [{ fleetId: fleet.id, bodyId: b.id, name: bodyName(system, b.id), maxPop: prospectiveMaxPop(pack, empireState, b) }] : [];
      });
  }

  function colonize(fleetId: FleetId, bodyId: number): void {
    const outpost = game.state.outposts.find((o) => o.bodyId === bodyId);
    if (outpost && !confirm(`Settle here? The habitat replaces your ${outpostName(pack, outpost)}.`)) return;
    if (ctx.issue({ type: "colonize", empireId: game.playerId, fleetId, bodyId })) {
      const colony = colonyOnBody(game.state, bodyId);
      ui.selectedFleet = null;
      if (colony) {
        ui.selectedSystem = colony.systemId;
        openPanel("colony", colony.id);
      }
    }
  }

  function fleetStatus(fleet: FleetView): string {
    const pos = fleet.position;
    if (!fleet.own) {
      const where = pos.nextSystemId === null ? `at ${systemName(pos.systemId)}` : `between ${systemName(pos.systemId)} and ${systemName(pos.nextSystemId)}`;
      return fleet.seenTurn < view.turn ? `Last seen turn ${fleet.seenTurn}, ${where}` : `Sighted ${where}`;
    }
    if (fleet.route && fleet.route.length > 0) {
      const dest = fleet.route[fleet.route.length - 1]!;
      const plan = planMove(game.state, fleet.id, dest, pack);
      return `To ${systemName(dest)} · ${typeof plan === "string" ? "?" : turnsText(plan.turns)}`;
    }
    return `${fleet.holding ? "Holding" : "Idle"} at ${systemName(pos.systemId)}`;
  }

  /** A turn-report line in your faction's own voice, or the plain line when it has none. */
  const voiceLines = faction(pack, playerEmpire.species).voice;
  function voiced(key: keyof typeof voiceLines, plain: string, words: Record<string, string>): string {
    const line = voiceLines[key];
    return line ? line.replace(/\{(\w+)\}/g, (all, w: string) => words[w] ?? all).replace(/\b([Tt]he) The /g, "$1 ") : plain;
  }

  function describeEvent(e: GameEvent): string {
    switch (e.type) {
      case "fleetArrived":
        return `${fleetView(e.fleetId)?.name ?? "Fleet"} arrived at ${systemName(e.systemId)}`;
      case "systemExplored":
        return `Explored ${systemName(e.systemId)}`;
      case "fleetSighted":
        return `${empire(e.ownerId).name} fleet sighted near ${systemName(e.systemId)}`;
      case "colonySighted":
        return `Found a ${empire(e.ownerId).name} colony at ${systemName(e.systemId)}`;
      case "colonyFounded":
        return voiced("colonyFounded", `New colony at ${systemName(e.systemId)}`, { system: systemName(e.systemId) });
      case "buildingCompleted":
        return `${pack.buildings.find((b) => b.id === e.buildingId)?.name} built at ${colonyName(e.colonyId)}`;
      case "shipCompleted":
        return `${fleetView(e.fleetId)?.name ?? "Ship"} launched at ${colonyName(e.colonyId)}`;
      case "techResearched":
        return voiced("techResearched", `Researched ${getTech(pack, e.techId).name}`, { tech: getTech(pack, e.techId).name });
      case "techCaptured":
        return `Captured the secrets of ${getTech(pack, e.techId).name} from the ${empire(e.fromEmpireId).name}`;
      case "populationGrew":
        return `${colonyName(e.colonyId)} grew to ${e.population}`;
      case "starvation":
        return "Food ran out: colonies are starving";
      case "inDebt":
        return `Treasury in debt (${e.credits}): industry and research reduced`;
      case "battle":
        return voiced(e.outcome === "won" ? "battleWon" : e.outcome === "lost" ? "battleLost" : "battleDrawn", `Battle at ${systemName(e.systemId)}: ${e.outcome === "won" ? "victory" : e.outcome === "lost" ? "defeat" : "inconclusive"}`, { system: systemName(e.systemId) });
      case "outOfSupply":
        return `${fleetView(e.fleetId)?.name ?? "A fleet"} ran out of supply near ${systemName(e.systemId)}`;
      case "attrition":
        return `${e.shipsLost} ship${e.shipsLost > 1 ? "s" : ""} lost to attrition near ${systemName(e.systemId)}`;
      case "fleetIntercepted":
        return `${fleetView(e.fleetId)?.name ?? "A fleet"} was stopped by enemies at ${systemName(e.systemId)}`;
      case "blockaded":
        return `${colonyName(e.colonyId)} is blockaded: no supply or trade`;
      case "invasion": {
        const mine = e.attackerId === game.playerId;
        const name = colonyName(e.colonyId);
        const troops = `(${e.attackingTroops} troops vs ${e.defendingTroops})`;
        if (mine) return e.captured ? `${voiced("colonyCaptured", `Captured ${name}!`, { colony: name })} ${troops}` : `Invasion of ${name} repelled ${troops}`;
        return e.captured ? voiced("colonyLost", `${empire(e.attackerId).name} captured ${name}`, { colony: name, empire: empire(e.attackerId).name }) : `Repelled ${empire(e.attackerId).name}'s landing on ${name}`;
      }
      case "coalition":
        return e.active
          ? "The AI empires have united against you: you hold too much of the galaxy"
          : "The AI coalition against you has broken up";
      case "colonyDestroyed": {
        const how = e.blighted ? ", and the plague has blighted the planet" : "";
        if (e.ownerId === game.playerId) return `${e.name} was wiped out by ${empire(e.attackerId).name}'s bombardment${how}`;
        return `Our bombardment wiped out ${e.name}${how}`;
      }
      case "satelliteStrikes": {
        const losses = e.shipsLost ? `, ${e.shipsLost} ship${e.shipsLost > 1 ? "s" : ""} lost` : "";
        return e.targetEmpireId === game.playerId
          ? `Hunter-killer satellites at ${colonyName(e.colonyId)} hit our ships${losses}`
          : `Our hunter-killer satellites at ${colonyName(e.colonyId)} hit ${empire(e.targetEmpireId).name}'s ships${losses}`;
      }
      case "invasionWaiting":
        return `Troops at ${colonyName(e.colonyId)} are waiting for more: ${e.troops} of ${e.needed} needed`;
      case "defensesDown":
        return `${colonyName(e.colonyId)}'s orbital defenses are down`;
      case "mineHits":
        return `Mines hit ${e.hits} ship${e.hits > 1 ? "s" : ""} near ${systemName(e.systemId)}${e.shipsLost ? `, ${e.shipsLost} lost` : ""}`;
      case "capitalMoved":
        return `Capital moved to ${colonyName(e.colonyId)}`;
      case "fleetHalted":
        return `${fleetView(e.fleetId)?.name ?? "Group"} halted at ${systemName(e.systemId)}: enemies at ${systemName(e.blockedId)}, and only a fleet in a naval command can enter`;
      case "flagshipLost":
        return e.heldTogether
          ? `${fleetView(e.fleetId)?.name ?? "A fleet"} lost its flagship and ${e.officer} at ${systemName(e.systemId)}, but held together`
          : `${fleetView(e.fleetId)?.name ?? "A fleet"} lost its flagship and ${e.officer} at ${systemName(e.systemId)}; the fleet broke up`;
      case "commandDisplaced":
        return `A naval command lost its home at ${systemName(e.systemId)}: move it to another colony`;
      case "commandLost":
        return `${e.name} was lost with ${systemName(e.systemId)}; its fleets are now groups`;
      case "outpostLost":
        return `Lost a ${pack.outposts[e.kind].name} at ${systemName(e.systemId)}`;
      case "sabotage": {
        const what = { defenses: "orbital defenses", garrison: "garrison", buildings: "buildings" }[e.mission];
        if (e.attackerId === game.playerId) return e.success ? `Commandos struck ${colonyName(e.colonyId)}'s ${what}` : `Commandos caught at ${colonyName(e.colonyId)}: a ship was lost`;
        return e.success ? `Saboteurs struck ${colonyName(e.colonyId)}'s ${what}` : `Caught saboteurs at ${colonyName(e.colonyId)}`;
      }
      case "bombarded": {
        const lost = `${e.populationLost} population${e.buildingLost ? ` and its ${pack.buildings.find((b) => b.id === e.buildingLost)?.name}` : ""}`;
        return e.attackerId === game.playerId ? `Bombarded ${colonyName(e.colonyId)}: ${lost} lost` : `${empire(e.attackerId).name} bombarded ${colonyName(e.colonyId)}: ${lost} lost`;
      }
      case "empireEliminated":
        return e.eliminatedId === game.playerId ? "Your empire has fallen" : voiced("empireEliminated", `${empire(e.eliminatedId).name} has been eliminated`, { empire: empire(e.eliminatedId).name });
      case "gameOver":
        return e.winnerId === game.playerId ? "Victory!" : `${empire(e.winnerId).name} has won the game`;
    }
  }

  const colonyName = (id: ColonyId) => findColony(game.state, id)?.name ?? "a colony";

  /** Where tapping a report line should take the player. */
  function openEvent(e: GameEvent): void {
    switch (e.type) {
      case "techResearched":
      case "techCaptured":
        return openPanel("research");
      case "starvation":
      case "inDebt":
        return openPanel("empire");
      case "buildingCompleted":
      case "populationGrew":
        return openPanel("colony", e.colonyId);
      case "shipCompleted":
      case "fleetArrived":
        return focusFleet(e.fleetId);
      case "fleetSighted":
      case "outOfSupply":
      case "fleetIntercepted":
        if (fleetView(e.fleetId)) return focusFleet(e.fleetId);
        break;
      case "battle":
        return openBattle(e.battleId);
      case "empireEliminated":
      case "coalition":
        return openPanel("empire");
      case "gameOver":
        return openPanel("gameover");
    }
    const system = view.systems[e.systemId]!;
    selectTarget({ kind: "system", id: system.id });
    map.centerOn(system.x, system.y);
  }

  // ---------- HUD pieces ----------

  function topBar(): HTMLElement {
    const me = empire(game.playerId);
    const explored = game.state.empires[game.playerId]!.explored.length;
    const bar = h(
      "div",
      { className: "topbar-row" },
      h(
        "div",
        { className: "title" },
        `Turn ${view.turn}${turnLimit(game.state, pack) === null ? "" : `/${turnLimit(game.state, pack)}`}`,
        h("small", {}, h("span", { className: "swatch", style: `background:${me.color}` }), `${me.name} · ${explored}/${view.systems.length} explored`),
      ),
      button("Fleets", () => openPanel(ui.panel === "fleets" ? "none" : "fleets")),
      button("⤢", () => map.fitGalaxy(), { ariaLabel: "Show whole galaxy" }),
      button("☰", () => openPanel(ui.panel === "menu" ? "none" : "menu"), { ariaLabel: "Menu" }),
    );
    return h("div", { className: "topbar" }, bar, resourceBar(ctx));
  }

  /** Close panels and show a system on the map. */
  function locateSystem(systemId: SystemId): void {
    const system = view.systems[systemId]!;
    ui.panel = "none";
    selectTarget({ kind: "system", id: systemId });
    map.centerOn(system.x, system.y);
  }

  function menuPanel(): HTMLElement {
    return h(
      "div",
      { className: "menu" },
      button("Ship designs", () => openPanel("designs")),
      button("How to play", () => openPanel("help")),
      button("Planets", () => openPanel("planets")),
      button("Colonization planner", () => openPanel("planner")),
      themePicker(game),
      button(coach.enabled ? "Turn tips off" : "Turn tips on (from the start)", () => {
        coach.setEnabled(!coach.enabled);
        openPanel("none");
      }),
      button("Export save file", () => download(`space4x-turn${game.state.turn}.json`, serializeSave(game))),
      button(ui.revealMap ? "Hide map (debug)" : "Reveal map (debug)", () => {
        ui.revealMap = !ui.revealMap;
        ui.panel = "none";
        update();
      }),
      button("New game…", () => {
        if (confirm("Start a new game? The current game will be replaced.")) {
          stopAutosave?.();
          void showSetup();
        }
      }),
      h("div", { className: "debug-note", textContent: `Version ${APP_VERSION}${ARCHIVE ? " (archived)" : ""} · seed ${game.state.settings.seed}` }),
    );
  }

  function fleetsPanel(): HTMLElement {
    const list = h("ul");
    for (const fleet of view.fleets.filter((f) => f.own)) {
      const dry = fleet.supply === 0 ? " ⚠" : "";
      const row = h("li", { className: "tappable" }, h("span", { textContent: `${fleet.name}${fleet.ships > 1 ? ` (${fleet.ships})` : ""}${dry}` }), h("span", { textContent: fleetStatus(fleet) }));
      row.onclick = () => {
        ui.panel = "none";
        focusFleet(fleet.id);
      };
      list.append(row);
    }
    const rivals = view.fleets.filter((f) => !f.own);
    if (rivals.length > 0) {
      list.append(h("li", { className: "section" }, h("span", { textContent: "Known rival fleets" })));
      for (const fleet of rivals) {
        const row = h(
          "li",
          { className: "tappable" },
          h("span", {}, h("span", { className: "swatch", style: `background:${empire(fleet.empireId).color}` }), `${fleet.name} (${fleet.ships}${fleet.armed ? ` · str ${fleet.strength}` : ""})`),
          h("span", { textContent: fleetStatus(fleet) }),
        );
        row.onclick = () => {
          ui.panel = "none";
          focusFleet(fleet.id);
        };
        list.append(row);
      }
    }
    return h(
      "div",
      { className: "sheet panel" },
      h("h2", {}, "Fleets", button("✕", () => ((ui.panel = "none"), update()), { ariaLabel: "Close" })),
      button("Ship designs", () => openPanel("designs")),
      commandsList(commandCtx, locateSystem, startPlacing),
      list,
    );
  }

  function contextMenu(): HTMLElement | null {
    const menu = ui.contextMenu;
    if (!menu) return null;
    const close = () => (ui.contextMenu = null);
    const items: HTMLButtonElement[] = [];
    const selected = fleetView(ui.selectedFleet);

    if (menu.target.kind === "system") {
      const id = menu.target.id;
      items.push(button("Details", () => selectTarget({ kind: "system", id })));
      if (selected?.own) {
        items.push(
          button(`Send ${selected.name} here`, () => {
            close();
            setPreview(selected.id, id);
            confirmPreview();
          }),
        );
      }
      items.push(button("Center here", () => (close(), map.centerOn(view.systems[id]!.x, view.systems[id]!.y), update())));
    } else {
      const fleet = fleetView(menu.target.id);
      if (fleet?.own) {
        items.push(button("Set destination", () => selectTarget({ kind: "fleet", id: fleet.id })));
        if (fleet.route?.length === 0) {
          items.push(button(fleet.holding ? "Stop holding" : "Hold here", () => (close(), setHold(fleet.id, !fleet.holding))));
        } else {
          items.push(button("Stop at next system", () => (close(), setPreview(fleet.id, fleet.route![0]!), confirmPreview())));
        }
      } else if (fleet) {
        items.push(button("Details", () => selectTarget({ kind: "fleet", id: fleet.id })));
      }
      if (fleet) items.push(button("Center here", () => (close(), map.centerOn(fleet.x, fleet.y), update())));
    }

    const width = 220;
    const left = Math.min(Math.max(menu.x - width / 2, 8), window.innerWidth - width - 8);
    const top = Math.min(menu.y + 16, window.innerHeight - 60 * items.length - 16);
    return h("div", { className: "menu context", style: `left:${left}px;top:${top}px;width:${width}px` }, ...items);
  }

  function previewBar(): HTMLElement | null {
    if (ui.placing) {
      return h(
        "div",
        { className: "sheet confirm" },
        h("div", { className: "small", textContent: placingText(commandCtx, ui.placing.commandId) }),
        h("div", { className: "row" }, button("Later", () => ((ui.placing = null), update()))),
      );
    }
    const blocked = ui.moveBlocked;
    if (blocked && !ui.preview) {
      return h(
        "div",
        { className: "sheet confirm" },
        h("div", { className: "confirm-text", textContent: `${fleetView(blocked.fleetId)?.name ?? "Fleet"} can't go to ${systemName(blocked.destinationId)}` }),
        h("div", { className: "warn-text small", textContent: capitalize(blocked.reason) + "." }),
        h("div", { className: "row" }, button("OK", () => ((ui.moveBlocked = null), update()))),
      );
    }
    const preview = ui.preview;
    if (!preview) return null;
    const fleet = fleetView(preview.fleetId);
    const text = preview.route.length === 0 ? `${fleet?.name}: stay at ${systemName(preview.destinationId)}` : `${fleet?.name} → ${systemName(preview.destinationId)} · ${turnsText(preview.turns)}`;
    const own = findFleet(game.state, preview.fleetId);
    const odds = own && preview.route.length > 0 ? estimateOdds(view, fleetStrength(pack, game.state, own), preview.route) : null;
    const oddsLine = odds ? oddsText(odds, own ? fleetStrength(pack, game.state, own) : 0) : null;
    return h(
      "div",
      { className: "sheet confirm" },
      h("div", { className: "confirm-text", textContent: text }),
      oddsLine,
      h("div", { className: "row" }, button("Cancel", () => ((ui.preview = null), update())), button("Confirm", confirmPreview, { className: "primary" })),
    );
  }

  function oddsText(odds: ReturnType<typeof estimateOdds>, ownStrength: number): HTMLElement {
    const parts: string[] = [];
    const age = odds.intelAge ? ` (intel ${odds.intelAge} turn${odds.intelAge > 1 ? "s" : ""} old)` : "";
    switch (odds.verdict) {
      case "unopposed":
        parts.push("No enemy warships seen there.");
        break;
      case "unknown":
        parts.push("Outside sensor range: no current intel.");
        break;
      default:
        parts.push(`Odds ${odds.verdict}: your strength ${ownStrength} vs ~${odds.enemyStrength}${age}.`);
    }
    if (odds.blockedAt.length) parts.push(`Enemy warships at ${odds.blockedAt.map(systemName).join(", ")} will stop you on the way.`);
    const cls = odds.verdict === "unfavorable" || odds.blockedAt.length ? "warn-text small" : "muted small";
    return h("div", { className: cls, textContent: parts.join(" ") });
  }

  /** Invade buttons for a troop-carrying fleet at, or heading to, a known rival colony. */
  /** Bombard controls for a fleet with bomb bays at (or heading for) a rival colony. */
  function bombardControls(fleet: FleetView): HTMLElement | null {
    const real = findFleet(game.state, fleet.id);
    if (!real) return null;
    const stats = fleetShipStats(pack, game.state, real);
    const power = stats.reduce((n, s) => n + s.bombard, 0);
    if (power === 0) return null;
    const where = real.route.length > 0 ? real.route[real.route.length - 1]! : real.systemId;
    const targets = view.systems[where]!.colonies.filter((c) => !c.own);
    if (targets.length === 0) return null;
    const box = h("div", { className: "column" }, h("div", { className: "small", textContent: `Bombs: ${power} damage a turn` }));
    const pending = targets.find((c) => c.colonyId === real.bombardColonyId);
    if (pending) {
      box.append(
        h("div", { className: "warn-text small", textContent: `Bombarding ${pending.name} each turn its orbital defenses are down.` }),
        button("Stop bombardment", () => ctx.issue({ type: "bombard", empireId: game.playerId, fleetId: real.id, colonyId: null })),
      );
    } else {
      for (const c of targets) box.append(button(`Bombard ${c.name}`, () => ctx.issue({ type: "bombard", empireId: game.playerId, fleetId: real.id, colonyId: c.colonyId })));
    }
    return box;
  }

  /** Commando raids for a fleet carrying special forces at (or heading for) a rival colony. */
  function sabotageControls(fleet: FleetView): HTMLElement | null {
    const real = findFleet(game.state, fleet.id);
    if (!real) return null;
    const stats = fleetShipStats(pack, game.state, real);
    const commandos = stats.reduce((n, s) => n + s.commandos, 0);
    if (commandos === 0) return null;
    const cloaked = stats.every((s) => s.stealth);
    const where = real.route.length > 0 ? real.route[real.route.length - 1]! : real.systemId;
    const targets = view.systems[where]!.colonies.filter((c) => !c.own);
    const box = h(
      "div",
      { className: "column" },
      h("div", { className: "small", textContent: `${commandos} commando team${commandos > 1 ? "s" : ""}${cloaked ? " · cloaked: hard to see, slips past blockades" : ""}` }),
    );
    const labels = { defenses: "defenses", garrison: "garrison", buildings: "a building" } as const;
    const pending = real.sabotage ? targets.find((c) => c.colonyId === real.sabotage!.colonyId) : undefined;
    if (pending && real.sabotage) {
      box.append(
        h("div", { className: "warn-text small", textContent: `Sabotaging ${pending.name}'s ${labels[real.sabotage.mission]} each turn in orbit.` }),
        button("Call off", () => ctx.issue({ type: "sabotage", empireId: game.playerId, fleetId: real.id, colonyId: null, mission: "defenses" })),
      );
      return box;
    }
    for (const c of targets) {
      // Odds from the defenders the player last saw.
      const odds = sabotageOdds(commandos, c.troops, empireEffects(pack, game.state.empires[game.playerId]!).sabotagePercent);
      for (const mission of SABOTAGE_MISSIONS) {
        box.append(button(`Sabotage ${c.name}: ${labels[mission]} (~${odds}%)`, () => ctx.issue({ type: "sabotage", empireId: game.playerId, fleetId: real.id, colonyId: c.colonyId, mission })));
      }
    }
    return targets.length > 0 || cloaked ? box : null;
  }

  function invasionControls(fleet: FleetView): HTMLElement | null {
    const real = findFleet(game.state, fleet.id);
    if (!real) return null;
    const troops = fleetTroops(game.state, pack, real);
    if (troops === 0) return null;
    const where = real.route.length > 0 ? real.route[real.route.length - 1]! : real.systemId;
    const targets = view.systems[where]!.colonies.filter((c) => !c.own);
    const box = h("div", { className: "column" }, h("div", { className: "small", textContent: `Carrying ${troops} ground troops` }));
    const pending = targets.find((c) => c.colonyId === real.invadeColonyId);
    const margin = pack.combat.invasionMarginPercent;
    if (pending) {
      // Other fleets of ours ordered against the same colony land together.
      const committed = game.state.fleets
        .filter((f) => f.empireId === game.playerId && f.invadeColonyId === pending.colonyId && f.systemId === real.systemId && f.progress === 0)
        .reduce((n, f) => n + fleetTroops(game.state, pack, f), 0);
      const needed = Math.ceil((pending.troops * margin) / 100);
      // In orbit the colony is in plain sight, so its real defenses can be shown.
      const colonyNow = game.state.colonies.find((c) => c.id === pending.colonyId);
      const guarded = real.progress === 0 && real.systemId === where && !!colonyNow && !defensesDown(game.state, pack, colonyNow);
      const text = guarded
        ? `Orbital defenses of ${pending.name} are up: warships must knock them out before the troops can land.`
        : real.invadeAllOut
        ? `All-out: every troop ship lands on ${pending.name} once its orbital defenses are down (defenders ~${pending.troops}).`
        : `Will land the troops needed on ${pending.name} (~${needed} for ~${pending.troops} defenders) once its orbital defenses are down; spare transports stay in orbit.` +
          (real.progress === 0 && real.systemId === where && committed < needed ? ` Waiting: ${committed} of ~${needed} troops here.` : "");
      box.append(h("div", { className: "warn-text small", textContent: text }));
      if (!real.invadeAllOut) {
        box.append(button("Land everything now (all-out)", () => ctx.issue({ type: "invade", empireId: game.playerId, fleetId: real.id, colonyId: pending.colonyId, allOut: true })));
      }
      box.append(button("Cancel invasion", () => ctx.issue({ type: "invade", empireId: game.playerId, fleetId: real.id, colonyId: null })));
    } else {
      for (const c of targets) {
        const needed = Math.ceil((c.troops * margin) / 100);
        const odds = troops >= needed ? "enough" : troops > c.troops ? "close: waits for more, or go all-out" : "too few: waits for more, or go all-out";
        box.append(button(`Invade ${c.name} · ${troops} vs ~${c.troops} (${odds})`, () => ctx.issue({ type: "invade", empireId: game.playerId, fleetId: real.id, colonyId: c.colonyId }), { className: "primary" }));
        if (troops < needed) box.append(button(`All-out on ${c.name}: land all ${troops} now`, () => ctx.issue({ type: "invade", empireId: game.playerId, fleetId: real.id, colonyId: c.colonyId, allOut: true })));
      }
    }
    return box;
  }

  function fleetSheet(): HTMLElement | null {
    const fleet = fleetView(ui.selectedFleet);
    if (!fleet) return null;
    const owner = empire(fleet.empireId);
    const actions = h("div", { className: "row" });
    if (fleet.own) {
      if (fleet.route?.length === 0) actions.append(button(fleet.holding ? "Stop holding" : "Hold", () => setHold(fleet.id, !fleet.holding)));
      actions.append(button("Deselect", () => selectTarget(null)));
      actions.append(
        button("Rename", () => {
          const name = prompt("Fleet name", fleet.name);
          if (name !== null && name.trim() && name.trim() !== fleet.name) ctx.issue({ type: "renameFleet", empireId: game.playerId, fleetId: fleet.id, name: name.trim() });
        }),
      );
      actions.append(
        button("Disband", () => {
          const refund = scrapValue(game.state, pack, findFleet(game.state, fleet.id)!);
          const refundText = refund > 0 ? say(`You get ${refund} credits back for the parts.`) : "Outside supply, nothing can be salvaged.";
          if (confirm(`Scrap ${fleet.name}? Its upkeep stops. ${refundText}`)) {
            ctx.issue({ type: "disbandFleet", empireId: game.playerId, fleetId: fleet.id });
            selectTarget(null);
          }
        }, { className: "danger" }),
      );
    }
    const settle = fleet.own && fleet.position.progress === 0 ? colonizeOptions(fleet.position.systemId).filter((o) => o.fleetId === fleet.id) : [];
    const settleRow = settle.length
      ? h("div", { className: "column" }, ...settle.map((o) => button(`Colonize ${o.name} · max pop ${o.maxPop}`, () => colonize(o.fleetId, o.bodyId), { className: "primary" })))
      : null;
    const invasion = fleet.own ? invasionControls(fleet) : null;
    const bombing = fleet.own ? bombardControls(fleet) : null;
    const commandos = fleet.own ? sabotageControls(fleet) : null;
    const intel = fleet.own ? null : h("div", { className: "muted small", textContent: `${fleet.ships} ship${fleet.ships > 1 ? "s" : ""}${fleet.armed ? ` · strength ~${fleet.strength}` : " · unarmed"}` });
    return h(
      "div",
      { className: "sheet" },
      h("h2", {}, h("span", {}, h("span", { className: "swatch", style: `background:${owner.color}` }), fleet.name), button("✕", () => selectTarget(null), { ariaLabel: "Close" })),
      h("div", { className: "sub", textContent: `${owner.name} · ${fleetStatus(fleet)}` }),
      intel,
      fleet.own ? fleetCommandSection(commandCtx, fleet.id) : null,
      settleRow,
      invasion,
      bombing,
      commandos,
      fleet.own ? fleetDetail(shipCtx, fleet.id) : null,
      fleet.own ? h("div", { className: "hint", textContent: "Tap a star to set a destination, or drag from the fleet." }) : null,
      fleet.own ? actions : null,
    );
  }

  /**
   * Buttons for building outposts on a body with an own outpost ship stopped in its system, or converting
   * the player's own outpost or gas giant habitat there to another kind.
   */
  function outpostBuilders(systemId: SystemId, bodyId: number): HTMLElement[] {
    const body = game.state.galaxy.systems[systemId]!.bodies.find((b) => b.id === bodyId);
    if (!body || body.kind === "planet") return [];
    const builder = game.state.fleets.find(
      (f) => f.empireId === game.playerId && f.systemId === systemId && f.progress === 0 && fleetShipStats(pack, game.state, f).some((s) => s.outpost),
    );
    if (!builder) return [];
    const me = game.state.empires[game.playerId]!;
    const outpost = game.state.outposts.find((o) => o.bodyId === bodyId && o.empireId === game.playerId);
    const colony = game.state.colonies.find((c) => c.bodyId === bodyId && c.empireId === game.playerId);
    return OUTPOST_KINDS.filter((kind) => outpostConversionBlocker(game.state, pack, me, body, kind) === null).map((kind) => {
      const name = pack.outposts[kind].name;
      const build = () => ctx.issue({ type: "buildOutpost", empireId: game.playerId, fleetId: builder.id, bodyId, kind });
      if (!outpost && !colony) return button(`Build ${name}`, build, { className: "primary small-button", title: pack.outposts[kind].description });
      const lost = colony
        ? `${colony.name} is abandoned and its ${colony.population} people are lost.`
        : outpost!.depot || outpost!.mark > 0
          ? `The ${[outpost!.depot ? "depot" : "", outpost!.mark > 0 ? "mark upgrades" : ""].filter(Boolean).join(" and ")} will be lost.`
          : "";
      return button(`Convert to ${name}`, () => {
        if (confirm(`Use the outpost ship to make this a ${name}? ${lost}`.trim())) build();
      }, { className: "small-button", title: pack.outposts[kind].description });
    });
  }

  function systemSheet(): HTMLElement | null {
    if (ui.selectedSystem === null) return null;
    const system = view.systems[ui.selectedSystem]!;
    const star = pack.starTypes.find((t) => t.id === system.starType);
    const capitalOf = system.colonies.find((c) => c.capital);
    const settle = new Map(colonizeOptions(system.id).map((o) => [o.bodyId, o]));
    const baseHere = game.state.empires[game.playerId]!.navalCommands.find((c) => c.homeSystemId === system.id);

    const bodies = h("ul");
    if (!system.bodies) {
      bodies.append(h("li", {}, h("span", { className: "muted", textContent: "Unexplored. Send a fleet to survey it." })));
    } else if (system.bodies.length === 0) {
      bodies.append(h("li", {}, h("span", { textContent: "No bodies" })));
    } else {
      for (const body of system.bodies) {
        const colony = system.colonies.find((c) => c.bodyId === body.id);
        let label: string;
        let detail: HTMLElement;
        if (body.kind === "planet") {
          const type = pack.planetTypes.find((t) => t.id === body.planetType);
          const size = pack.planetSizes.find((t) => t.id === body.size);
          const rich = pack.richness.find((t) => t.id === body.richness);
          label = `${size?.name} ${type?.name}`;
          detail = h("span", { textContent: `${rich?.name} · hab ${type?.habitability}` });
        } else {
          label = { asteroids: "Asteroid field", gasGiant: "Gas giant", anomaly: "Anomaly" }[body.kind];
          detail = h("span", { textContent: "" });
        }
        const row = h("li", {}, h("span", {}, label));
        if (colony) {
          const owner = empire(colony.empireId);
          const stale = !colony.own && colony.seenTurn < view.turn ? ` (turn ${colony.seenTurn})` : "";
          row.firstChild!.appendChild(
            h("div", { className: "small" }, h("span", { className: "swatch", style: `background:${owner.color}` }), `${colony.capital ? "★ " : ""}${colony.name} · pop ${colony.population}${stale}`),
          );
          row.firstChild!.appendChild(
            h("div", { className: "muted small", textContent: `${colony.defenseHp > 0 ? `defenses ${colony.defenseHp} hp` : "defenses down"} · ~${colony.troops} troops${colony.blockaded ? " · blockaded" : ""}` }),
          );
          if (colony.own) {
            row.className = "tappable";
            row.onclick = () => openPanel("colony", colony.colonyId);
            detail = h("span", { textContent: "Manage ›" });
          }
        }
        const outpost = system.outposts.find((o) => o.bodyId === body.id);
        if (outpost) {
          const real = game.state.outposts.find((o) => o.id === outpost.id);
          const name = (real ? outpostName(pack, real) : pack.outposts[outpost.kind].name) + markLabel(outpost.mark);
          const hp = outpost.own ? outpostHp(game, pack, outpost.id) : `${outpost.defenseHp} hp`;
          row.firstChild!.appendChild(
            h("div", { className: "small" }, h("span", { className: "swatch", style: `background:${empire(outpost.empireId).color}` }), `${name}${outpost.kind === "combat" ? ` · ${hp}` : ""}`),
          );
          const upgrades: HTMLElement[] = [];
          if (outpost.own && outpost.kind === "combat" && !outpost.depot && outpostTechOk(pack, game.state.empires[game.playerId]!, "depot")) {
            upgrades.push(button(`Make depot · ${pack.outposts.depot.cost} ¢`, () => ctx.issue({ type: "upgradeOutpost", empireId: game.playerId, outpostId: outpost.id }), { className: "small-button", title: pack.outposts.depot.description }));
          }
          const mark = outpost.own ? outpostMarkControl(commandCtx, outpost.id) : null;
          if (mark) upgrades.push(mark);
          if (upgrades.length > 0) detail = h("span", { className: "column" }, ...upgrades);
        }
        const builders = outpostBuilders(system.id, body.id);
        const option = settle.get(body.id);
        const actions = [
          ...(option ? [button(`Colonize · max ${option.maxPop}`, () => colonize(option.fleetId, option.bodyId), { className: "primary small-button" })] : []),
          ...builders,
        ];
        // Own outposts and colonies keep their usual controls next to any conversion buttons.
        const keep = outpost?.own || colony?.own;
        row.append(actions.length ? h("span", { className: "column" }, ...actions, ...(keep ? [detail] : [])) : detail);
        bodies.append(row);
      }
    }

    const here = view.fleets.filter((f) => f.position.systemId === system.id && f.position.progress === 0);
    const fleets = h("ul");
    for (const fleet of here) {
      const row = h(
        "li",
        { className: "tappable" },
        h("span", {}, h("span", { className: "swatch", style: `background:${empire(fleet.empireId).color}` }), fleet.name),
        h("span", { textContent: fleet.own ? fleetStatus(fleet).split(" at ")[0]! : fleet.seenTurn < view.turn ? `seen turn ${fleet.seenTurn}` : empire(fleet.empireId).name }),
      );
      row.onclick = () => selectTarget({ kind: "fleet", id: fleet.id });
      fleets.append(row);
    }

    return h(
      "div",
      { className: "sheet" },
      h("h2", {}, system.name, button("✕", () => selectTarget(null), { ariaLabel: "Close" })),
      h("div", { className: "sub", textContent: `${star?.name ?? system.starType}${capitalOf ? ` · ${empire(capitalOf.empireId).name} capital` : ""}` }),
      baseHere ? h("div", { className: "small", textContent: `⚑ ${commandLine(commandCtx, baseHere)}` }) : null,
      bodies,
      here.length ? h("div", { className: "sub", style: "margin-top:10px", textContent: "Fleets" }) : null,
      here.length ? fleets : null,
    );
  }

  function reportSheet(): HTMLElement | null {
    if (!ui.report) return null;
    const mine = ui.report.filter((e) => e.empireId === game.playerId);
    // Growth is frequent: fold it into one line when several colonies grew.
    const grew = mine.filter((e) => e.type === "populationGrew");
    const shown = grew.length > 2 ? mine.filter((e) => e.type !== "populationGrew") : mine;
    const list = h("ul");
    for (const e of shown) {
      const row = h("li", { className: "tappable" }, h("span", { textContent: describeEvent(e) }));
      row.onclick = () => openEvent(e);
      list.append(row);
      // A tech that unlocks a building: offer to queue it at every colony in one tap.
      if (e.type === "techResearched") {
        for (const offer of queueEverywhere(ctx, e.techId)) list.append(h("li", {}, offer));
      }
    }
    if (grew.length > 2) {
      const row = h("li", { className: "tappable" }, h("span", { textContent: `${grew.length} colonies grew` }));
      row.onclick = () => openPanel("empire");
      list.append(row);
    }
    if (mine.length === 0) list.append(h("li", {}, h("span", { className: "muted", textContent: "Nothing to report." })));
    return h("div", { className: "sheet" }, h("h2", {}, `Turn ${view.turn - 1} report`, button("✕", () => ((ui.report = null), update()), { ariaLabel: "Close report" })), list);
  }

  function bottomBar(): HTMLElement {
    const todo = attentionItems(game.state, pack, game.playerId).length;
    const actions = h(
      "div",
      { className: "actions" },
      button("Undo", () => {
        game.undo();
        ui.preview = null;
        update();
      }, { disabled: !game.canUndo }),
      todo > 0 ? button(`${todo} to do ›`, nextAttention, { className: "attention", title: "Research, build queues and fleets waiting for orders" }) : null,
      game.state.outcome
        ? button("Results", () => openPanel("gameover"), { className: "primary" })
        : button("End turn", () => {
        ui.report = game.endTurn();
        ui.selectedSystem = null;
        ui.selectedFleet = null;
        ui.preview = null;
        ui.lastAttention = null;
        ui.panel = game.state.outcome ? "gameover" : "none";
        void save();
        update();
      }, { className: "primary" }),
    );
    // First-game tips sit above the bottom sheet while no full panel is open.
    const tip =
      ui.panel === "none" && !ui.preview
        ? coachCard(coach, game, (id) => {
            ui.helpTopic = id;
            openPanel("help");
          }, update)
        : null;
    // A full panel replaces the bottom sheet; the preview bar always shows.
    const sheet = previewBar() ?? (ui.panel === "none" || ui.panel === "menu" ? (fleetSheet() ?? systemSheet() ?? reportSheet()) : null);
    return h("div", { className: "bottombar" }, tip, sheet, actions);
  }

  function battleView(): HTMLElement | null {
    const report = view.battles.find((b) => b.id === ui.battleId);
    if (!report) return null;
    return battlePanel(shipCtx, report, ui.battleRound, (round) => {
      ui.battleRound = round;
      update();
    });
  }

  /** Charted systems the fleet can't be ordered to now, under the command rules (cached per state). */
  let blockedCache: { state: unknown; fleetId: FleetId; set: Set<SystemId> } | null = null;
  function unreachable(fleetId: FleetId): Set<SystemId> {
    if (blockedCache && blockedCache.state === game.state && blockedCache.fleetId === fleetId) return blockedCache.set;
    const hostile = knownHostileSystems(game.state, pack, game.playerId);
    const set = new Set<SystemId>();
    for (const system of view.systems) {
      if (system.charted && typeof planMove(game.state, fleetId, system.id, pack, hostile) === "string") set.add(system.id);
    }
    blockedCache = { state: game.state, fleetId, set };
    return set;
  }

  function update(): void {
    view = ui.revealMap ? omniscientView(game.state, pack, game.playerId) : empireView(game.state, pack, game.playerId);
    if (ui.selectedFleet !== null && !fleetView(ui.selectedFleet)) ui.selectedFleet = null;
    const annotations = ui.showPlanetValues ? plannerLabels(planetPlans(game.state, pack, view, game.state.empires[game.playerId]!), pack) : undefined;
    const selectedOwn = fleetView(ui.selectedFleet)?.own === true;
    map.setScene({
      view,
      selectedSystem: ui.selectedSystem,
      selectedFleet: ui.selectedFleet,
      preview: ui.preview,
      showSupply: selectedOwn,
      annotations,
      blocked: selectedOwn && ui.selectedFleet !== null ? unreachable(ui.selectedFleet) : undefined,
      commandSites: ui.placing ? new Set(commandSites(game)) : undefined,
    });
    const panel =
      ui.panel === "menu"
        ? menuPanel()
        : ui.panel === "fleets"
          ? fleetsPanel()
          : ui.panel === "research"
            ? researchPanel(ctx)
            : ui.panel === "techtree"
              ? techTreePanel(ctx)
              : ui.panel === "planner"
                ? plannerPanel(ctx, view, locateSystem, ui.showPlanetValues, () => {
                    ui.showPlanetValues = !ui.showPlanetValues;
                    update();
                  })
            : ui.panel === "planets"
              ? planetsPanel(ctx)
            : ui.panel === "help"
              ? helpPanel(ui.helpTopic, (id) => {
                  ui.helpTopic = id;
                  update();
                }, () => openPanel("none"))
            : ui.panel === "empire"
              ? empirePanel(ctx)
              : ui.panel === "colony" && ui.colonyId !== null
                ? colonyPanel(ctx, ui.colonyId)
                : ui.panel === "designs"
                  ? designsPanel(shipCtx)
                  : ui.panel === "designer"
                    ? designerPanel(shipCtx)
                    : ui.panel === "battle"
                      ? battleView()
                      : ui.panel === "gameover"
                        ? gameOverPanel(ctx)
                        : null;
    const overlays = [panel, contextMenu()].filter((x): x is HTMLElement => x !== null);
    // Redrawing replaces every element; keep scrolled lists where they were while the same screen is open.
    const screen = `${ui.panel}:${ui.colonyId}:${ui.selectedFleet}:${ui.selectedSystem}`;
    const scrolled = screen === lastScreen ? scrollPositions(hud) : [];
    hud.replaceChildren(topBar(), bottomBar(), ...overlays);
    restoreScroll(hud, scrolled);
    lastScreen = screen;
  }
  let lastScreen = "";

  update();
  const home = view.systems[game.state.empires[game.playerId]!.homeSystemId]!;
  map.centerOn(home.x, home.y);
}

/** Scroll offsets of every scrolled element under `root`, keyed by its child-index path. */
function scrollPositions(root: Element): { path: number[]; top: number; left: number }[] {
  const out: { path: number[]; top: number; left: number }[] = [];
  const walk = (el: Element, path: number[]) => {
    if (el.scrollTop > 0 || el.scrollLeft > 0) out.push({ path, top: el.scrollTop, left: el.scrollLeft });
    Array.from(el.children).forEach((child, i) => walk(child, [...path, i]));
  };
  walk(root, []);
  return out;
}

function restoreScroll(root: Element, positions: { path: number[]; top: number; left: number }[]): void {
  for (const { path, top, left } of positions) {
    let el: Element | undefined = root;
    for (const i of path) el = el?.children[i];
    if (!el) continue;
    el.scrollTop = top;
    el.scrollLeft = left;
  }
}

// After a theme switch mid-game, pick the game up again; otherwise start at the setup screen.
if (readStored(() => sessionStorage, RESUME_KEY)) {
  try {
    sessionStorage.removeItem(RESUME_KEY);
  } catch {
    // ignore
  }
  void store.read(AUTOSAVE).then((saved) => (saved ? loadAndStart(saved) : showSetup()));
} else {
  void showSetup();
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Your faction's own screens: its palette as CSS variables (LCARS bars, Star Wars screen colour) and, for the
 * factions with a fully custom interface, `data-faction` on the page for their CSS.
 */
function applyFactionLook(look: ReturnType<typeof faction>["ui"]): void {
  clearFactionLook();
  const root = document.documentElement;
  for (const key of ["c1", "c2", "c3", "ph", "text", "muted", "accent", "warn"] as const) {
    const value = look.palette[key];
    if (value) root.style.setProperty(`--${key}`, value);
  }
  if (look.style) root.dataset.faction = look.style;
}

function clearFactionLook(): void {
  const root = document.documentElement;
  root.style.removeProperty("--faction");
  for (const key of ["c1", "c2", "c3", "ph"]) root.style.removeProperty(`--${key}`);
  // The theme's own text, muted, accent and warning colours come back (a custom faction may have replaced them).
  applyTheme(pack);
  delete root.dataset.faction;
}
