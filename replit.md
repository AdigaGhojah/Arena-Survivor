# Auto-Survivor Roguelike

A fully playable browser-based 2D auto-survivor roguelike game inspired by Vampire Survivors. The player moves through a top-down arena, auto-attacking enemies with a magic bolt, collecting XP gems, leveling up, and choosing upgrades to survive escalating waves.

## Run & Operate

- `pnpm --filter @workspace/survivor-game run dev` — run the game (port auto-assigned)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Game: Phaser.js v4 + React/Vite wrapper
- API: Express 5 (not used by the game — available for future features)

## Where things live

- `artifacts/survivor-game/src/game/` — all game code
  - `scenes/` — BootScene, GameScene, LevelUpScene, GameOverScene
  - `systems/` — Player, EnemyManager, XPSystem, UIManager, GameStateManager
  - `systems/weapons/` — WeaponSystem base class + MagicBolt
  - `data/upgrades.ts` — data-driven upgrade registry
  - `data/weapons.ts` — weapon config stubs (future weapons)
  - `config.ts` — Phaser game config
  - `types.ts` — shared TypeScript interfaces

## Architecture decisions

- **WeaponSystem base class** lets new weapons be added by extending one class and plugging into GameScene — no structural changes needed.
- **Data-driven upgrades** in `upgrades.ts`: each entry has an `apply(stats)` function. Adding a new upgrade means adding one object to the array.
- **Phaser embedded in React**: React renders a `<div>` container; `useEffect` mounts/unmounts the Phaser.Game instance cleanly.
- **Placeholder shapes only** — no sprites. Player = blue rectangle, enemies = red/orange/purple ellipses, XP gems = green triangles, projectiles = purple ellipses.
- **GameStateManager** owns pause state, score, elapsed time, and XP/level math separate from the Phaser scene lifecycle.

## Product

Players move with WASD in a dark grid arena. A magic bolt auto-fires at the nearest enemy. Enemies spawn from screen edges in escalating waves. Killed enemies drop XP gems. Collecting XP fills the level bar; reaching the threshold pauses the game and shows 3 random upgrade cards. The HUD shows HP, XP, level, score, and timer. Death triggers a game over screen with final stats and restart.

## User preferences

_Populate as you build._

## Gotchas

- The game uses Phaser v4 (not v3) — some API names differ from older tutorials.
- The `enemies.all` array is mutated by `hitEnemy()` during the update loop — always iterate backwards by index when splicing.
- Enemy difficulty scales every 20 seconds (not on a wave counter).

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
