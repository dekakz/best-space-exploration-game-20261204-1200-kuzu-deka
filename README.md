[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/dekakz/best-space-exploration-game-20261204-1200-kuzu-deka/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/dekakz/best-space-exploration-game-20261204-1200-kuzu-deka/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

# Starfarer — Chart the Unseen

A complete space exploration game for the make.fun bounty
**best-space-exploration-game-20261204-1200** ("Make the best space exploration game").

Fly a ship between **12 star systems** and survey **45 named worlds** plus
**9 deep-space sites**. Fuel and time make every route a decision; discoveries
change the next move; the map rewards going further. Dock at stations to
refuel, sell data and ore, and buy from **24 upgrades**. Rise through **7
ranks** from Cadet to Grand Cartographer.

## Scale

- 12 star systems, 45 named planets, 9 named deep-space sites
- 8 ships (Scout, Hauler, Surveyor, Patrol, Long-range, Cruiser, Racer, Ark)
- 24 upgrades, 7 ranks
- 5 game modes: Campaign, Explore, Survey Run, Star Race, Survival
- Resource economy: fuel, credits, ore, data — plus a discovery log

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts`, then
http://localhost:8091). Keyboard and mouse.

- **WASD / arrows** — thrust (drift is real: velocity persists)
- **Shift** — boost · **Space** — brake
- **E** — scan (reveals contacts in range) · **F** — hold to survey a world
- **Q** — dock at a station · **R** refuel · **T** sell data · **Y** sell ore
- **U** — station shop · **M** — autopilot (needs the upgrade)
- **J** — jump drive (needs the upgrade) · **P** — pause

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (Node 22, standard library only).
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `game/` — the playable game, static files only, no network requests:
  - `index.html` — the page
  - `src/config.js` — the galaxy: systems, planets, sites, ships, upgrades, modes
  - `src/random.js` — seeded random numbers
  - `src/world.js` — rules and state: flight, scan, survey, economy, log, modes
  - `src/input.js` — keyboard and mouse
  - `src/audio.js` — synthesized sound (Web Audio, no audio files)
  - `src/render.js` — everything painted on the canvas
  - `src/shots.js` — the staged screenshot scenes
  - `src/main.js` — boot and the one game loop
- `screenshots/` — 4 real renders of the game's own code (cover first).
- `shots.json` — how each screenshot was staged.

## Screenshots

1. `1-map.png` — cover: mid-flight on the star map, ship en route, resources
   and the discovery log on show.
2. `2-surface.png` — orbiting a world up close, survey in progress.
3. `3-discovery.png` — the discovery log after a long voyage.
4. `4-standings.png` — the title screen: 5 modes, 8 ships, ranks.

## License

MIT — see `LICENSE`.
