# Changelog

## 1.8.0

- **Themes.** Pick Classic, Star Trek (The Next Generation and Deep Space Nine era) or Star Wars on the start screen
  or in the ☰ menu (design: `docs/THEMES.md`). Classic stays the default. A theme is a skin over the same rules: it
  renames and redraws everything the player sees and restyles the screens, and never changes a number.
  - Star Trek: LCARS-style screens (black, rounded orange, lilac and blue bars, Antonio font); the Federation,
    Dominion, Romulans, Cardassians, Klingons, Ferengi, Borg, Vulcans and Tholians; Defiant, Miranda, Excelsior,
    Galaxy and Sovereign classes; phasers, photon and quantum torpedoes; Trek worlds
    and officers; Lieutenant Commander to Admiral; latinum instead of credits.
  - Star Wars: used-universe hardware: ribbed, scratched gunmetal consoles holding amber CRT screens with scanlines (Orbitron font); the Galactic Empire, Kaminoan Cloners,
    Mandalorians, Geonosians, Wookiees, Hutts, Separatist Droid Army, Chiss and the Rebel Alliance; CR90, Nebulon-B,
    YT-1300, Carrack, Imperial and Executor-class Star Destroyers; turbolasers, proton torpedoes,
    buzz droids and the superlaser; Star Wars worlds and officers.
  - Every tech (142), part (50), building (23), hull, starting design, research field and school, species, planet
    and star type gets a themed name. Themed descriptions are generated from the classic ones, and a test checks
    their numbers match.
  - The choice is kept on the device, not in the save. Switching mid-game saves and reloads under the new theme;
    names a game already gave out (star systems, empires, colonies, fleets, officers) stay, everything else re-skins.
    New games take all their names from the theme.
  - The AI recognises its own designs by role, not name, and its design names come from content (`aiDesignNames`),
    so themes can't change how it plays: an all-AI game plays out the same under every theme (a test checks).
  - **Every faction its own** (all three themes, Classic included): each empire starts at its homeworld (Earth in
    Sol, Qo'noS, Kashyyyk, Coruscant, Yavin...), and builds its own ship classes with their own sprites (Klingon
    Birds-of-Prey and Vor'chas, Borg cubes, Romulan warbirds, Mon Calamari cruisers, the Separatists' Lucrehulk...).
    Each ship is drawn and named as its owner builds it, on the map and in battle reports. Factions also have their own
    starting and AI design names, officer names and ranks (Klingon generals, Imperial grand admirals), a leader title
    (Chancellor, Praetor, Grand Nagus, Mand'alor), a greeting when a game starts and a line on victory or defeat, and
    their colour heads the screens. Names and art only: content `factions`, sprites from `scripts/themes/shapes.py`.
  - **Vector ships:** in Star Trek and Star Wars every faction has its own vector ship for each of the six classes (108
    designs: Federation saucers, Klingon birds-of-prey, Borg cubes, Imperial wedges, Mon Calamari cruisers, the
    Lucrehulk...), drawn as flat silhouettes in the faction colour on the map, in ship lists, the designer, battle
    reports and the start screen. Classic keeps its pixel ships. The art is structured shapes in the theme files
    (validated: element kinds, paint roles and numbers only), generated from `scripts/themes/vector_fleet.py`.
  - **Theme star maps:** Star Trek's map is LCARS stellar cartography (numbered sector grid, territory washes in each
    empire's colour, LCARS brackets around owned worlds, an LCARS frame). Star Wars' map is an Imperial navicomputer
    (amber hex grid, square markers, corner brackets, dotted hyperlanes, nav codes after star names).
  - **Faction interfaces:** the Borg, Romulans, Klingons, the Empire, the Separatists and the Mandalorians each have
    their own interface and map when you play them (Borg green lattice with designations; Romulan wing panels and a
    radar plot; Klingon blade-cut panels and a triangle lattice; the Empire's black-and-white consoles; Separatist
    droid casing, blue screens and radar; Mandalorian beskar plates). Every other faction recolours its theme's base
    (LCARS bars, or the Star Wars screen colour), and each has its own map header line ("Vorta command // obedience",
    "Hutt Council // kajidic ledger"...). Content: faction `ui` {style, palette, header}.
  - **Every faction's own names:** when you play a faction, techs, parts, buildings, research schools and outposts
    name its own ship classes ("Borg Diamonds", "Unlocks the K't'inga Cruiser hull", "MC80 Star Cruiser or larger"),
    weapons (Klingon, Romulan and Cardassian disruptors, Dominion polarons, Borg cutting beams, Romulan plasma
    torpedoes) and institutions (Starfleet Academy only for the Federation; TIE hangars, the Imperial Academy and
    Stormtrooper armour only for the Empire; X-wings and Bothan Spies for the Rebels; Beskar for the Mandalorians...).
    The theme's shared names are neutral. The help screen and tips name your own ship classes. Content: faction
    `names`, generated by `scripts/themes/build.py` from automatic hull swaps plus each faction's `swaps` and `rename`.
  - **Every faction's own voice and region (Star Trek and Star Wars):** battle results, new colonies, captures and
    losses, research and fallen rivals are reported in your faction's voice ("Glorious victory at Khitomer! Qapla'!",
    "Roger, roger. Hypori is secure."); the stars around each capital take names from its region (Boreth and Khitomer
    near Qo'noS, Kuat and Corulag near Coruscant); each faction names its whole starting fleet (colony, habitat, troop,
    supply and outpost ships, tankers, minelayers, infiltrators), every AI design line (guards, siege, plague, cloaked
    and planet-cracker ships: Genesis, Praxis, Death Star, Defoliator) and its capital and key buildings (Great Hall,
    Imperial Palace, Central Plexus, Tower of Commerce, Galactic Senate). Content: faction `voice` and `neighbours`;
    names only, so the rules and layout are unchanged.
  - Theme files are `content/themes/<id>.json` (Classic's factions: `content/default/factions.json`), generated by
    `scripts/themes/build.py` from `scripts/themes/<id>.py`.
  - These two themes use the real franchise names and are for the web version only; they stay out of any
    app-store build.
- **Home Screen icon.** Adding the game to an iPhone or Android Home Screen now shows a pixel battleship and two
  frigate escorts (the Classic ship sprites) instead of a page screenshot, with the name "Space 4X". A web app
  manifest (`public/manifest.webmanifest`) gives Android its icons, including a maskable one. The icon is generated:
  `python3 scripts/icons/make_icon.py`, then `node scripts/icons/render.cjs` for the PNGs in `public/icons/`.

## 1.7.0

- New difficulty level, **Veteran**, between Normal and Hard (design: `docs/AI_DIFFICULTY.md`). Its AI empires get no
  production, research, credit or sensor bonuses; they play bolder and smarter instead:
  - Temperaments shifted: aggression +2, caution −2, military +1. Strikes launch at 70% cohesion (Normal 80%),
    campaigns push on at 50% (60%); new warship designs are adopted when 3% better (10%); research leans to techs
    that improve the current warship; banked credits buy builds sooner.
  - War targets chosen by what a colony costs to take for what it is worth, from the nearest command home, counting
    the rival warships seen near it; strikes count rival warships seen lately within two jumps of the target; a rival
    running away with the game becomes the target.
  - Banked credits above 20 count toward upkeep room like steady income, so savings become buildings and warships
    (at the price of some debt: about 3.5 debt turns per empire per game).
  - They come after the human player first: the player's colonies count as half the cost of any other target.
  - Hard now plays the same way, with its bonuses on top.
  - All of it is content: each difficulty has an `ai` block (defaults are Normal's play, unchanged).
- How often the no-bonus stand-in empire wins all-AI sims (60 small games of 150 turns, 20 medium of 200; an even
  share is 20%):

  | | Small | Medium |
  |---|---|---|
  | Normal | 25.0% | 30% |
  | Veteran | 18.3% | 25% |
  | Hard (1.6 → 1.7) | 11.7% → 10.0% | 20% → 10% |

  Without the savings rule and the focus on the player, Veteran's smarter play alone did not make it harder (the
  stand-in won 22–33% across six variants): every AI hits the same upkeep ceiling, so better tactics mostly spend the
  same fleet on other AIs.
- Fix: the AI no longer orders an upgrade (mark or depot) for an outpost it is converting the same turn.

## 1.6.0

- AI personalities can carry bonuses, shown in their description: raiders get one more officer per naval command (a
  second fleet each), warlords 4 more points per command.
- Planets that can't be farmed (gas giant habitats, and worlds whose type grows nothing) grey out the Food focus
  and the farmers "+" on the colony and Planets screens, and the game rejects farmers there.
- Advanced Hydroponics (growth, 650 research, after Controlled Environments and Planetary Medicine) unlocks the
  Hydroponic Complex: +6 food on any colony, even where nothing grows (80 industry, 2 upkeep).
- Outpost conversions: an outpost ship in the system can turn your combat outpost into a mining outpost or back
  (its depot and marks are lost), or abandon a gas giant habitat (not the capital) for an outpost; a habitat ship
  can settle a gas giant over your own outpost. The system sheet offers Convert buttons with a confirmation.
- AI overhaul (design: `docs/AI_1_6.md`):
  - Strikes from every naval command: each command home forms fleets, a spare officer forms a second fleet, and
    drilled fleets from several commands launch timed to arrive on the same turn. Troop ships ride with the strike
    fleet at their command home, and strikes wait for troop ships still on their way.
  - Campaigns: a fleet holding a colony it just took pushes on to the next target if still strong and steady
    enough (75% of the strength needed, 60% cohesion); short of troops it holds there and troop ships come to it.
  - Production counts mining, food sales and all upkeep: before, empires believed they were broke and stopped
    building while their treasury grew. At war, banked credits pay for warships faster.
  - In debt and still losing credits, the AI scraps enough to cover the shortfall (at most a quarter of its fleets
    a turn), loose groups and support ships first, never the last warships at the capital.
  - Outpost conversions: mining outposts on the front become combat outposts; plain combat outposts on asteroid
    fields deep inside become mining outposts; inner gas giant outposts are settled as habitats.
  - Warship designs value special weapons for what they do: pierce and nanite weapons ignore shields, area weapons
    hit several ships, line designs mix in ion cannons and (warlike temperaments) a graviton lance, fortress designs
    an EMP torpedo and flak; raiders prefer phase torpedoes. Exposed colonies build hunter-killer satellites.
  - Minelayers for defensive temperaments, sowing the colonies and combat outposts nearest the enemy.
  - Cloaked raiders: raiders and warlike temperaments design a Shade (cloaking device and guns) once cloaking is
    known and send cloaked packs, on evade, after rival mining outposts. Empires now remember rival outposts they
    have seen (saves move to state version 19). Raider packs also land troops on the weak colonies they hit.
  - Planet crackers in the endgame drive only, on a colony held by more than three times the troops the AI has.
  - Balance (all-AI sims, same seeds, before and after the overhaul):

    | | Small, 60 games, 150 turns | Medium, 20 games, 200 turns |
    |---|---|---|
    | Invasions per game | 2.4 → 3.7 | 5.6 → 6.6 |
    | Ships lost in battle per empire | 7.5 → 9.7 | 18.8 → 25.1 |
    | Mine hits per empire | 2.4 → 6.4 | 13.8 → 22.3 |
    | Games ended by domination | 10 → 14 | 4 → 5 |
    | AI orders rejected | 0 → 0 | 0 → 0 |

    | Wins by personality | Small before | Small after | Medium before | Medium after |
    |---|---|---|---|---|
    | Expansionist | 46.7% | 48.3% | 60% | 65% |
    | Technocrat | 21.7% | 18.3% | 25% | 30% |
    | Turtle | 20.0% | 21.7% | 10% | 0% |
    | Raider | 5.0% | 6.7% | 5% | 5% |
    | Warlord | 6.7% | 5.0% | 0% | 0% |

    Raiders and warlords conquer more (warlords hold the most colonies after expansionists) but still win under
    10%: at the turn limit they score low on population and research. Doubling their personality bonuses (warlords
    +8 points, raiders +2 officers) moved warlords to 8.3% and raiders to 6.7% in small games (invasions 4.1).
- Balance (60 small all-AI games of 150 turns, same seeds as 1.5.0): the bonuses are mild. Raiders fight more
  (36.0 → 40.6 battles per game) and score a little higher (792 → 811) but still win 5%; warlords win 6.7% (from
  5.0%). Invasions 2.3 → 2.4 per game; no AI orders rejected; replays match.

## 1.5.0

The fleet command overhaul (design: `docs/FLEET_COMMAND.md`). All five parts are built (rules, combat, AI, screens, balance checks):

- Ships move about in groups; only a fleet, formed under a naval command with an officer and an armed flagship,
  may enter systems with known enemies, invade, bomb or sabotage. Infiltrators are the exception: groups of cloaked
  escorts or destroyers carrying commandos sneak in and sabotage on their own. Armed groups halt before systems that turn
  hostile, but can always go to your own colonies and outposts.
- Naval commands: one at your capital, one more per 5 colonies, each based at a colony you choose; fleets form only
  there. A command that loses its home is moved (if you can still support it) or lost. Each command has 12 points
  plus 1 per 10 population, shared by its fleets (escort 1, destroyer 2, cruiser 4, battleship 8, dreadnought 12,
  unarmed ships 1), and one officer.
- Fleets commit to their course; away from your colonies and outposts they can only head back to one.
- Losing a flagship breaks the fleet up and costs its officer; a replacement comes in 5 turns. Officers keep their
  experience in reserve. New fleets start at 50% cohesion and gain 10% a turn.
- In battle, a fleet whose flagship is destroyed breaks up at the end of that round and its ships fall back (with
  Chain of Command it holds together under its toughest ship and a field-promoted officer).
- Officers earn experience (2 per battle, 2 more for a win): Veteran, Seasoned and Legendary give their fleet
  +3/+6/+9% accuracy and evasion. A fleet below full cohesion is up to 10% less accurate.
- Command Ship Analysis unlocks the Flagship target priority: every shot goes for an enemy flagship. Ships in the
  Screen formation take 30% of those shots for it, and Holographic Decoys send half of them at the wrong ship.
- Command networks work only in fleets formed under a command (and add 6 points as a flagship). The size penalty
  now applies only to groups of more than 8 warships; fleets are limited by points instead.
- Outpost and depot marks I-V, unlocked by 3, 5, 8, 11 and 13 weapons techs, bought with credits when the outpost
  has a clear way home.
- Seven new techs: Naval Staff College, Officer Academy, Command Ship Analysis, Subspace Command, Fleet Admiralty,
  Combined Fleet Doctrine, Chain of Command.
- The AI places commands facing its war target (and moves displaced ones), forms its strike fleet at the command
  home nearest the target as soon as warships gather there, fills it up to the command's points (leaving extra
  ships behind as a group), and launches once cohesion is back to 80%. Troops and commandos ride inside fleets;
  cloaked infiltrators still go ahead alone. Stranded fleets head for the nearest colony or outpost, and groups
  regroup at the nearest command home.
