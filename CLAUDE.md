# Notes for Claude

Working memory for Claude Code sessions on this repo. Read this first; the README, `docs/GAME_DESIGN.md`,
`docs/ROADMAP.md` and `CHANGELOG.md` hold the details.

## The project

A turn-based 4X space strategy game for phones, built web-first in TypeScript (Vite) and served from GitHub Pages.
Capacitor wrapping for the app stores comes later. The simulation lives in `src/core` (deterministic, plain-JSON
state, all changes through commands); the rules data lives in `content/default/pack.json` (validated by zod in
`src/content/schema.ts`); the UI is plain DOM in `src/web`.

## Where things stand

- **Released:** v1.0.0, v1.3.0 (which includes 1.1 and 1.2), v1.4.0, v1.5.0, v1.6.0 and v1.7.0. The owner publishes releases
  through the GitHub UI (in a browser, not the mobile app: https://github.com/adam-z-n/Space-game/releases/new, tag
  `vX.Y.Z` created on publish from `main`, title `vX.Y.Z`, the changelog section as notes).
  To release: a small PR that bumps `version` (`npm version X.Y.Z --no-git-tag-version`) and retitles the changelog
  section; after it merges the owner creates the release and tag (tag pushes from sessions get a 403), and the
  deploy archives that build under `/vX.Y/`.
- **1.2 contents:** resupply only at colonies, depots and supply ships; ship experience and ranks; Fleet Command
  Network; 118-tech tree with rival schools, race research access and affinities (balance-tested); conquest tech
  capture; missile ammo, component knock-outs, pursuit, fleet size limit (warships only); supply ships rearm and
  (with Field Repair) repair in the field, repair tenders removed; victory modes (200 turns, 400 turns,
  Domination 75%, Total domination 100%); AI weighs planetary defenses; AI endgame drive in open-ended modes;
  several AI attack fixes; AI warship cap of 60.
- **1.3 contents:** invasions land only the troops needed (125% of defenders) or
  all-out; unarmed fleets hold behind friendly warships; ship batches ×1/×3/×5 (queue item `count`); Planets
  screen; resupply points shown when a fleet is selected; galaxy types (content `galaxyTypes`: standard, sparse,
  dense, clusters, spiral, ring); AI siege bombing, commando raids, depots; AI coalition against a leading human
  in open-ended games (`state.coalition`, content `victory.coalition`); research costs scaled by tree depth.
- **1.4 contents:** scroll kept on redraw, planet details on the colony screen,
  Planets population column, stalled-invasion fix; combat: retreat the way you came (`fleet.cameFrom`),
  unescorted freighters destroyed (hull `freighter`), no holding orbit under working colony guns; bombing can
  destroy colonies, plague bombs and blight (`body.blight`, flag `cureBlight`), planet cracker (component `size`);
  gas giant habitats, Microfabrication / Molecular Assembly slots, warp gates (`fleet.warp`); four research-boost
  techs repurposed; nine new weapons (specials pin/emp/nanite/area/ion/phase, flak, heavy mines, satellites);
  How to play screen and first-game tips (`src/web/help.ts`). State version 17.
