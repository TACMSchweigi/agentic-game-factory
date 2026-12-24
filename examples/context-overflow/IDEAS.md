# Ideas for more variety

Not decided yet: material to talk through with the person, one idea at a time, before any of it becomes a quest in
`GAME.md`. Collected on 2026-12-24 by a research agent; the ideas are the agent's, the numbers in them starting points,
not balanced, and the efforts its estimates.

## What the person said

- They want a lot more variety: more skills, rule files and stats, and unique modifiers and artifacts, with the game
  Megabonk as one inspiration. They have many ideas of their own, not written down here yet: ask for them first.
- Not every pair of rank 5 skills has to merge: knowing which ones do is game knowledge. Quests 27 to 30 in `GAME.md`
  are candidates only.
- They want to talk about each skill on its own: suggest a design, and they approve, improve or change it.
- On the top 8 (2026-12-24): good, except that TECH DEBT at one level-up for 5% stronger enemies is probably too weak, and
  playable models, Murmur included, wait for later. Agreed order: upgrades (quest 33), permissions.md, CI PIPELINE,
  TECH DEBT, then BISECT, THREAD POOL and SPREADSHEET, each design agreed first.
- The game is planned until 31 December 2026, so the order matters.

## Open questions

- What feels too similar today: the skills, the way runs unfold, or the progress between runs?
- What do they like most in Megabonk?
- Which come before quests 27 to 30? The suggestion so far: a new base skill before further merges, since a merge only
  matters once both its skills are at rank 5, and a new skill can show up in any run.

## The ideas

Effort is my estimate from the code: **S** = part of a quest, **M** = about one quest, **L** = more than one. The numbers are starting points, not balanced.

**New stats**

| Name and rule                                                                                                               | From        | New decision                             | Effort |
| --------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------- | ------ |
| **TEMPERATURE**: better chest rarity and more +1 PROJECTILE offers, but a small hallucination chance even below 80% context | Luck        | How much chaos to accept for better loot | M      |
| **LOG LEVEL**: each pick adds 8% enemy HP and spawns and 15% XP                                                             | Cursed Tome | Making the run harder on purpose         | S      |
| **STACK TRACE**: when hurt, Hakui throws part of the damage at everything near                                              | Thorns      | Taking a hit can be a plan               | S      |

**Upgrades**

| Name and rule                                                            | From             | New decision                                                              | Effort |
| ------------------------------------------------------------------------ | ---------------- | ------------------------------------------------------------------------- | ------ |
| **TRY/CATCH**: absorbs one hit, back after 10 s unhurt (8, 6)            | Shield           | Retreat to recharge or press on                                           | S      |
| **FAIL FAST**: +40% damage to enemies above 90% HP                       | Tactical Glasses | Favours wide skills over focused ones                                     | S      |
| **LONG THINK**: standing still builds up to +60% damage, moving drops it | Idle Juice       | Stand or dodge, every second                                              | S      |
| **HOT PATH**: damage rises with move speed above the start value         | Calcium          | Makes speed an attack build under the existing cap                        | S      |
| **POM.XML** (a rule): a run holds at most 4 kinds of upgrade             | Tome slots       | The first four picks shape the build; needed once there are more upgrades | S      |

**Skills**

| Name and rule                                                                                                 | From             | New decision                            | Effort |
| ------------------------------------------------------------------------------------------------------------- | ---------------- | --------------------------------------- | ------ |
| **BISECT**: a cut that jumps between enemies and halves each one's current HP (elites lose 5%), never killing | Execute weapons  | Useless alone, strong with a finisher   | M      |
| **THREAD POOL**: a whirl that drags enemies together for 1.5 s                                                | Black Hole       | Sets up Bash; its timing decides fights | M      |
| **TAIL -F**: a burning trail of log lines behind Hakui                                                        | Flamewalker      | Your route becomes the weapon           | M      |
| **BREAKPOINT**: drops a mine; the first enemy on it freezes with its neighbours, then takes damage            | Mines, freeze    | Leading the swarm over a spot           | M      |
| **PING**: a packet flies out and back to where Hakui is now, hitting both ways                                | Returning weapon | Moving steers the return                | M      |

