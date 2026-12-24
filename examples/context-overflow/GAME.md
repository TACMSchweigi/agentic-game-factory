# Context Overflow

You play Hakui, a small coding agent dropped into a legacy Java codebase: survive endless waves of
exceptions, collect tokens to level up, and keep your context window from overflowing.

Built by Manuel (directing) and Claude Code (building) over the holidays, until 31 December 2026.
Input: keyboard. Works with a coding agent: every day.

## Reference games

- [Vampire Survivors](https://store.steampowered.com/app/1794680/): steal the auto-attack loop,
  XP gems and the "pick 1 of 3" level-up that snowballs into a screen-clearing build.
- [20 Minutes Till Dawn](https://store.steampowered.com/app/1966900/): steal the tight run length
  and short, readable upgrade choices.
- [Brotato](https://en.wikipedia.org/wiki/Brotato) (link unchecked): steal the meta layer between
  runs and stat-focused upgrades.

## Core loop

1. Move through the codebase. Your skills fire on their own whenever their rate limit has cooled
   down.
2. Exceptions swarm you. Killing them drops tokens.
3. Tokens fill the XP bar. A level-up pauses the game: pick 1 of 3 skills or upgrades.
4. Every skill rank takes up context. Near a full window, your skills start to hallucinate. When
   it overflows, you have to compact.
5. Survive as long as you can, 30 minutes at most. When your HP hits 0, the session crashes, the
   run pays merged PRs, and you start a new run.

## Mechanics (v1)

- **Hakui** (the only model in v1): fast and fragile. Starts with Grep. Original design, not based
  on any existing logo or mascot: a small rounded terminal-cursor creature with two pixel eyes,
  terracotta body, blinking `_` antenna.
- **Tokens = XP.** Dropped by enemies and pulled toward the player within a pickup radius. The XP
  needed per level grows with each level.
- **Rate limit = cooldown.** Every skill has its own cooldown. The HUD shows each skill as an icon
  with a radial cooldown sweep, and each owned upgrade as an icon with its count in the bottom-left
  corner. On the pause screen, hovering one with the mouse shows what it does now.
- **Level-up cards show the change:** every value a pick changes, the value before in red and after
  in green; a value it leaves alone stays in the text colour. Context is neither gain nor loss:
  both its values show in the context bar's blue.
- **Rank 5 specials:** Grep's beam echoes, every 3rd Edit swipe cuts all four ways, every 3rd Bash
  blast leaves a burning field, and every 2nd Subagent burst spirals out wide and spins faster.
- **Hits read at a glance:** a hit enemy shows its damage as a number that floats up and fades, and
  a hurt Hakui flashes red while its invulnerability lasts.
- **Drops:** killed enemies now and then drop HOTFIX (heals), GIT PULL (pulls in every token on
  the field) or KILL -9 (kills every enemy on screen), each at most once per 60, 90 or 120 s, so
  a late-game swarm does not flood the field with them. The last elite alive drops a RELEASE chest that opens as PATCH, MINOR
  or MAJOR: it shakes, bursts open in light and sparks, and one slot-machine reel per upgrade lands
  on the skill rank or upgrade it grants, 1, 2 or 3.
- **Context window.** It holds 100k. Every skill rank costs context (see below), and the HUD shows
  a bar for it.
  - Above 80% full, **context rot** sets in: each shot may fire in a random direction
    ("hallucination"), at a chance rising linearly from 15% just past 80% to 40% at 100%. A
    hallucinating Subagent drone misses, goes faint and hits nothing for 3 s.
  - A level-up card that would push context past 100% is marked `OVERFLOW` beside its rank. Picking
    it opens **/compact**, which counts the pick as taken (Grep 4 > 5 shows as rank 5): halve the
    ranks (rounded down) of one of the three skills taking the most context, then pick 1 of 3 random **summaries**, kept for the run: DAMAGE +8%, RATE LIMIT -6%,
    AREA +10% (Bash radius, Edit blade, drone orbit, Grep beam width) or TOKENS +10% XP. A summary
    picked again adds 90% of its last step. Rarely (5%, once per run) +1 PROJECTILE takes a
    summary's place: a second Grep beam at the next enemy, an Edit swipe behind Hakui, a Bash blast on the
    next-densest cluster, one more drone and a second SED swipe off the first one's path, for 15% less
    damage. Then the card applies, or /compact repeats while it still overflows. Esc or Backspace steps back a screen. RELEASE chests roll only picks that fit. On the
    pause screen, the context bar's tooltip explains context and lists the summaries taken.
- **Merge:** with Grep and Edit both at rank 5, the overflowing pick counted, /compact's first card merges them into
  **SED** at rank 1, then a summary follows as ever. SED replaces both for the rest of the run: a crescent 56 px
  wide that flies 300 px at the nearest enemy every 0.9 s, hits each enemy in its path once, up to its pierce, and
  throws it back. At rank 5 every swipe flies again. Its first rank costs 20k and each later one 14k, 76k at rank 5
  against 90k for the two. At rank 1 it deals less than they did together, at rank 5 half as much again.
  Not every pair merges: which ones do is for the player to find out, so the game only says that some do. A run can hold
  two merges that share no skill.
- **XARGS:** Grep and Bash merge into it the same way. Every 1.2 s a beam flies at the nearest enemy, and each of the
  first 3 to 8 enemies it hits sets off a blast 24 px around. A shot hits an enemy once at most. At rank 5 an enemy
  that a blast kills sets off one more. It clears swarms, and against a lone elite it is weaker than the two it
  replaces. 20k at rank 1, 80k at rank 5, against 115k for the two; without context.md it takes Grep 5 and Bash 4, a
  full 100k window, and Bash's 5th rank as the pick that overflows.
- **HP.** Enemies deal damage on contact, followed by a short invulnerability window.
- **System.exit(0):** at 30:00 it comes in from off-screen, faster than any Hakui, through GC
  pauses and KILL -9, and ends the run on contact, as Death does in Vampire Survivors.
- **Merged PRs:** a crash pays 1 per full minute survived, 1 per 500 kills and 10 more when
  System.exit ended the run: about 7 for a 5-minute run, about 70 for a full one.
- **Rule files:** after a crash, Enter opens `.rules/`, where merged PRs buy permanent bonuses one
  rank at a time, each rank dearer and none larger than the last: `performance.md` (+10/5/5% move
  speed, 15/25/40 PRs), `caching.md` (+25/15/10% pickup radius, 15/25/40), `review.md` (+5/5/5%
  damage, 20/35/55), `scope.md` (+10/5/5% area, 20/35/55), `critical.md` (5/5/5% crit chance, a
  crit deals 2x and its number shows amber, 20/35/55), `context.md` (+20/10/10k context,
  40/60/90), `retry.md` (a revive per run at half HP with 2 s invulnerability, 40/80) and
  `permissions.md` (2/3/4 ASK and as many DENY per run, 30/50/75). Rank 1
  of all eight costs 200, about 9 runs of 10 to 15 minutes; every rank 955, about 48.
- **ASK and DENY** (`permissions.md`), on a level-up's cards only: ASK deals three new ones, DENY removes the highlighted
  one for the rest of the run, from chests too, and deals another in its place. Neither spends the level-up. A denied
  skill keeps its ranks and gains no more.
- **Build site:** once per run, at a random time between minutes 2 and 6, a fenced site opens
  off-screen and an arrow points to it. It holds a Java method with 3 empty slots and 5 loose
  lines: the 3 it needs and 2 decoys that look right but make it do the wrong thing. Hakui shoves a
  line by walking into it, diagonally too, at 40% speed. The first line in takes slot 1, wherever it
  comes from, the next one slot 2. With every slot full it compiles: the right lines in the right
  order build, anything else shows javac's error or a failed test and throws the lines back. Standing
  1.5 s on the RESET pad in the fence's corner sends them home without a build. The swarm keeps
  coming.
- **Wild build site:** at a random time between minutes 10 and 16 a second site takes the first one's
  place, built or not, once that is off-screen: an unfinished algorithm with 4 to 7 parts missing and
  no decoys. Hakui shoves at 75% speed. A failed build says how many lines are in a wrong
  slot and punishes with one of three at random: the build log takes 15k context (30k at most) until a
  build succeeds, every wrong line bursts out as 2 NullPointerExceptions and a CheckedException, or
  the pipeline blocks every skill for 3 s. A build offers the owned artifact at its wild values, a
  second one at its mild values, or neither.
- **Artifacts:** a build offers one at random, for the rest of the run, take it or leave it: React
  component (rate limit -25%, move speed -15%), HTML page (area +40%, damage taken +50%) or Diagram
  (damage +40%, XP -25%). Wild, the same three are rate limit -40% and move speed -30%, area +80% and
  damage taken doubled, or damage +80% and XP -50%. Each shows as an icon in the bottom-right corner.
- **Skills** (ranks 1 to 5, rate limit and context cost per rank):
  - **Grep:** fires a piercing beam at the nearest enemy. Each rank adds pierce and damage.
    Context: 8k per rank.
  - **Edit:** a short arc swipe in the direction you are moving. Each rank widens the arc and adds
    damage. Context: 10k per rank.
  - **Bash:** an explosion on the densest enemy cluster within range. Each rank adds radius.
    Context: 15k per rank.
  - **Subagent:** drones orbiting the player that damage enemies on contact. Each rank adds one
    drone. Context: 12k per rank.
- **Upgrades** (no context cost): Faster inference (+move speed, capped at 155 px/s: from HYPER on a
  RuntimeException is faster), Larger retrieval (+pickup
  radius), Higher tier (-10% rate limit on all skills), Uptime (+max HP and a heal). Three ask for a way to move:
  LONG THINK (standing still for 2 s builds up +20% damage a pick, 3 picks at most, and a step drops it), HOT PATH
  (while moving, each pick adds half the speed gained since the start as damage; offered only once Hakui is faster) and
  TRY/CATCH (a shield catches one hit whole, stun included, and is back after 10, 8 or 6 s unhurt; not System.exit).
- **POM.XML:** a run holds at most 4 kinds of upgrade; after that, level-ups and chests offer only those.
- **Enemies, Java world:**
  - **NullPointerException:** small and weak, comes in swarms.
  - **RuntimeException:** tiny, weak and faster than Hakui, alone or in pairs. Close by it folds its wings, then
    dives straight at where Hakui stood.
  - **CheckedException:** medium speed and tanky, worth more tokens. Its hit knocks Hakui back and
    stuns it a little longer than the invulnerability after a hit; no new stun within 1.5 s of
    the last one ending.
  - **AbstractFactoryFactory:** slow, and spawns NullPointerExceptions every few seconds, now and
    then a tougher exception. It should be the priority target.
  - **IndexOutOfBoundsException:** keeps its distance and shoots straight, non-homing projectiles. From
    7:00 it fires three at once: one straight at Hakui, a faster one to where Hakui is headed, and an
    amber one toward a point behind Hakui that turns homing halfway there, for 3 s.
  - **ClassCastException:** hits hard, and dodges the first hit by teleporting closer to Hakui,
    never onto it.
- **Elites:** Java Errors, far tougher than any exception, each with an HP bar. The first comes between
  2:00 and 3:00, the next one 2 to 3 minutes after the last one died. Nothing pushes them, and one that
  Hakui outruns comes back at the screen edge it runs toward, with the HP it had.
  - **StackOverflowError:** a recursive charge. It shows its path, then dashes about 200 px, in round
    one once, then twice, three and four times; then it stands dazed for 2.5 s and takes double damage.
    At 75, 50 and 25% of its HP it splits into two with the HP left, up to 8, and every copy charges:
    which one to fight first is the fight. No single hit skips a split.
  - **OutOfMemoryError** (from 5:00): slow and huge. It eats tokens within 120 px, one every 0.5 s and 30
    at most, heals 10 HP and swells with each, and leaves all it ate when it dies. Every 6 s a 90 px
    circle fills around it for 1.2 s and bursts for 20 damage. Then an aftershock follows within 400 px: a
    60 px circle fills for 1 s where Hakui stood at the burst, and bursts for 20 more.
- **Spawn director:** spawns enemies just off-screen around the player. Spawn rate and enemy mix
  ramp up with time survived. Past minute 5 every minute adds 5% enemy HP (elites too), 1% speed and 3%
  more spawns, and swarms grow past 40; from 10:00 **HYPER** blinks, the timer turns red, and enemies and
  spawns run 15% faster.
- **GC pause:** every 90 s at first, "Stop-the-world" flashes on screen and every enemy freezes for
  1.5 s while the player and the skills keep going. The pause collects garbage: the tokens on the
  field merge into fewer, bigger ones. Past minute 5 pauses come more often, 60 s apart from minute
  15, and from 10:00 every third is a 3 s FULL GC that heals every enemy to full HP.

- **Start screen:** the game opens on a title in the look of Vim's intro screen, with START, RULES (`.rules/`)
  and SETTINGS, the music playing. The settings are kept in the browser: sound and music volume, bright flashes,
  screen shake, damage numbers and pausing when the window loses focus; fullscreen is a switch that a reload
  resets. Ending a run from the pause screen pays its merged PRs and shows its summary, as a crash does.

## Controls

- WASD or the arrow keys: move.
- Attacks fire automatically.
- 1, 2, 3 (or arrow keys and Enter): pick a level-up or compaction option. With `permissions.md`, R asks for new
  level-up cards and X denies the highlighted one.
- Enter or Space: skip a RELEASE chest's animation ahead, then close it.
- Esc or P: pause and go on; there, T ends the run. In fullscreen the browser takes Esc to leave it, which pauses too:
  P pauses and Backspace steps back without leaving it.
- Title: Up/Down (or W/S) select, Enter opens, Left/Right (or A/D) change a setting, Esc or Backspace goes back. M mutes everywhere.
- R: new run after a crash. T: back to the title. Enter on the crash screen opens the rules: Up/Down (or W/S) select,
  Enter buys, Esc or Backspace goes back.

## Art direction

- **Canvas:** the example's setup (1920x1080, `Scale.FIT`, a 960x540 art grid at zoom 2), so a
  swarm has room on screen. The camera follows the player across an endless tiled floor.
- **Palette:**
  - Dark IDE background `#1e1f22`.
  - Faint code glyphs on the floor tiles `#42454b`; solid blocks of code stand on it as raised slabs.
  - Hakui terracotta `#d9774b`.
  - Exceptions by role: error red `#e05555` runs at Hakui, steel and dark red is the tank, violet `#9a6fd8`
    are the tricky two.
  - Tokens in Java blue `#5382a1`.
  - HUD text `#bcbec4`.
- **Sprites:** 16x16, with enemies up to 36x32 and elites up to 46x40. Everything is drawn in code as character grids
  baked into textures at boot. Each exception is a creature told apart by its outline (quest 31 describes the six),
  the elites show `SOE` and `OOM`, System.exit is a pale box with `EXIT`.
- **Sound:** synthesized in code, as in the example: pickup blip, hit tick, level-up chime,
  compaction whoosh.
- **Rules:** no names, logos or art from reference games or from real AI products. Model names are
  original parodies.

## Not in v1

- More variety (skills, upgrades, artifacts, rule files, models, map events): [IDEAS.md](IDEAS.md), to talk through.
- Other models: Upos (slow, charged "deep think" attack), Feeble, and a balanced all-rounder.
- Plugins as talents.
- Other worlds and their language-themed enemies (JS, C, Rust, Python).
- Bosses, a run timer or win condition (for example "CI green" at minute 10).
- Touch controls, online leaderboard.

## Quests

- [x] 1. Hakui moves across an endless code-tiled floor with the camera following. Done when: a
      test holding D for 1 s sees `window.game.player.x` increase, and a screenshot shows Hakui on
      the tiled floor. Habit: The agent checks its own work. A playtest screenshot caught the
      mirrored NPE glyph before any test could.
- [x] 2. NullPointerExceptions spawn off-screen and chase Hakui. Contact costs HP (HUD bar). At 0
      HP a "Session crashed" screen appears and R starts a new run. Done when: a test with the
      player idle sees `window.game.state === "crashed"` within 30 s, and R resets it to
      `"running"`. Habit: CLAUDE.md as memory. Balance, controls and the pool decision went to the
      game's CLAUDE.md for the next session.
- [x] 3. Grep fires at the nearest enemy on its cooldown and kills it. Enemies and beams come from
      pools. Done when: a test sees `window.game.kills > 0` after 5 s, and the pool sizes stay
      bounded. Habit: Subagents. Five agents built art, skills, tokens, HUD and tests in parallel
      against fixed interfaces; wiring them in found a spawn ring too far out for Grep.
- [x] 4. Killed enemies drop tokens that fly to Hakui inside the pickup radius and fill the XP bar.
      A level-up pauses the game and offers 3 choices from the four upgrades. Done when: a test
      collects enough tokens, sees `window.game.state === "levelup"`, picks option 1 and sees the
      matching stat change. Habit: Test first. Breaking each rule on purpose showed the first
      version of this test passed with kills dropping no tokens.
- [x] 5. Edit, Bash and Subagent join the level-up pool with ranks 1 to 5. The HUD shows each owned
      skill with its rate-limit sweep and a survival timer. The core loop is complete. Done when: a
      test picks each skill once and sees every one of them deal damage, and a screenshot shows all
      four skill icons. Habit: Subagents. Three reviewers found Bash wasting its cooldown on dead
      enemies and tests that passed with their rule broken.
- [x] 6. Share it: the game runs from `dist/` on GitHub Pages. Done when: the Pages URL loads the
      game and the boot test passes in CI. Habit: Ship it. Set the noreply address before the first
      commit: GitHub refused the first push for a private address in older commits.
- [x] 7. Drops: killed enemies now and then drop HOTFIX, GIT PULL or KILL -9, and a RELEASE chest
      that opens as PATCH, MINOR or MAJOR for 1, 2 or 3 upgrades in a row. Done when: a test drops
      each item on Hakui and sees HP rise, every token on the field collected, and every enemy on
      screen gone; and a test opens a chest of each rarity and counts 1, 2 and 3 picks. Habit: Plan
      mode. The plan's chest opened the level-up panel; building it showed that its reels must
      decide the upgrades, as in Vampire Survivors, and the change was named before it was made.
- [x] 8. Context window, part 1: every skill rank costs context, the HUD shows the context bar, and
      context rot above 80% makes 15% of shots go astray. Done when: a test fills context past 80%
      and measures a hallucination rate between 5% and 25% over 200 shots (seeded RNG). Habit:
      Small diffs. Four reviewers found the same stray-direction code in three skills, now one
      `run.stray`.
- [x] 9. Context window, part 2: an overflowing card is marked, and picking it opens /compact:
      halve a skill, pick 1 of 3 summaries, then the pick applies. Screens slide, Esc steps back,
      and on the pause screen the context bar's tooltip explains context.
      Done when: a test that pushes context over 100% sees `window.game.state === "compact"`, steps
      back with Esc, then picks a skill and the DAMAGE summary and sees that skill's ranks halved,
      context reduced, `damageMultiplier` raised and the card's pick applied. Habit: Context
      hygiene. The fresh session knew the game only from GAME.md and CLAUDE.md, which was enough;
      a code review then found Esc re-rolling the summaries, which no test had asked about.
- [x] 10. RuntimeException, CheckedException and AbstractFactoryFactory join the game, and the
      spawn director's enemy mix shifts with time survived. Collisions go through a spatial grid
      only where measuring shows it pays.
      Done when: the game's perf test with 400 enemies keeps Phaser's work per frame under
      16.7 ms at p95, a test sees a factory spawn NullPointerExceptions, and a test sees a
      CheckedException hit push Hakui back and stun it. Habit: Measure first. 300 and 400 enemies
      cost the same 4.5 ms p95, so the spatial grid the plan named could not have helped and was never
      built.
- [x] 11. IndexOutOfBoundsException and ClassCastException join the game, and a factory now and
      then spawns one of them. Done when: a test sees an IndexOutOfBoundsException projectile fly
      straight past where Hakui stood, and a test sees a ClassCastException dodge its first hit by
      teleporting next to Hakui, outside its body. Habit: A skill of your own. Writing the
      `add-enemy` skill first turned quest 10's steps into quest 11's checklist.
- [x] 12. GC pause every ~90 s, plus a white flash on a hit enemy and synthesized sounds. Done
      when: a test fast-forwards to the first GC pause and sees every enemy velocity at 0 for its
      duration, and a screenshot shows the "Stop-the-world" banner. Habit: Git save points. The GC
      pause got its own commit before the flash and sounds, a point to return to if a sound step
      failed.
- [x] 13. Run summary and meta currency: a crash shows time survived, kills and "merged PRs"
      earned. The total is saved in `localStorage`, parsed in try/catch with a fresh start as the
      fallback. At 30:00, System.exit(0) ends the run. Done when: a test crashes twice and sees the
      total add up after a reload, a corrupted save starts fresh without errors, and a test at
      30:00 sees System.exit reach Hakui through a GC pause and pay 10 PRs more. Habit: Grill me.
      Three questions turned "PRs from time and kills" into a 30-minute cap and rates checked
      against the spawn director's kill counts; the code review found a fast build
      outrunning System.exit, so it speeds up while it chases.
- [x] 14. Rule files: between runs, a rules screen lists `.rules/*.md` files to buy with merged PRs
      for permanent bonuses, up to 3 ranks each: `performance.md`, `caching.md`, `review.md`,
      `scope.md` (area), `critical.md` (crit), `context.md` and `retry.md`. Done when: a test
      buys `context.md`, starts a run and sees the max context at 120k. Habit: Hooks. A hook ran the
      domain tests after every edit to `domain/`: it caught a wrong expectation in a test (rot
      starts at 96k in a 120k window) before any browser ran, and went red on every half-done
      step of a change spread over several files.
- [x] 15. Code blocks: solid blocks of code, syntax-highlighted in the person's IntelliJ Darcula
      colours, stand raised above the floor with a shadow and stop Hakui and enemies. Done when: a
      test walks Hakui into a block and sees it stop at the edge, and a screenshot shows blocks
      standing out from the floor. Habit: Autopilot. The scripted walk proves one way around one
      block; a unit test that walks around every shape from every side covers the rest.
- [x] 16. Artifacts: a build quest in a fenced area of the floor holds loose code blocks that Hakui
      shoves slowly by walking into them; slotted in the right order they compile and solve a
      small problem, and the build unlocks an artifact named like a Claude artifact (a React
      component, an HTML page, a diagram), each a strong bonus with a drawback. Done when: a test
      shoves the blocks into the right slots, sees the build pass and the artifact's bonus and
      drawback apply, and a wrong order does not compile. Habit: Test first. The rules' tests shoved
      every order of every puzzle before anything was drawn; the browser tests prove only the
      wiring.
- [x] 17. The wild build site: at a random time between minutes 10 and 16 a second site opens, an
      unfinished algorithm (such as a binary search or a bubble sort) with 4 to 7 parts missing.
      Hakui shoves its parts at 75% speed instead of 40%, since there are more of them. Its
      build offers the owned artifact upgraded to its wild values (React component: rate limit -40%,
      move speed -30%; HTML page: area +80%, damage taken doubled; Diagram: damage +80%, XP -50%), a
      second artifact at its mild values, or neither; without an artifact, only a mild one. A failed
      build is punished with one of three at random, so it never pays to fail on purpose: the build
      log takes 15k context (30k at most, never past full) until a build succeeds, every line in a
      wrong slot bursts out as 3 exceptions, CheckedExceptions among them, or the pipeline blocks
      every skill for 3 s. Done when: a test builds it and sees the owned artifact at its wild
      values, a test takes a second mild one, and a test fails it once per punishment and sees each
      one apply. Habit: Git save points. The rules got their own commit before anything was drawn;
      running every order through the JDK found a second right answer in the bubble sort, which the
      game would have punished.
- [x] 18. Elites: now and then a Java `Error` (such as `StackOverflowError`, or `OutOfMemoryError`:
      large, slow, a lot of HP) walks in among the exceptions, larger and far tougher, and drops a
      RELEASE chest when it dies, the only source of chests. Done when: a test kills an elite and sees a RELEASE drop where it died, and
      a test of 1000 normal kills sees none. Habit: A skill of your own. The `add-enemy` skill named
      elites from the start but not where an attack of their own belongs; a bot that reacts late then
      showed that walking copies, not dashes, landed most hits.
- [x] 19. +1 PROJECTILE joins the summaries: rare, once per run. Grep fires a second beam at the
      next enemy, Edit swipes a second time behind Hakui, Bash blasts the next-densest cluster and
      Subagent gains a drone. Done when: a test per skill sees the extra projectile hit, and a test
      of 1000 summary offers sees +1 PROJECTILE rarely and never after it was taken. Habit: Test first.
      The browser tests still failed once the code was written: they play the last build, which
      predated it.
- [x] 20. Evolutions through /compact: two skills at rank 5 merge into a new skill at rank 1, with
      a higher context cost per rank than either, yet less context at rank 5 than the two together
      (for example Grep 5 + Edit 5 = 90k into one skill at 20k plus 14k per rank, 76k at rank 5).
      Done when: a test with two rank 5 skills sees the merge offered on /compact, takes it and
      sees both skills gone, the new skill at rank 1 and context reduced. Habit: Grill me. Two rounds of
      questions turned "a new skill" into SED, a flying swipe the person reshaped from the first idea, and
      the push hook caught an import cycle that lint, types and tests had let through.
- [x] 21. Late-game pressure: past minute 5 nothing scales today, so a run at 15:29 with Faster
      inference x7 (243 px/s, four times an NPE) outran every enemy. Enemy HP, speed and spawn
      density keep rising with time survived, Faster inference stops at a cap below the fastest
      enemy, and after minute 10 a HYPER phase speeds up every enemy and the spawns. GC pauses come
      more often with time survived, and from then on every few pauses is a longer full GC that
      heals every enemy to full HP. Done when: a test sees enemy HP and speed at minute 15 above
      minute 5, a test sees move speed stop at its cap, a test sees a wounded enemy at full HP
      after a full GC, and an idle Hakui at minute 15 crashes within 10 s. Habit: Context hygiene.
      One review over quests 15 to 21 found nothing; one reviewer per quest found scaled HP that
      Float32 split rounding made unkillable. The person's playtest is pending.
- [x] 22. GC collects garbage: each GC pause merges the tokens on the field into fewer, bigger
      ones, each worth the XP of the tokens it took in. Done when: a test lays out many small
      tokens, reaches a GC pause and sees fewer tokens on the field with the same total XP.
      Habit: Test first. Both tests failed before the code existed; the code review found the
      OutOfMemoryError's stale prey keeping one token out of every merge, a case no test laid out.
- [x] 23. Attack patterns that add up: from set minutes of a run (picked with quest 21's scaling),
      an enemy kind gains further attacks beside its first. First: IndexOutOfBoundsException fires
      three shots at once, one straight at Hakui, one aimed ahead along Hakui's direction of travel,
      and one that flies to a point behind Hakui, turns homing about halfway there and homes for a
      few seconds. Done when: a test past that minute sees each volley hold the three shots, the
      second land where a moving Hakui was headed and the third turn towards Hakui after it starts
      homing. Habit: The agent checks its own work. A test of the aiming maths showed that a shot at
      Hakui's own speed can never cut it off, so the second one flies faster than planned; the code
      review then found the homing shot hidden behind the first when Hakui walks along its path.
- [x] 24. Background music, synthesized in code like the sounds, looping during a run; M mutes it
      with the sounds. Done when: a test sees the music start with the first key press and M
      silence it. Habit: Small diffs. One oscillator per instrument replaced a node per note and
      left the sound code almost untouched; the person's ear found a wrong note no test could, and the full
      check found a browser warning that the reviews had missed.
- [x] 25. Start screen: the game opens on a title with START, RULES (`.rules/`, until now only
      reachable after a crash) and SETTINGS, worked with the keyboard like the other screens. The
      settings hold the sound and music volume and whatever else the plan finds common and useful,
      such as fullscreen, and are saved in `localStorage`. The crash and pause screens lead back to
      it. Done when: a test starts a run from the title, a test buys a rule from the title and sees
      it apply in the next run, and a test changes a volume and finds it kept after a reload.
      Habit: Test first. The seven tests failed on the old build, yet the bugs that hurt lay outside them: a screenshot
      showed T skipping the summary, and the code review found that browsers take Esc in fullscreen, which trapped the
      player in the settings. The person played it and confirmed fullscreen with a real Esc.
- [x] 26. XARGS: Grep and Bash merge on /compact into a beam that sets off a small blast on every enemy it hits, from
      one table of merges that later ones join. Done when: a test sees the merge offered, takes it and sees XARGS deal
      damage, and a test per rule sees each enemy hit once a shot, the pierce, the chain, +1 PROJECTILE and context rot. Habit: Test first. The test for a
      skill that a merge takes away found enemies left with NaN HP, unkillable, by a burning field that outlived Bash;
      a reviewer then found a test in another file that listed every skill by hand.
- [x] 31. Exceptions as monsters, before the merges below: each of the six normal kinds becomes a creature a developer
      would imagine, told apart by its outline, instead of a red box with letters. The person picked them from sketches
      (`design/sketches/`: `exceptions.png` to look at, `exceptions.txt` the pixels): NullPointerException a horned blob
      whose mouth is an empty, slashed hole; RuntimeException a small bat with a spark for a tail; CheckedException a
      horned brute behind a `!` shield; AbstractFactoryFactory a hulk with chimneys for horns and `{F}` on its brow;
      IndexOutOfBoundsException a one-eyed flyer with `[ ]` wings; ClassCastException half slime, half robot. Colour by
      role: red runs at Hakui, steel and dark red is the tank, violet are the tricky two. They move in 2 frames,
      the two in the sketches (the person's call: 4 are too many), at a pace that fits the kind (the bat flaps fast, the
      brute stomps slowly), and not all in step. The person approved this plan on 2026-12-24: art in
      `design/art/exceptions.ts`, System.exit keeps its box, habit "The agent checks its own work". Hitboxes and
      stats stay; the sprites grow (NullPointerException 16 to 20 px, factory 28 to 36 px wide), so check that a dense
      swarm stays readable. Done when: a screenshot of a mixed swarm shows all six, a test sees every kind step through
      both movement frames and stand still in a GC pause, and the frame time is no worse than before.
      Habit: The agent checks its own work. The screenshots showed all six kinds, but the person's playtest found the
      two states that looked the same before and after, the spent dodge and the hatch: check a sprite in every state
      of its kind, not only its walk.
- [x] 32. Exceptions that act: 2 frames for what each kind does, as a warning where it helps, from sketches the person
      picked (`design/sketches/acts.png`). NullPointerException opens its mouth wide near Hakui; RuntimeException folds
      its wings, then really dives, straight and faster than it flies (the person's pick over a look alone), so a
      sidestep dodges it; CheckedException rams with its shield on the hit that stuns; the factory spits its exceptions
      out; IndexOutOfBoundsException's eye turns red before it shoots and it squints after; ClassCastException flickers
      between its halves while it can still dodge, and glitches as it teleports. Every kind breaks into its pixels when
      it dies, from a pool. Done when: a test per kind sees its frames when it attacks, spawns, shoots or dodges, and
      never otherwise. Habit: Plan mode. Asking about the dive before drawing turned a picture into an attack while that
      was still one sentence in a plan.
- [x] 33. Upgrades that pull apart, the first of the variety plan: LONG THINK, HOT PATH, TRY/CATCH and POM.XML (rules under
      Mechanics). Done when: a test per rule passes, and screenshots show three cards with icons, a glow that grows while
      Hakui stands, and a shield that breaks on a hit and comes back. Habit: Grill me. Asking what felt weak in
      the idea list before planning changed TECH DEBT and the order, and cost one message instead of a quest.
- [x] 34. permissions.md, an eighth rule file: 2, 3 and 4 ASK (R, three new level-up cards) and DENY (X, a card gone for the
      run) for 30, 50 and 75 merged PRs. Done when: a test buys it, asks for new cards and denies one, and a test per
      rule passes. Habit: Test first. Seven tests failed before the code existed and passed after it, yet a code
      review found the case none laid out: a DENY spent on a card that was denied already.
- [ ] 27. WORKTREES, a candidate: Edit and Subagent merge into drones that swipe as they orbit. Not every pair has to
      merge, so quests 27 to 30 stand only if they survive the plan for more variety (more skills, rules, stats and
      artifacts). Each design is agreed with the person first. Done when: a test sees the merge offered, takes it and
      sees the new skill deal damage.
- [ ] 28. RIPGREP, a candidate: Grep and Subagent merge into drones that each fire a piercing beam at the enemy nearest
      to it. Done when: as 27.
- [ ] 29. RM -RF, a candidate: Edit and Bash merge into a row of blasts marching outward where Hakui moves; needs
      context.md. Done when: as 27.
- [ ] 30. FORK BOMB, a candidate: Bash and Subagent merge into drones that fly out to the densest clusters, explode
      there and come back; needs context.md. Done when: as 27.