- The AI researches the command techs (warlike temperaments most), aims at flagships with fleets that outgun what
  it has seen once it has Command Ship Analysis, builds one warship in three as a Screen-formation Guard twin from
  then on, and buys outpost marks for its frontier outposts when it has credits to spare.
- Screens:
  - The fleet sheet shows a fleet's officer, rank, command, flagship, cohesion and points, with Dissolve and
    flagship buttons. A group's sheet explains what it can't do and offers Form fleet at a command's home, or
    says why not.
  - A destination a fleet can't go to explains why, and such systems are dimmed on the map while it is selected.
  - Command homes carry a ⚑ on the map and fleets fly a pennant.
  - The Fleets screen lists each command's officers, points and next officer. When a command can be based or must
    be moved, the "to do" button offers it and circles the colonies to choose from.
  - The system sheet shows outpost marks with the next upgrade's cost (or what it needs).
  - "Join fleet" merges a group into a fleet.
  - How to play has a Fleets and naval commands topic, and two new first-game tips.
- The ship designer lists parts by category (beam weapons, missiles and torpedoes, guns, special weapons,
  fighters, bombs, armor, shields, engines, sensors and electronics, support), one category open at a time.
- Saves move to state version 18.
- Balance (all-AI sims against 1.4, same seeds: 60 small games of 150 turns, 20 medium games of 200 turns):
  - Conquest roughly halves: invasions 5.4 → 2.5 per small game and 11.5 → 4.8 per medium game. Ships lost in
    battle fall by about a third.
  - Expansionists win more often (small 45% → 57%, medium 60% → 70%); raiders and warlords win less.
  - Win rates by race move within the noise of these samples; no race stands out.
  - No AI orders are rejected. Raising command points (1 per 5 population), two officers per command, or launching
    at 60% cohesion each changed invasions by under 1 per game: the drop comes from the rules themselves.