Let only two or three pairs among these merge, chosen for being guessable: THREAD POOL with Bash, or TAIL -F with Edit.

**Artifacts** (only three exist, so two builds in a run nearly use them up)

| Name and rule                                                                                     | From                    | New decision                           | Effort |
| ------------------------------------------------------------------------------------------------- | ----------------------- | -------------------------------------- | ------ |
| **SPREADSHEET**: tokens lying uncollected near Hakui add damage, up to +60%; pickup radius halved | Damage per gold carried | Level up now or leave XP as ammunition | M      |
| **MARKDOWN DOC**: upgrades count twice, skill ranks cost 25% more context                         | Trade-off items         | Few skills with many upgrades          | M      |
| **SLIDE DECK**: 10 s at double fire rate, then 3 s of silence, repeating                          | Timed effects           | Playing to a rhythm                    | S      |
| **SURVEY**: level-ups show 4 cards, but one is face down                                          | Rarity gambling         | Known value against a gamble           | M      |

**Rule files and unlocks**

| Name and rule                                                                                                              | From            | New decision                 | Effort |
| -------------------------------------------------------------------------------------------------------------------------- | --------------- | ---------------------------- | ------ |
| **permissions.md**: per run, a few RETRY (new cards) and DENY (card gone for the run), one key each                        | Refresh, Banish | Steering toward a merge      | S      |
| **CHANGELOG.md**: about 15 tasks, each adding a skill, upgrade or artifact to the pool ("kill an elite without being hit") | Quests          | A goal beyond surviving      | M      |
| **.gitignore**: before a run, exclude up to 2 things from the offers                                                       | Toggler         | Building the deck beforehand | M      |
| **MAN PAGES**: lists merges found, never how many remain; rare `// TODO` lines in the floor's code hint at one             | Secrets         | Makes merges a hunt          | M      |

**Playable models** (Upos, Feeble and an all-rounder are already on your later list)

| Name and rule                                                                                      | From            | New decision                  | Effort |
| -------------------------------------------------------------------------------------------------- | --------------- | ----------------------------- | ------ |
| **Krumb**, a tiny offline model: 60k context, never hallucinates, starts with Subagent             | Unique passives | Compacts early and often      | M      |
| **Murmur**: always hallucinates 25% of shots, but stray shots deal triple damage; starts with Bash | Risk passives   | Turns context rot into a goal | M      |
| **Intern**: every level also gives a random small stat, sometimes a bad one; starts with Edit      | Dicehead        | Adapting instead of planning  | M      |

The first one also pays for the model select screen.

**Run modifiers and map events**

| Name and rule                                                                                                                                    | From                         | New decision                        | Effort               |
| ------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- | ----------------------------------- | -------------------- |
| **CI PIPELINE**: a marked circle; stay 6 s in the swarm, then pick 1 of 3 small stats; leaving drains it                                         | Charge Shrine                | Hold ground in a game about running | M                    |
| **TECH DEBT**: a terminal gives 3 level-ups now for +15% enemy HP and spawns all run (agreed 2026-12-24)                                         | Greed Shrine                 | Power now against trouble later     | S, after CI PIPELINE |
| **MERGE CONFLICT**: a fence closes with two elites; win for a chest that is at least MINOR                                                       | Challenge Shrine, Boss Curse | Choosing your own boss fight        | M                    |
| **COPY-PASTE**: doubles one upgrade and deletes a random other                                                                                   | Microwave                    | Betting on your build               | S, after CI PIPELINE |
| **LAUNCH FLAGS**: before a run, `--fail-fast` (one hit ends it), `--turbo` (double scaling and XP) or `--small-window` (60k), for 1.5x to 2x PRs | Challenges                   | The player picks the difficulty     | M                    |

### Top 8, by variety gained for the effort

