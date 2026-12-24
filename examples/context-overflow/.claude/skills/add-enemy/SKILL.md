---
name: add-enemy
description: Adds an enemy kind to Context Overflow (examples/context-overflow): its stats, behaviour, look, where it spawns, its tests and its docs. Use for "add an enemy", "new exception", "new enemy kind", an elite, or a quest in GAME.md that names a new enemy.
---

# Add an enemy kind

Paths are relative to `examples/context-overflow/`.

1. Test first: one Playwright test per rule the kind brings, in `enemies.spec.ts` after `quiet()`, and unit tests
   for any new pure rule in `domain/*.test.ts`. Run `bun run build` before the browser tests: they play `dist/`.
2. `domain/enemies.ts`: the kind in `EnemyKind` and its `ENEMIES` row. A new behaviour is a new optional field on
   `EnemyStats`, with a doc comment.
3. Where it spawns: a `MIX` row for the director's single spawns, a row in a factory's `hatch.mix`, or, for an elite
   (`elite: true`), `eliteKind` in `domain/elites.ts`.
4. `design/art/exceptions.ts`: its two movement frames as character grids of one size and its `MONSTERS` row, an outline
   unlike the other kinds'. A kind that warns, acts or dodges needs further pairs, in the order `entities/acts.ts` names
   (drawn in `design/art/acts.ts`), and `act` ms on its row. A letter missing from `PALETTE` in `design/art/pixels.ts` draws nothing: add it there.
   An elite gets its own drawing in `design/art/elites.ts`.
5. `entities/enemies.ts`: a new behaviour's per-slot state is a typed-array field of `ENEMY_CAPACITY`, set from
   the kind's `ENEMIES` row in `spawn()`. An elite's attack goes elsewhere: its timing as a pure class in `domain/`, its
   sprites and movement in a file of `entities/elites/`, called from `entities/elites.ts`; its tests in `elites.spec.ts`.
6. `perf.spec.ts`: add the kind to the busy run's mix and compare its p95 with the line in `CLAUDE.md`.
7. Playtest with the `playtest` skill: one of each new kind next to Hakui.
8. Docs: the kind's line under "Enemies, Java world" in `GAME.md` and its colour role in that file's Art direction
   list; stats, mix and look stay in code.

Done when the new tests pass, `bun run check` shows no failure in `examples/context-overflow/`, and a screenshot
shows the kind.