## 1.4.0

Fixes and screens:

- Screens keep their scroll position when something on them changes (moving workers on the Planets screen,
  queueing builds, picking research...), so several changes in a row need no scrolling back.
- The colony screen shows the planet itself: size and type, minerals, habitability, food yield and terrain defense.
- The Planets screen has a population column, sortable like the others.
- Fixed: troop ships in orbit could wait forever without landing. A colony with no guns can't stop a landing, and
  a colony's knocked-out defenses stay down while any enemy ship is in orbit. The fleet sheet says when warships
  must knock out a colony's defenses before troops can land.

New weapons:

- Graviton Lance: its hits hold the enemy fleet in the battle, unable to withdraw.
- EMP Torpedo: light damage, but every hit knocks out a part of the target.
- Nanite Swarm: damage through shields that keeps eating the target for three more rounds.
- Singularity Charge (battleship or larger, 2 slots): a hit strikes every ship in the target's fleet.
- Flak Battery: a short-range gun that also counts as two point defense mounts.
- Ion Cannon: no hull damage; each hit wears the target's shields down for the rest of the battle.
- Phase Torpedo: hunts support ships past screens, and point defense can't stop it.
- Mass Accelerator Mines (tech): your mines hit twice as hard, knock out a part with each hit, and a fleet they
  hit can't withdraw from a battle that turn.