1. **CI PIPELINE**: the first reason to stand somewhere. It builds the map-event frame that TECH DEBT and COPY-PASTE reuse.
2. **TECH DEBT**: nearly free after 1, and a real choice several times a run.
3. **BISECT**: changes what every other skill is worth, instead of adding one more damage source.
4. **THREAD POOL**: makes existing skills play differently and is a natural merge partner for Bash.
5. **LONG THINK, HOT PATH and TRY/CATCH as one quest, with POM.XML**: three small upgrades that pull in different directions; today's four all simply help.
6. **permissions.md**: small, and needed before the pool grows, or merges become luck.
7. **Murmur** (later, with every other playable model): one passive turns the game's own signature mechanic upside down.
8. **SPREADSHEET**: the most unusual artifact, built on tokens, garbage collection and the token-eating elite you already have.

**Order I suggest:** 6 and 5 first, then 1 and 2, then the skills. LAUNCH FLAGS and CHANGELOG.md come next, once there is enough content to unlock.

**Effect on quests 27 to 30:** a merge gives a new skill only to players who already hold both parents at rank 5, while a new base skill changes every run. I would build BISECT or THREAD POOL before more than one of the four open merge candidates.

**Assumptions:** the keys for RETRY and DENY, all numbers and all names are open for the person to change. I did not check the names against trademarks.

## Megabonk now

Steam page: 20 characters, 70+ items, 240 quests, released 18 Sep 2025. The wikis count 21 characters, 30 weapons, 23 tomes and 85 items.

#### Stats ([megabonk.org/guides/stats](https://megabonk.org/guides/stats/), reviewed for v1.0.69 on 11 Aug 2026)

| Group        | Stats                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Defence      | Max HP; HP Regen (per minute); Overheal (HP above max); Shield (absorbs first, recharges after 5 s unhurt); Armor (% reduction, diminishing, under 100%); Evasion (% full dodge, diminishing, under 100%); Lifesteal (% chance of 1 HP per attack, above 100% of 2); Thorns (damage back to attackers) |
| Offence      | Damage; Crit Chance (above 100% = overcrit); Crit Damage; Attack Speed; Projectile Count; Projectile Bounces (certain weapons only)                                                                                                                                                                    |
| Weapon shape | Size; Projectile Speed; Duration; Knockback; Damage to Elites                                                                                                                                                                                                                                          |
| Movement     | Movement Speed; Extra Jumps; Jump Height                                                                                                                                                                                                                                                               |
| Economy      | Pickup Range; XP Gain (cap 10x); Gold Gain; Silver Gain; Luck (better reward rarity, not combat rolls)                                                                                                                                                                                                 |
| Run          | Difficulty (enemy HP, speed, damage, spawns); Elite Spawn Increase; Powerup Multiplier; Powerup Drop Chance                                                                                                                                                                                            |

#### Weapons ([bloxodes weapons](https://bloxodes.com/wiki/megabonk/weapons))

| Type           | Weapons                                                                                                                                                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| From the start | Sword (sweep), Bone (bouncing), Bow (piercing), Firestaff (exploding fireball), Lightning Staff (chains), Flamewalker (fire trail), Chunkers (orbiting rocks)                                                                            |
| Projectile     | Revolver (ricochet), Bananarang (returns), Axe (spinning, lingers), Slutty Rocket (homing), Wireless Dagger (homing, bounces), Dexecutioner (2% execute), Sniper Rifle and Shotgun (hand-aimed), Dice (a six adds permanent crit chance) |
| Area           | Aura (constant field), Aegis (blocks, then shockwave), Mines, Black Hole (pulls in), Tornado (pushes), Poison Flask, Frostwalker (freezes), Dragon's Breath (flame stream), Space Noodle (tether)                                        |
| Melee          | Katana (auto-target), Hero Sword (slash plus ranged slash), Corrupted Sword (stronger at low HP), Scythe (elite kills charge it)                                                                                                         |
| Growth         | Blood Magic (kills raise max HP)                                                                                                                                                                                                         |

