# Context Overflow: decisions

- Canvas: 1920x1080 `Scale.FIT`, world camera at zoom 2 on a 960x540 art grid, a second UI camera (`ui/layer.ts`) for HUD and panels; every distance and speed is in art px.
- Layers mirror the example: `domain/` (pure TS, unit-tested) < `design/` < `systems/` < `ui/` | `entities/` < `scenes/`; `main.ts` is the entry.
- `window.game` stays the Phaser.Game; `main.ts` adds getters `state`, `player` (Hakui's sprite), `kills` and `run` (the RunScene) for the tests.
- States: `running`, `levelup`, `paused`, `crashed` (`compact` comes with quest 9); `update()` runs the world only while `running`.
- Controls: WASD or arrows move; 1/2/3, or Left/Right (also A/D) and Enter (also Space) pick on the level-up panel; Esc pauses; R starts a new session after a crash.
- Enemies spawn 16 px outside the view's edge, a swarm spread along that edge; Grep shoots only enemies on screen.
- Enemies do not push each other apart and stack on Hakui; contact damage is one enemy's per invulnerability window.
- No arcade physics: movement and contact are plain distance checks over pools; quest 10 adds a spatial grid.
- Pools are arrays filled in the constructor and walked by index (`Group.getChildren()` allocates): enemies 400, tokens 300, damage numbers 150 (digit images from the baked "digits" strip, never Text).
- Art is all code: character grids and the 3x5 pixel font (`design/font.ts`) baked to textures in `design/art.ts`; HUD text is Press Start 2P made crisp.
- Enemy sprites never flip: their glyph (`NPE`) would read mirrored.
- Balance: Hakui 60 HP, 110 px/s; NPE 10 HP, 62 px/s, 6 contact damage; an idle Hakui crashes within 30 s.
- Knockback is a velocity away from Hakui that decays by e every 150 ms; an enemy stops walking while the push is faster than its walk, and a weaker push never replaces a stronger one.
- Pushes reach past the hit, since an NPE dies from any hit: Edit shoves its whole arc out to 20 px past the blade at 220 px/s; a spun-up drone shoves everything within 14 px of it at up to 240 px/s.
- Subagent's rate limit (2.5 s) times a burst (`domain/spin.ts`): the drones spin up to 3x, hold, spin down, hitting harder (2x damage at peak) and more often as they spin; Higher tier shortens both the wait and the drones' 400 ms between hits.
- Randomness is `Math.random` until quest 8 brings a seeded RNG.