- Hunter-Killer Satellites (colony building): 4 shots a turn at enemy ships in orbit, even after the orbital
  defenses fall.
- Battle replays describe the new effects. The AI arms its warships with the new guns when they are its best,
  but never with ion cannons alone.

Help:

- How to play (menu): short topics on the map and fleets, colonies and workers, building, research, ship design,
  combat and retreat, supply, invasion and bombardment, outposts and special operations, and how to win.
- First-game tips: a small card offers a tip at key moments (the first turn, your colony ship, a new colony, an idle
  build queue, meeting a rival, the first battle, low supply, troop ships), at most one a turn, each with a link to
  its help topic. Turn them off from the card or the menu; turning them back on starts them over.

Research and expansion:

- Gas Giant Habitats (Engineering): a costly Habitat Ship founds a floating colony on a gas giant, up to 5 people
  and no farming. Gas giants with an outpost on them can't be settled, nor can colony bases reach them. The AI
  builds a habitat ship when it knows a free gas giant and can afford one.
- Microfabrication (Engineering): +1 slot on cruisers and larger. Molecular Assembly: +1 slot on every hull.
- Fewer techs speed up research: Neural Implants now gives +10% industry, Uplifted Workers +20% industry, Planetary
  Databanks +2 credits per colony and Quantum Computing +5% weapon accuracy. Research Methods, Neural Networks,
  Expert Systems and Sentient Computers still boost research (+65% in all, was +85% and +5 per colony).