- **Upgrades:** each weapon has its own list of upgradable stats, and a weapon upgrade touches only that weapon. A tome raises one stat for the whole character.
- **Rarity:** factors are Common 1x, Uncommon 1.2x, Rare 1.4x, Epic 1.6x, Legendary 2x ([gurugamer](https://gurugamer.com/pc-console/megabonk-complete-weapon-and-tome-upgrades-guide-25658), v1.0.7, old).
- **Slots:** at most 4 weapons and 4 tomes.
- **Merges:** none of the pages I read mentions weapons merging (my reading, not a confirmed absence).

#### Tomes, base value per level ([bloxodes](https://bloxodes.com/wiki/megabonk/tomes), [megabonk.org](https://megabonk.org/database/tomes/))

| From the start                                                                                                                                                                                                           | To unlock                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Agility +15% speed; Cooldown +7.5% attack speed; Damage +0.08x; Evasion +10%; Golden +12% gold; Health +25; Knockback +20%; Precision +7% crit; Projectile Speed +15%; Regen +40/min; Shield +25; Silver +12%; Size +10% | Armor +12%; Attraction +75% pickup; Bloody +10% lifesteal; Chaos (random stat); Cursed +3.5% difficulty; Duration +15%; Luck +8% (v1.0.49 notes; megabonk.org still says 7%); Quantity +1 projectile; Thorns +15; XP +7% |

#### Items, all 85 ([bloxodes](https://bloxodes.com/wiki/megabonk/items), updated 18 Nov 2026)

| Rarity         | Items                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Common (22)    | Moldy Cheese (40% poison); Borgar (2% per kill: healing burger); Wrench (shrines 4% faster, 7.5% better); Clover (luck +10%); Time Bracelet (XP +8%); Slippery Ring (evasion +15%); Golden Glove (kill gold +15%); Gym Sauce (damage +10%); Oats (HP +25); Medkit (regen +45); Turbo Socks (speed +15%); Tactical Glasses (+20% vs enemies above 90% HP); Battery (attack speed +8%); Forbidden Juice (crit +10%); Cursed Doll (curses for 30% max HP/s); Boss Buster (+15% vs elites and bosses); Key (10% free chest); Ice Crystal (7.5% freeze); Skuleg (difficulty +7%); Ghost (interactables summon ghosts); Cactus (thorns fire when hurt); Old Mask (elites +15%)                                                                                                                                                    |
| Rare (21)      | Red Credit Card (+2.5% damage per chest); Golden Shield (gold when hurt); Thunder Mitts (lightning, 10 s cooldown); Feathers (extra jump); Electric Plug (shock when hurt); Coward's Cloak (speed, more when hit); Unstable Transfusion (35% Bloodmark); Beer (damage +20%, HP -5%); Beacon (charged shrines heal, +2 shrines); Backpack (+1 projectile); Phantom Shroud (a dodge doubles the next attack); Campfire (heals standing still); Brass Knuckles (+25% vs near enemies); Demonic Blade (crits 25% to heal); Demonic Blood (+0.5 max HP per kill, 200 stacks); Echo Shard (12% extra XP shard); Moldy Gloves (poison cloud); Golden Sneakers (gold per metre); Idle Juice (standing still, up to +100% damage); Leeching Crystal (HP +50, regen -50%); Pumpkin (8 more pots, +18% pot rewards)                    |
| Epic (20)      | Beefy Ring (damage from max HP); Green Credit Card (+2% luck per chest, prices +10%); Spiky Shield (armor feeds thorns); Scarf (+50% airborne); Slurp Gloves (blood magic burst, heals); Mirror (reflects, brief invulnerability); Turbo Skates (speed becomes attack speed); Slutty Cannon (20% missiles on kill); Shattered Knowledge (flying XP damages); Quin's Mask (thorns explode); Toxic Barrel (poison when hurt); Gas Mask (armor per poisoned enemy); Gamer Goggles (stronger at low HP); Eagle Claw (+66% vs airborne, launches); Demonic Soul (+0.1% per kill, max +100%); Bob (Dead) (a helper per 14 units moved); Grandma's Secret Tonic (crits explode); Cursed Grabbies (difficulty +10%, HP x0.8, cursed magic); Kevin (25% he punches you, setting off "when hurt" items); Bob's Light (periodic blast) |
| Legendary (22) | Overpowered Lamp (one more on-hit roll); Za Warudo (stops one death, breaks); Big Bonk (2% for 20x); Spicy Meatball (25% explosions); Ice Cube (20% ice); Giant Fork (crit +15%, megacrits); Power Gloves (8% knockback blast); Lightning Orb (25% stun lightning); Chonkplate (overheal to 75%, lifesteal +20%); Dragonfire (15% fire); Sucky Magnet (pulls XP regularly); Holy Book (healing damages); Speed Boi (below 50% HP a hit slows time, doubles damage); Energy Core (orbs); Anvil (one more stat per weapon upgrade); Soul Harvester (2 souls per kill); Joe's Dagger (1% execute, +1% damage each); Bloody Cleaver (lifesteal marks enemies); Golden Ring (unknown); Snek (4 poison stacks, 5% burst); Pot (weapon cap +10, less per copy); Wizard's Hat (the same for tomes)                                  |

**Rarity conflict:** [megabonk.org](https://megabonk.org/database/items/) counts 27/24/12/22. It disagrees on 19 items and agrees on every Legendary:

- Common there: Beefy Ring, Beer, Bob, Brass Knuckles, Campfire, both Credit Cards, Electric Plug, Feathers, Scarf.
- Rare there: Golden Glove, Gym Sauce, Slippery Ring, Time Bracelet, Wrench, Quin's Mask, Mirror, Slurp Gloves, Spiky Shield.

#### Characters ([bloxodes](https://bloxodes.com/wiki/megabonk/characters))

| Character         | Weapon          | Passive                                              |
| ----------------- | --------------- | ---------------------------------------------------- |
| Fox (start)       | Firestaff       | +1.5% luck per level                                 |
| Sir Oofie (start) | Sword           | +1% armor per level                                  |
| Megachad          | Aura            | flex blocks a hit and stuns, +2.5% damage each       |
| CL4NK             | Revolver        | +1% crit chance per level                            |
| Ogre              | Axe             | +1.5% damage per level                               |
| Calcium           | Bone            | speed becomes damage                                 |
| Monke             | Bananarang      | climbs walls, +2 HP per level                        |
| Tony McZoom       | Wireless Dagger | moving charges a shock, +2% pickup per level         |
| Athena            | Aegis           | +2 thorns per level, faster attacks without a shield |
| Bush              | Sniper Rifle    | marks enemies to explode, +1% crit damage per level  |
| Amog              | Poison Flask    | poisoned enemies explode and spread it               |
| Spaceman          | Black Hole      | +5% XP, +1.5% per level                              |
| Bandit            | Dexecutioner    | +1% attack speed per level                           |
| Ninja             | Katana          | +0.5% evasion per level, dodges can execute          |
| Vlad              | Blood Magic     | +5% lifesteal, +1% per level                         |
| Sir Chadwell      | Corrupted Sword | +1% difficulty per level                             |
| Robinette         | Bow             | more damage the more gold she carries                |
| Birdo             | Tornado         | glides, +1% airborne damage per level                |
| Noelle            | Frostwalker     | +0.75% size per level, damage per frozen enemy       |
| Dicehead          | Dice            | one random stat per level                            |
| Roberto           | Scythe          | a free chest every 60 s, slowing to 120 s            |

#### Unlocks and what lasts between runs

Sources: [unlocks](https://megabonk.org/guides/unlocks/), [toggler](https://megabonk.org/guides/unlocks/toggler/), [showgamer, Oct 2025](https://showgamer.com/en/prohozhdeniya-igr/3519-prohozhdenie-megabonk-gayd-po-igre)

- **Quests open things, Silver buys them.** Examples: Dexecutioner needs 12,500 Sword kills, the XP Tome 20 pots in one run, Vlad a cleared Desert Tier 2. Listed weapon prices run from 9 to 33 Silver.
- **Silver** comes mainly at the end of a run, plus small amounts from quests and silver pots.
- **Shop by quests done:** Refresh 20, 3rd weapon slot 25, Skip 30, 3rd tome slot 35, Banish 40, 4th weapon slot 45, 4th tome slot 55. Refresh, Skip and Banish cost 8/15/24/33/43/55 Silver.
- **Toggler** (switches unlocked content out of the pools) needs 40 bought unlocks. Its price is disputed: 4 or 50 Silver. Slot prices conflict too (25 to 55 for the first extra slot, 125 to 135 for the second).
- **Hats and skins** come from achievements.
- **Challenges** give +1% permanent Silver gain on first completion.

#### What changes a run

Sources: [shrines](https://megabonk.org/guides/mechanics/shrines/), [timer](https://megabonk.org/guides/mechanics/timer/), [microwave](https://megabonk.org/guides/mechanics/microwave/), [challenges](https://megabonk.org/guides/challenges/), [bosses](https://megabonk.org/guides/bosses/)

| Thing                          | Rule                                                                                                                                                                                               |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Charge Shrine                  | Stay in the circle, then pick 1 of 3 stats. The golden one offers only Legendary. Sources differ on whether leaving resets or drains the charge                                                    |
| Greed Shrine                   | +5% difficulty for money                                                                                                                                                                           |
| Boss Curse                     | One more boss copy, one more chest                                                                                                                                                                 |
| Challenge Shrine               | Beat the summoned enemies for a chest                                                                                                                                                              |
| Shrine of Succ / Moai          | Pulls in all XP / offers 2 to 3 items                                                                                                                                                              |
| Shady Guy                      | Merchant whose hat colour shows the rarity                                                                                                                                                         |
| Microwave                      | Copies one item and destroys a random one of the same rarity; 3, 2, 2 or 1 uses by rarity                                                                                                          |
| Chests                         | Start at 30 gold, dearer each time; an item can be banished from a chest                                                                                                                           |
| Stage                          | Minibosses at 3:00 and 8:00, swarms at 4:00 and 7:00, boss portal before 10:00, then an endless Final Swarm that gets harder (freeze immunity from 20:00)                                          |
| Maps                           | Forest and Desert have Tiers 1 to 3 with 1 to 3 stages; Graveyard has a crypt with 4 keys and a countdown                                                                                          |
| Bosses                         | Lil Bark, Chadbark, Bark Vader, Anubis, Spooky Steve, Big Bob; hidden ones: Bandit, Bush                                                                                                           |
| Challenges (Silver 1.5x to 2x) | No damage taken; 5x scaling with cheap chests; no moving; fog; no items; reversed controls; 6:00 or 4:15 limit; no weapons; enemies at 1.25x, 1.5x or 2x; lava floor; double swarm; larger enemies |

## How reliable the research is

- **Version the facts hold for: v1.0.69 (hotfix, 4 Feb 2026).** The newest developer post in Steam's feed is "H A T S" (v1.0.64, 25 Jan 2026), edited for v1.0.65 and v1.0.69. I found nothing newer up to 24 Dec 2026. A fan tracker that says it checked on 21 Dec 2026 agrees, and knows of no roadmap or end-of-development statement.
- **Best source:** the developer's patch notes from v1.0.12 on, read as raw text (the long posts were cut near the end). Everything else is **fan wikis read through a summarising fetch tool**, so check a number before copying it.
- **megabonk.wiki now redirects to megabonk.org**, which calls itself an independent, unofficial player wiki.
- **Not found or only partly found:**
  - Exact effects and durations of the temporary power-ups.
  - Weapon and tome level caps (only the Chaos Tome's 99).
  - Silver amounts per quest or run.
  - Graveyard challenges. The challenge list is incomplete: patch notes name "Minimalist", which the table lacks.
  - What the Golden Ring item does (both wikis say unknown).
- **Blocked pages:** Destructoid, Pro Game Guides, inkl and the large Steam guide refused the fetch. Shop prices therefore rest on an October 2025 guide and search summaries.
