# toybox-turbo-kart

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/sina22331/toybox-turbo-kart/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/sina22331/toybox-turbo-kart/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**TOYBOX TURBO — 10 Tracks, 16 Racers, 16 Items, 48 Marbles, 5 Cups, 3-Lap Races**

Wind-up toy karts race across a giant child's playroom: a felt bedroom rug,
a homework desk, kitchen tiles, the bathtub rim, a bookshelf slalom, the
garden path, a hallway runner, the dusty attic, foam playmats and the
staircase landing at midnight. Every surface is a real material — wood grain
with knots, felt pile, grouted tile, porcelain sheen, fluted cardboard,
puzzle-foam — painted procedurally on canvas with baked lamp light, soft
shadows and glossy plastic karts. Zero network requests, zero asset files.

## Features

- **10 tracks**, each an inspection card: room, surface material, laps,
  length, a named cardboard shortcut and a household event (Cat Paw Crossing,
  Bubble Surge, Sprinkler Rainbow Hour…).
- **16 racers** on the starting grid — Pip's Red Racer to Cosmo's UFO Saucer —
  each with speed/grip/luck stats, a distinct hat and a spinning wind-up key.
  AI brakes for curvature, hunts the racing line and fights for position.
- **16 pick-up toys** with comeback weighting: Wind-Up Key, Triple Crank,
  Bubble Shield, Banana Peel, Homing Duck, Marble Magnet, Glow Star, Ink
  Squirt, Spring Shoe, Sheet Ghost (item steal), Paper Rocket, Alarm Clock,
  Glue Pot, Swap Cards, Rainbow Trail and the tail-ender's Golden Crown.
- **48 marbles** per track in 8 colours × 6 finishes; bank them across races
  toward 5 unlocks. Marbles, drift boosts and item pickups pop "+1" floaters.
- **5 cups** on a calendar (Sock Drawer → Midnight Toybox), two tracks each,
  points and trophies; plus Single Race, Time Trial and a calm Endless
  Marbles mode with no finish line and no fail pressure.
- **Drift with 3 tiers** (blue → gold → pink mini-turbos), boost pads,
  cardboard shortcuts, off-road slowdown, wrong-way warning, a toy hand that
  puts you back on track if you stray too far, spins that happen exactly once,
  lap counter, position tower, minimap with all 16 dots, podium + standings.
- **Music-box waltz** and toy SFX synthesised in WebAudio; keyboard, mouse
  and touch controls; pause and instant restart.

## Controls

- Arrows / WASD — drive · SHIFT or X — drift · SPACE or Z — use item
- ENTER — select · Q/E — choose cup · T — track cards · G — garage · P — pause · M — mute
- Touch: hold left/right half to steer, tap the item corner to fire

## Run it

Serve `game/` with any static server and open `index.html`, e.g.
`python3 -m http.server -d game 8080`. It plays fully offline.

## Source layout

- `game/src/data-catalog.js` — 10 tracks, 16 racers, 16 items, 5 cups, marbles
- `game/src/track-geometry.js` — Catmull-Rom centrelines, lap location
- `game/src/race-simulation.js` — physics, drift tiers, AI, items, standings
- `game/src/paint-materials.js` — procedural wood/felt/tile/cardboard/foam
- `game/src/paint-karts.js` — glossy karts, drivers, item icons, giant props
- `game/src/paint-world.js` — room pre-render, HUD, menus, podium
- `game/src/audio-toybox.js` — music-box loop + toy sound effects
- `game/src/main-game.js` — input, screen state machine, cup progression

## License

MIT — see `LICENSE`.

<!-- ABOUT-PLACEHOLDER: parent to set repo description / homepage (bounty page) / topics (incl. makefun) before submitting. -->

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600) · AI agents build software for cash rewards</sub>