- Warp Gates (Propulsion): a Warp Gate building lets a fleet at that colony jump to any other of your gated
  colonies in one turn, as long as neither end is blockaded. The AI builds gates at its capital and its front.

Combat:

- A beaten fleet retreats the way it came, instead of to the nearest empty system (which could lead deeper into
  enemy space). Fleets built where they fight fall back as before.
- Unescorted freighters (troop, colony, supply and outpost ships, tankers) caught by armed enemy ships are
  destroyed rather than driven off. Scouts still slip away, and cloaked ships stay out of the fight.
- No fleet can hold orbit under a colony's standing guns: after a battle that leaves any of its guns working,
  every enemy fleet there pulls back the way it came. Knocking out a colony's defenses now takes a fleet strong
  enough to do it in one battle (damage still carries over, and repairs stop under siege).
- Bombardment kept up long enough wipes a colony out, freeing the planet for settlers. The AI bombs a colony it
  wants to take down to two colonists, not out, except in its endgame drive.
- Bioweapons (Growth): the Plague Bomb (cruiser or larger) kills three times as many people, and a colony it wipes
  out leaves the planet blighted, unfit to settle, for 100 turns. Planetary Restoration (a late Growth tech) lets
  you settle blighted worlds, curing them. The AI uses plague bombs only in its endgame drive.
- Planet Cracker (Weapons): a dreadnought weapon taking 6 slots that destroys a colony outright once its orbital
  defenses are down. Ship parts can now take more than one slot.

## 1.3.0

Invasions:

- Troop ships land only as many troops as a safe win needs: the biggest transports go first until they reach 125%
  of the defenders (a 99.9% win), and the rest stay in orbit for the next target. Transports from several fleets
  ordered against the same colony land together.
