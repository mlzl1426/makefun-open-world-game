# Lantern Tide — light 9 beacons across 6 isles: sail, glide & foot, route-map, 12 courier quests, day-night storms

[![make.fun](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/mlzl1426/makefun-open-world-game/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/mlzl1426/makefun-open-world-game/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

An original open-world courier game in plain canvas JavaScript — no engine, no network, no build step.

The long night is coming and nine beacons stand dark across six isles
(Emberwick, Pinefall, Saffron Dunes, Mistral Reach, Frostmere, Bloomhaven).
You are the lantern courier: walk the harbour towns, sail between isles
(mind the wind — a boat runs fastest across it), leap from glide towers and
ride beacon thermals, and carry twelve courier quests from keeper to keeper
while the day turns to night and storms roll in.

## Play

Serve `game/` with any static server and open `index.html`, or:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in build
```

- **WASD / arrows** — walk, steer and trim the sail, turn and dive the glider
- **Shift** — sprint (stamina) · **E** — board / moor / talk / light a beacon
- **F** — glide from a blue tower · **M** — route chart (click to add waypoints)
- **Q** — plot a route to the quest target · **R** — clear route · **click** — set waypoint

Systems: route planning on a chart drawn from the same terrain data as the
world, a minimap and compass, quest tracker, day-night cycle, storm weather
that speeds sailing and lifts gliders, townsfolk, deer, gulls, market stalls,
36 tide shards, discovery banners, and a win state when all nine beacons burn.

## Structure

One job per file under `game/src/`: `world.js` (archipelago data),
`player.js` (weighted movement, gliding), `vehicle.js` (sailboat and wind),
`quests.js` (twelve courier quests), `map.js` (route chart and minimap),
`render.js` (camera, terrain, landmarks, HUD), `input.js`, `audio.js`
(WebAudio chimes), `main.js` (game loop and wiring).
