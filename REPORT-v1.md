# REPORT-v1 — Starfarer: Chart the Unseen

**Bounty:** best-space-exploration-game-20261204-1200 — "Make the best space
exploration game" ($175, free, closes Mon 7 Dec 19:00 WIB).
**Repo name for badges/submit:** `best-space-exploration-game-20261204-1200-kuzu-deka`
**Status:** v1 draft DONE, verified, ready for the user to approve / submit.
**Built:** Fri 4 Dec 2026, ~19:30–20:50 WIB, in this recorded session (after the
19:00 WIB opening). Quota verified by parent before the build: can_submit True,
0 made, day cap 6, hard limit 40 (competition.yaml confirms Force_Last, max
10/day, 20 total). No strict_transcripts in this kit.

## Scale achieved vs targets

| Target | Achieved |
|---|---|
| 12+ star systems | **12** |
| 40+ named planets/sites | **45 planets + 9 deep-space sites = 54** |
| 8+ ships | **8** (Kestrel, Mule, Lumen, Vigil, Nomad, Halcyon, Dart, Behemoth) |
| 20+ upgrades | **24** |
| 5+ game modes | **5** (Campaign, Explore, Survey Run, Star Race, Survival) |
| Resource economy | **fuel, credits, ore, data** + refuel/sell/shop |
| Discovery log | **yes** — right-hand panel, up to 9 entries, with survey findings |
| Progression | **7 ranks** (Cadet → Grand Cartographer) |

## The game

Top-down 2D space exploration on a 3400×2400 map. Thrust/drift physics (velocity
persists, so every burn is a decision), scan (E) reveals contacts, hold F to
survey a world, dock at stations (Q) to refuel, sell data/ore and buy upgrades.
Hazards (red-dwarf flares), jump drive + autopilot upgrades, race waypoints,
survey-run clock, survival fuel scarcity. Synthesised Web Audio sound, no audio
files. Original names/art/music throughout.

Source split by one clear job each (criterion 5): `config.js` (galaxy data),
`random.js`, `world.js` (rules/state), `input.js`, `audio.js`, `render.js`,
`shots.js`, `main.js` — 2,200 lines total across game + main.ts + serve.ts.

## First-load size

**82,766 bytes** (index.html + 8 JS modules, measured over the dev server).
Dossier: `Source files: 9 (82766 bytes)`, `Totals: 10 files and directories
(82766 bytes)`, dossier.json 608,153 bytes (cap 1.5 MiB). game/ = 9 files,
82,766 bytes (caps: 993 files, 48 MiB). index.html 867 bytes.

## Screenshots (all real renders of the game's own code, 1280×800 JPEG)

- `screenshots/1-map.jpg` (102,497 B) — **cover**: mid-flight, ship en route to
  Pale March, 3/45 charted, fuel 71/90, ore 20, data 4, score 400, discovery
  log full, green ✓ rings on charted worlds, scan ring visible.
- `screenshots/2-surface.jpg` (93,301 B) — orbiting Pale March up close,
  "SURVEYING PALE MARCH" with progress ring, fuel 41/90.
- `screenshots/3-discovery.jpg` (94,739 B) — discovery log after docking:
  refuel + ore/data sales in the log, credits 410, fuel 43/90.
- `screenshots/4-standings.jpg` (101,014 B) — title screen: 5 modes, 8 ships,
  scale lines (12 systems · 45 worlds · 9 sites · 24 upgrades · 7 ranks).

All four ≤ 256 KiB, long side 1280, short side 800. `shots.json` records the
`?shot=` staging queries (seed 1).

## Verification results

- **Self-test (`?selftest=1`, headless Chromium): ALL 13 PASS** — ship moves,
  thrust burns fuel, scan answers, survey charts a world, log written, resources
  gained, dock works, buy upgrade works, refuel works, sell data works, race has
  6 waypoints, survey run ends on the clock, survival starts lean.
- **Console errors on load: zero** (plain load and self-test, `--enable-logging`).
- **Play test:** the `?shot=` autopilot plays the real rules (fly → scan →
  survey → dock → refuel → sell) and the screenshots prove it: 3 worlds charted,
  400 score, economy transactions in the log.
- **main.ts:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` exits 0,
  writes out/dossier.json; **two runs byte-identical** (grader runs twice).
- **Vendor:** `vendor/makefun-game.ts` sha256
  `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129` — matches
  the kit exactly.
- **Dev server:** port **8091** (not 8080, per the port-collision lesson).
  Browser used: Playwright chromium
  (`~/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`); note
  `/opt/meta-chromium/chrome` exits 13 here ("Hatch WebGL domain policy is
  required for browser startup") and was NOT used.
- **Transcript gate:** anchor line quoted in the first tool result
  (competition.yaml bundle_sha256 line); all code written with tools in this
  session; `main.ts` written in full, then revised with a second edit; no code
  copied in from outside except the kit's `vendor/makefun-game.ts` (verified
  unchanged) and the starter's `main.ts` refusal-report block pattern, which I
  re-typed as instructed by the kit ("this block is the same in every make.fun
  game and app kit's main.ts").

## Fixes made during the build (worth knowing for v2)

1. `render.js` imported `totalPlanets` from `config.js`; it lives in `world.js`
   — fixed, caught by the console-error check.
2. First autopilot steered with a naive brake and never closed within survey
   range (0 worlds charted, fuel 0). Replaced with a proportional approach
   controller (wanted approach speed shrinks to 0 at 55 units) + planet-motion
   lead targeting; taught the staging autopilot to divert to a station, dock,
   refuel and sell when fuel < 40. Result: 3 worlds charted in the cover shot.
3. Planet count was 36 (3/system) while README/config claimed 45 — added a 4th
   planet to 9 systems (Pale March, Ashen, Glimmer, Crown, Tide, Haven, Wraith,
   Fen, Gloaming). Now truly 45 planets + 9 sites.
4. Fuel burn was too harsh for a 55–95 s staged flight (thrust 1.6/s, boost
   4.5/s) — cut to 0.9/s and 2.5/s; survey burn 3/s → 2/s.

## Notes for the parent (bundle / submit)

- **Repo root is `work-v1/`** — but it also holds `kit.tar.gz` and the extracted
  kit dir `best-space-exploration-game-20261204-1200-kit/`. Those are NOT part of
  the entry: exclude them from the repo/bundle (bundle only the files listed in
  the tree below). `out/` and `out2/` build dirs were already removed.
- `.makefun/owner.json` present with wallet
  `3coiB2Eagmnh1Qh4dP7W8ViSveXbjz3Qjj2yk6TR5rti`.
- LICENSE first line is `SPDX-License-Identifier: MIT`; README carries the 3
  live badges for repo `best-space-exploration-game-20261204-1200-kuzu-deka`.
- v1 needs the user's go-ahead before submit (per standing rules). After a v1
  submit, start v2 immediately: candidate v2 improvements — a rover/landing
  surface scene, more distinct planet visuals per type, race-mode screenshot,
  shop screenshot as a 4th frame alternative.
- Blind rounds: R1 Sat 5 Dec 13:00 WIB — a v1 submitted tonight counts from R1.

## Repo tree (entry files)

```
.makefun/owner.json  LICENSE  README.md  main.ts  serve.ts  shots.json
vendor/makefun-game.ts
game/index.html  game/src/{audio,config,input,main,random,render,shots,world}.js
screenshots/{1-map,2-surface,3-discovery,4-standings}.jpg
```