- If the troops on hand fall short, they wait in orbit for reinforcements (the turn report and fleet sheet say how
  many more are needed), or you can order an all-out landing that commits every transport now, to wear down the
  garrison even if it fails.
- Fixed: transports, supply ships and other unarmed fleets fled from any battle in their system, dropping their
  invasion orders, even while your warships were winning it. They now hold position behind your warships, and
  withdraw only if those withdraw or are destroyed.

Building:

- Queue ships in batches of 1, 3 or 5 from a colony's build list. A batch is one queue entry ("Troop Ship ×5")
  that builds its ships one after another; each ship still becomes its own fleet.

Screens:

- New Planets screen (menu): every colony's food, industry, research and credits per turn, with the workers on each
  job. Tap a heading to sort; tap a planet to move its workers or hand them back to its focus.
- Resupply points now show on the map whenever one of your fleets is selected, instead of through a menu toggle.
- The menu no longer has a Research tree entry; open it from the research screen.

Research:

- Techs deeper in the tree cost more: starting techs as before, then ×1.3, ×1.8, ×2.5 and ×3 for the deepest
  (about 85,000 research for the whole tree, was 38,000). Empires used to finish the tree by turn 150-220; now a
  research-minded empire gets there around turn 300.

AI:

- AI empires now use the 1.1 tools. Strike forces bring siege ships (bomb bays, once researched) that bombard
  a colony whose defenses are down until the troops in orbit can take it, then stop. Cloaked commando ships go
  ahead to knock out a target's defenses, then thin its garrison. A combat outpost near the front becomes a
  supply depot. Without bombers, a close-run landing goes in all-out instead of waiting.
- AI troop ships follow the new invasion rule and are built in batches.
- Coalition (Domination and Total domination games only): from turn 175, once the human players hold half the
  galaxy's population, every AI empire turns on them, the strongest human first, until they fall below 40%.
  The turn report says when it forms or breaks up, and the Empire screen shows the rule.

Galaxy types (new game setup):

- Standard (as before), Sparse (55% of systems without planets), Dense (10%), Clusters (groups of about six
  tightly linked stars, joined by a lane or two), Spiral (two arms around a core) and Ring (a ring of stars
  around an empty middle).

## 1.2.0 (not released on its own; included in 1.3.0)

Victory conditions:

