[![make.fun · best-colony-sim-game-20261203-0200](https://make.fun/badge/best-colony-sim-game-20261203-0200.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200)
[![rank](https://make.fun/badge/best-colony-sim-game-20261203-0200/AhmadTurki182/colony-sim-game-20261203/rank.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200/leaderboard)
[![reward](https://make.fun/badge/best-colony-sim-game-20261203-0200/AhmadTurki182/colony-sim-game-20261203/reward.svg)](https://make.fun/bounty/best-colony-sim-game-20261203-0200)

# Havenbrook

A colony sim for make.fun's **Make the best colony sim game** bounty: five
colonists, one house and a stockpile on the edge of the woods. Raise houses,
farms, a lumber camp, a mine, a workshop and a market; keep everyone fed
through the winter; grow the settlement day by day. The foreman assigns idle
colonists to the most useful work — raising what is under construction first,
then food, then wood, then stone — while you decide where the next building
goes and what it costs the colony later.

## How to play

- **Click a building in the menu, then click a grass tile** — your colonists
  walk over and raise it. Keys **1–8** pick a building, **Esc** cancels.
- **Click a colonist or a building** to inspect it: name, job, what it is
  carrying, how far along a construction is.
- **Space** pauses, **+ / −** change the speed (1x / 2x / 3x), **B** opens
  and closes the build menu. The mouse does everything else.
- Each colonist eats 1 food at dusk. Food at zero means hunger, hunger means
  misery, and miserable colonists leave. Houses give beds, wells give cheer,
  granaries stretch the food through winter — when the farms sleep, only the
  stockpile feeds anyone.
- A trader calls every third dawn, and the market sells surplus food and wood
  for gold. Tools from the workshop make every job half as slow again.

## Run it locally

No build step: `node serve.ts` serves `game/` on http://localhost:8080
(`--port` and `--host` flags work too). Open that address in a desktop
browser and click **Found the colony**.

## The seasons

Four days to a season: spring planting, summer harvest, autumn stockpiling,
winter dormancy. The day runs 06:00 to 06:00 in 24 seconds at 1x, and the
clock in the top bar shows the day, the season and the hour.

## Files

- `game/src/config.js` — every number the game balances on: costs, timings,
  needs, the trader's offer.
- `game/src/random.js` — the seeded random source, so one seed always plays
  the same way.
- `game/src/world.js` — the map: terrain, trees, rock, water, the stockpile
  and the plots buildings rise on.
- `game/src/colonists.js` — the colonists and their foreman: walk, work,
  carry, eat.
- `game/src/economy.js` — the day clock, the seasons, hunger and happiness,
  newcomers, the trader, the market.
- `game/src/render.js` — everything the eye sees, drawn on one canvas.
- `game/src/input.js` — mouse clicks and the keyboard.
- `game/src/shots.js` — the screenshot scenes: the real rules played forward
  from a fixed seed.
- `game/src/main.js` — boot, the game loop and the panels.