- **1.5 contents (merged and released):** the fleet command overhaul, approved design in `docs/FLEET_COMMAND.md` (revision 3, softer
  mark steps). Build plan in its section 11. Part 1 (core rules, state version 18, basic AI so it stays valid) and
  part 2 (combat: flagship loss, Chain of Command, officer experience, cohesion, flagship targeting, screening and
  decoys, network and size penalty rules) and part 3 (AI: strike fleets formed at command homes and drilled to
  80% cohesion before launch, trimming groups to fit points, flagship targeting, Guard twins, outpost marks,
  research weights; `AI_LAUNCH_COHESION` in `operations.ts`) and part 4 (screens: `src/web/commandPanels.ts`, map flags, pennants
  and dimmed destinations, placing mode in `main.ts`, help topic `fleets`) and part 5 (balance sims: conquest
  roughly halves against 1.4, accepted by the owner; numbers in `CHANGELOG.md`). Also the ship designer's part
  categories. Command points per hull stay as they are (owner's decision; see the roadmap).
- **1.6 contents (released):** AI personality bonuses (content `aiPersonalities[].effects`: raider
  +1 officer, warlord +4 points), no farming controls where nothing grows (`colonyCanFarm`), Advanced Hydroponics and
  the Hydroponic Complex, outpost and habitat conversions (`outpostConversionBlocker`). AI overhaul, approved design
  `docs/AI_1_6.md`: strikes from every command home with second fleets, timed to arrive together; campaigns
  (`CAMPAIGN`); troop ships ride with strike fleets; production counts steady income (`steadyCredits`); debt
  scrapping (`scrapForDebt`); outpost conversions; special weapons in designs (`weaponValue`); satellites;
  minelayers (`layMines`); cloaked raiders (Shade designs, `cloakedRaids`, `RAID_PACK_POINTS`) using
  `empire.outpostSightings` (state version 19); raider landings; planet crackers in the endgame (`SIEGE.crackPercent`).
- **1.7 contents (released):** the Veteran difficulty (design `docs/AI_DIFFICULTY.md`): content
  `difficulties[].ai` (`AiSkillSchema` in `schema.ts`, `ctx.skill` in the AI) shifts temperament and sets launch and
  campaign cohesion, design switch margin, research lean, buy reserve, banked-credit runway (`runwayThreshold`,
  `runwayCredits`), `busyQueues`, `playerTargetPercent` and `strategic` play (`strategicTarget`, `targetCost` in
  `strategy.ts`). Hard uses the same block plus its bonuses. Normal play is unchanged (state hashes checked).
- **1.8 contents (version 1.8.0, awaiting release):** themes (design `docs/THEMES.md`): Classic, Star Trek, Star
  Wars. A theme is a skin (`src/content/skin.ts`: `SkinSchema`, `applySkin`) over the classic pack, keyed by content
  ids; `themedPack(id)` in `src/content/themes.ts`. Theme JSON is generated: edit `scripts/themes/<id>.py`, run
  `python3 scripts/themes/build.py scripts/themes/*.py` (descriptions are derived from classic ones by name swaps;
  `extraSwaps` fixes wording). CSS per theme under `[data-theme="<style>"]` in `style.css`; fixed UI words through
  `say()` in `src/web/words.ts`. The choice lives in localStorage `space4x:theme`. Real franchise names: web only.
  AI designs are recognised by role, never by name (`inWarshipLine` in `designs.ts`). Factions (content `factions`
  by species id; helpers in `src/core/factions.ts`): homeworld names applied at setup, hull names and sprites by
  owner (`hullSprite`, `hullName`), design/officer names, ranks, leader title, greetings, `--faction` CSS colour.
  Faction pixel sprites (Classic) are generated by shape families in `scripts/themes/shapes.py` and live in
  `content/default/factions.json` (merged in `defaultPack()`). Trek and Star Wars factions have vector ships
  instead (faction `art`: `{center, half}` lists of SVG shapes with paint roles; drawn by `artMarkup`/`spriteIcon` in
  `src/web/sprites.ts`, styled by `.ship-art .sa-*` CSS), generated from `scripts/themes/vector_fleet.py`. Theme maps
  in `map.ts` branch on `presentation.style` (`themeGrid`, `ownerMarker`, `navCode`); the LCARS frame and navicomputer
  readout are added in `startGame`. Star Wars screens: gunmetal + amber CRT CSS in the Star Wars block of `style.css`.
  Faction screens: faction `ui` {style, palette, header}; `applyFactionLook` in `main.ts` sets the palette as CSS
  variables (`--c1..--c3` LCARS, `--ph` Star Wars screen colour, and text/muted/accent/warn for custom styles) and
  `data-faction` for the six custom styles (CSS generated into `src/web/factions.css` by
  `scripts/themes/faction_css.py`); map looks per style in `LOOKS` in `map.ts`. Faction `names` (techs, parts,
  buildings, schools, outposts) are applied by `factionPack(pack, species)` (`src/content/themes.ts`), which
  `main.ts` uses for the game it starts or loads (`basePack` is the theme's). build.py derives them: hull names and
  the theme's `hullWords` swapped for the faction's classes, hull techs named after them, then the faction's own
  `swaps` and `rename`. Keep theme-level names neutral; put branded names on the factions that own them. Fixed text
  uses `{frigates}`, `{part:bomb_bay}` placeholders via `say()` (`useFactionWords`). Faction `voice` (turn-report
  lines by event, `VOICE_EVENTS` in `schema.ts`, used by `voiced()` in `describeEvent`) and `neighbours` (star names
  given around each capital by `nameNeighbours` in `setup.ts`; names only). Theme files hold these in `TAILOR`.
- **Home Screen icon (in 1.8.0):** `public/icons/` (pixel battle group from the Classic sprites) and
  `public/manifest.webmanifest`, linked from `index.html` (Vite rewrites the paths to relative ones). Regenerate with
  `python3 scripts/icons/make_icon.py` and `node scripts/icons/render.cjs`.
- **Next ideas** (`docs/ROADMAP.md`): diplomacy, espionage, trade, pass-and-play multiplayer; combat terrain,
  ambush, admirals, boarding.

## How the owner likes to work

- For a new version, the owner sends a list of goals. Brainstorm and propose a design first (options, tables of
  numbers) and wait for approval before coding big features. Then build it in parts, each committed and pushed.
- Balance claims need evidence: run the batch sim and report before/after tables. The owner asked for race
  balance tests; keep using the same seeds when comparing.
- Ask before design decisions that are really theirs; otherwise pick a sensible default and say so.
- One pull request per version (or per round of changes) against `main`; the owner merges it.
- Keep `CHANGELOG.md` and `docs/ROADMAP.md` current. Ideas the owner defers go into the roadmap.

## Repo conventions

- Develop on the branch the session is given; commit and push as work completes. Never push to `main`.
- Commit messages: plain summary line, a short body explaining why, then the attribution trailers the session
  provides. Never put model names in commits, PRs or code.
- PR bodies: what changed and how it was tested (tests, sim numbers, screenshots checked), then the attribution
  lines the session provides.
- CI (`.github/workflows/ci.yml`) runs typecheck, tests, a 10-game determinism sim and a build. Merges to `main`
  deploy to Pages; archived release builds are served under `/vX.Y/` with their own save keys.

## Simulation rules (enforced by tests)

- All randomness from the seeded `Rng`; no `Math.random`, clocks, or trig/exp/log/pow in `src/core`.
- Iterate in a fixed order and break ties by id. Replays must reproduce the final state hash.
- Changing persisted state means bumping `STATE_VERSION` in `src/core/state.ts` (now 19) and adding a step to
  `migrateState` in `src/core/save.ts`, with a test.
- New content fields go in the zod schema (with `superRefine` checks for cross-references). New effect keys must
  also be added to the effect list in `src/core/economy.ts`.
- The AI uses only what its empire knows (`buildContext` in `src/core/ai/context.ts`), never hidden state.

## Tools and testing

- `npm run typecheck`, `npm test` (vitest; about 490 tests), `npm run build`.
- `npm run sim -- --games N --size small|medium|large --ai 4 --turns 150` plays all-AI games, checks replays, and
  reports by personality and by race (empire 0 rotates through the races). Extra flags: `--victory <mode>`
  (open-ended modes are capped at 1000 turns), `--open-research` (every race gets full research access; a balance
  control). A 60-game small run takes about 15 minutes; run two or three in parallel at most (4 cores).
- Before/after sims: `git worktree add <scratchpad>/base <commit>`, symlink `node_modules` into it, and run the same
  sim command in both trees in parallel (same seeds). For a full-tree research check, a probe script playing
  Total domination games capped at 400 turns logs each empire's tech count over time (8 small and 4 medium games
  take about 2 hours).
- `tests/helpers.ts` has `testPack`, `testFleet`, `relocateCapitals`, `chartAll`, and `enlist`/`enlistFor` (put a
  fleet in a naval command without the forming rules, for tests of attacks). Full AI-game tests need a
  `30_000` ms timeout.
- AI tuning knobs: the difficulty `ai` blocks in the content pack, `ENDGAME` in `src/core/ai/strategy.ts`, `AI_MAX_WARSHIPS` and `AI_SHADES` in
  `src/core/ai/production.ts`, attack planning in `attack()`, `CAMPAIGN` and `SIEGE` in
  `src/core/ai/operations.ts`.
- The batch sim lists the top AI rejection reasons. For per-game comparisons a small probe script running a seed
  range (`sim-small-N` seeds, same settings as the sim) in two processes is much faster than a full sim.

## Gotchas

- `pkill -f <pattern>` and `ps | grep | xargs kill` can match the shell running the command and kill it (exit
  144). Find PIDs first, filter out `bash -c`, then kill by PID.
- Throwaway `tsx` scripts must live inside the repo (for example `scripts/<name>.tmp.ts`, deleted afterwards):
  from the scratchpad, `defaultPack()` can't find the content pack.
- Vitest hides `console.log` from passing tests; write debug output to a file or use a `tsx` script.
- The batch sim prints only at the end. For long open-ended games, write a small probe script that logs
  progress every 100 turns.
- Screenshots: `npm run build`, then `npx vite preview --port 4173` in the background, then a Playwright script
  (`require` from `/opt/node-tools/node_modules/playwright`, iPhone 13 device). To show a mid-game
  state, write a save with a `tsx` script and put it in `localStorage` under `space4x:save:autosave` before loading. The preview server sometimes stops; restart it.