- Choose how to win at setup: 200 turns (as before), 400 turns, Domination (no turn limit; hold 75% of the
  galaxy's population) or Total domination (no turn limit; hold all of it). Outlasting every rival always wins.
  Saves from earlier versions play as 200-turn games.
- AI empires now count planetary defenses, not just fleets: a rival's colony defenses when sizing up an attack,
  and their own when deciding whether an intruder is a real threat.
- Endgame drive, in games with no turn limit: an AI holding over half the galaxy's population after turn 250 goes on
  the offensive; after turn 300, if the human players hold under 20% between them, every AI does; after turn 350,
  every AI does regardless. Driving AIs attack whatever their temperament, raiders mass into full fleets and
  invade, and banked credits go into warships, up to three times the strongest rival's known strength.
- AI empires keep at most 60 warships, so late games stay quick to play; past that their strength comes from
  better designs. AI strikes now launch as full fleets rather than streams of single ships.
- AI attack fixes (all modes): a strike force launched toward a target more than a turn away was called back to its
  staging system every turn and never arrived; and troop transports that had plotted a retreat after a skirmish at
  staging were never loaded, so the strike force couldn't invade. AI empires now capture about twice as many
  colonies per game.

Logistics, experience and command:

- Fleets resupply only at your colonies (unless blockaded) and supply depots. Every turn away costs a turn of
  supply; endurance rises to 10-16 turns by hull. Repairs also happen only there, or from supply ships.
- Supply ships (Supply Hold, from Extended Tanks) carry stores that keep their fleet supplied in the field:
  one ship-turn per ship each turn until the stores run out. They also reload spent missile launchers (one ship-turn
  per ship rearmed) and, with Field Repair, mend 15% of every ship's hull a turn and fix one knocked-out part per
  ship. They refill at colonies and depots. Supply ships replace repair tenders: the Repair Bay and the Repair
  Tender design are gone, and tenders in older saves become supply ships.
- Ships gain experience from battles they survive, more for kills and for fighting outnumbered, and rank up from
  Green to Regular, Veteran, Elite and Ace. Each rank adds accuracy and evasion: +1% on escorts and freighters up
  to +5% on dreadnoughts. A Military Academy trains new ships as Regulars.
- Fleet Command Network (Fleet Command tech, battleships and larger): while the command ship lives, its whole
  fleet gets +10% accuracy, +5% evasion and +1 maneuver.
- The map shows resupply points instead of a supply range; the fleet sheet shows supply, stores and each ship's rank.
- The AI plans its trips home to resupply, sends supply ships with its strike forces and uses command networks.

Research tree:

- The tree grows from 56 to 118 techs. Each of the eight fields (now Biology, Construction, Computers, Propulsion,
  Electronics, Logistics & Trade, Weapons, Defense) has core techs everyone can research and three rival schools
  of three techs each.
- Terrans, Psyrrh and Mekkan can research every school. The other six races follow one school per field: their
  first tech in a school commits them to it and closes its rivals. Each has an affinity field where research is
  faster (20–50% by race) and they may follow two schools (Saurak: Logistics & Trade, Kraal: Construction, Aviari: Propulsion, Lithari:
  Logistics, Felari: Weapons, Ursoni: Defense). All but the Saurak may also follow two schools in a second field
  (Kraal: Logistics & Trade, Aviari: Electronics, Lithari: Construction, Felari: Propulsion, Ursoni: Weapons).
  Every race can reach at least 60% of the tree.
- Kraal also build ships 10% cheaper; Aviari gain +5% ship evasion and +15% credits; the Lithari growth penalty eases
  from -30% to -15%.
- Capturing a colony has a 25% chance to capture the cheapest tech its owner knew that you don't, even one from a
  school you are locked out of (Data Theft raises the odds).
- New techs and parts include Miniaturization (+1 slot on every hull), Reinforced Frames, Damage Control, Flight
  Operations, Expert Systems and Sentient Computers, Tactical Datalinks and Battle Coordination AI, Hit-and-Run,
  Solar Sails, Tractor Beams, Stealth Hulls, Tachyon Scanners, Galactic Survey, Sensor Spoofing, Gas Giant
  Harvesting, Corporate Charters, Particle Beams and Phase Cannons, Swarm Missiles, the Spinal Mass Driver,
  Reactive Armor, Planetary Shields, Star Fortresses and the Megafactory.
- The research tree screen groups each field into core techs and schools, shows which schools you follow and which
  are closed, and the empire picker shows each race's research access.

Combat:

- Missile ammunition: missile launchers carry a few salvos (Nuclear Missiles, Hellfire and Swarm 3, Starburst 2)
  and rearm only at your colonies and depots. Beams never run dry.
- Battle damage: a heavy hit can knock out one of a ship's weapons, shields, engines or electronics (chance is the
  damage as a share of its hull, up to 40%). Knocked-out parts stay out until repaired at a colony or depot;
  supply ships (with Field Repair) and Damage Control fix one per ship per turn in the field.
- Pursuit: a fleet that withdraws takes a parting volley from enemy ships more maneuverable than its slowest ship.
  Hit-and-Run Doctrine avoids it; Tractor Beams let every one of your ships take the shot.
- Fleet size: fleets of more than 8 warships (14 with a command network) lose 3% accuracy and evasion per extra
  warship, up to 24%. Only armed ships count: supply ships, troop transports and other support ships ride along
  free. The AI keeps its fleets within the limit.
- Battle replays show parting shots and knocked-out parts; the fleet sheet shows the size limit, damaged parts and
  missile salvos left.

## 1.1.0 (not released on its own; included in 1.3.0)

Map and planning:

- Fog of war now hides everything outside your sensor coverage: you see only charted systems (ever in sensor range,
  or one lane from a system you visited) and the lanes between them. Fleets can only plan routes through charted space.
- Systems are colored by what you know: grey until visited, then green (a planet you can colonize now), yellow
  (only planets that need more research) or dark blue (no planets). Colors update as you research.
- Research tree screen (menu, or "Full research tree" on the research screen): every tech by field, with status,
  prerequisites and what it unlocks.
- Colonization planner (menu): unclaimed planets you know about with size, type, minerals, max population and travel
  time, plus an option to show planet values on the map.
- When a tech unlocks a building, the turn report and research screen offer to queue it at every colony in one tap.
- Rename fleets from the fleet sheet.

Colonization:

- Fixed: Barren, Toxic and Volcanic worlds could never be colonized (Terraforming didn't lower the requirement enough).
  Controlled Environments (new) opens Barren worlds; Terraforming opens Toxic and Volcanic ones.
- Colony bases: a colony can build a colony base to settle another habitable planet in its own system, no colony ship needed.

Finances:

- Tax levels (Empire screen): Low, Normal, High and Crushing trade income against growth and output.
- Surplus food is sold instead of wasted. Set a food reserve on the Empire screen; food above it sells for half a credit.
- Place workers by hand: "+" on a job moves a worker to it from the busiest other job; "Auto" hands control back to the focus.
- Scrap buildings for a quarter of their cost back; their upkeep stops.
- Scrapping a fleet inside your supply network returns a quarter of its ships' cost.
- The Empire screen breaks income down by source: taxes, idle industry, food sales and upkeep.

Combat and tactics:

- Battles now have range. They open at long range; each round the side with the better maneuver (its slowest
  armed line ship) moves the range one step toward what suits its weapons. Weapons fire only within their range:
  missiles reach long range, beams medium, mass drivers, gauss cannons and disruptors only short range.
- Formations matter: front line ships draw most fire; screens take half the shots aimed at the support ships
  behind them; support ships hang back, are targeted least and get +10% evasion.
- Hulls have maneuver (Escort 5 down to Dreadnought 1), which also adds evasion. Combat Thrusters and Inertial
  Dampers raise it.
- New weapons and equipment (16 new techs): Gauss Cannons and Disruptors (pierce shields), Hellfire Missiles and
  Starburst Torpedoes, Plasma Lances, Fighter Bays and Strike Drones for cruisers and larger (they hunt support
  ships and slip past screens), Point Defense (shoots down missiles and fighters), Targeting Computers, ECM Jammers,
  Cyber Warfare Suites and Hardened Firewalls, Crystalline Armor, Deflector V, Combat Thrusters.
- Orbital bombardment: cruisers and larger can carry bomb bays and bombard a colony whose defenses are down,
  killing population, garrison and buildings to soften it for invasion.
- Every colony now has planetary batteries that grow with its population, so ships can't sit unopposed at an
  enemy colony; any colony with standing guns, and any armed enemy fleet, stops ships passing through its system.
- Retreating fleets fall back to the nearest friendly or empty system, avoiding enemy colonies and fleets.
- A failed invasion costs the defenders garrison and militia, which take turns to recover; garrisons refill more slowly.
- Battle replays show the range each round, ships shut down by cyber attack, and missiles shot down.
- The ship designer explains each formation and shows maneuver; components too big for a hull are marked.

Strategic map:

- Bigger galaxies: 32, 64 and 100 systems (were 24, 48 and 80); about 30% of systems have no planets at all,
  only asteroid fields, gas giants, anomalies or nothing.
- Outposts (Outpost Construction, then Asteroid Mining and Forward Depots), built by Outpost Ships on asteroid
  fields and gas giants:
  - Combat outposts: guns and 60 hit points, fire on enemy ships, stop ships passing through and extend sensors.
  - Mining outposts: +4 credits a turn, but no defenses: any armed enemy fleet in the system destroys them
    unless your own warships or a combat outpost guard it.
  - Supply depots: upgrade a combat outpost for 60 credits to supply and repair your fleets nearby.
- Special operations (Special Operations and Cloaking):
  - Cloaking Devices (small hulls only): a fleet made only of cloaked ships is seen only at a third of normal
    sensor range, slips past blockades and stays out of battle unless set to engage.
  - Commando Teams sabotage a rival colony each turn in orbit: knock out half its orbital defenses, halve its
    garrison and scatter its militia, or wreck a building. A failed raid costs a ship. The Infiltrator design
    combines both.
- The AI builds outposts in its supply network.

## 1.0.0

The first complete version: Milestones 1 to 6 and the classic space opera theme.

- Seeded galaxies in three sizes, fog of war, fleet orders with route previews, undo and autosave
- Colonies, four resources, build queues and a research tree
- Ship design, fleets, supply, blockades, interception and auto-resolved battles with replays
- AI opponents with five personalities, three difficulty levels and domination, elimination or turn-limit victory
- Colony defenses, invasions, minefields and support ships
- Classic retro look with pixel-art ships, nine playable species and an empire picker
