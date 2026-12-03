// Havenbrook: the screenshot scenes behind ?shot=cover|work|build|winter.
// Each one plays the real rules forward from a fresh world with a fixed seed,
// placing buildings through the game's own placement and running the real
// simulation, so the frame is what a well-played game really looks like and
// the same seed always gives the same frame.
import { BUILDINGS } from './config.js';
import { DAY_LENGTH } from './config.js';
import { placeBuilding } from './world.js';

// The settlement the cover shows: twelve buildings in the cleared middle.
const COVER_PLAN = [
  ['house', 13, 6], ['house', 15, 6], ['workshop', 17, 6], ['market', 19, 6],
  ['farm', 13, 7], ['farm', 15, 7], ['lumber', 17, 7], ['well', 19, 7],
  ['farm', 13, 9], ['mine', 15, 9], ['granary', 17, 9], ['house', 19, 9],
];

// Run the simulation forward a number of whole days, in fixed steps.
function fastForward(game, step, days) {
  const steps = Math.round(days * DAY_LENGTH * 30);
  for (let i = 0; i < steps; i += 1) step(game, 1 / 30);
}

// Give the colony a full purse, then raise the cover settlement for real.
function raiseSettlement(game) {
  game.resources.wood = 300;
  game.resources.food = 120;
  game.resources.stone = 150;
  game.resources.tools = 6;
  game.resources.gold = 40;
  for (const [key, tx, ty] of COVER_PLAN) {
    placeBuilding(game.world, game.resources, key, tx, ty);
  }
}

// Put the clock where the scene wants it: hour is 06:00 + time * 24.
function setClock(game, day, hour) {
  game.day = day;
  game.time = (hour - 6) / 24;
  game.season = ['Spring', 'Summer', 'Autumn', 'Winter'][Math.floor((day - 1) / 4) % 4];
}

// Set `game` to the named scene and return the screen to draw over it.
export function stageShot(name, game, step) {
  game.reset(1);
  if (name === 'winter') {
    raiseSettlement(game);
    fastForward(game, step, 13);
    setClock(game, 14, 8);
    game.menuOpen = true;
    game.setPlacing('granary');
    game.hover = { tx: 17, ty: 9, px: 0, py: 0 };
    return;
  }
  if (name === 'build') {
    raiseSettlement(game);
    fastForward(game, step, 2);
    setClock(game, 3, 10);
    // A fresh house rises on a free plot east of the camp, builders on it.
    const site = placeBuilding(game.world, game.resources, 'house', 20, 9);
    if (site) site.progress = 0.6;
    game.menuOpen = true;
    game.setPlacing('farm');
    game.hover = { tx: 14, ty: 9, px: 0, py: 0 };
    return;
  }
  if (name === 'work') {
    raiseSettlement(game);
    fastForward(game, step, 5);
    setClock(game, 6, 10);
    game.menuOpen = false;
    game.placing = null;
    return;
  }
  // Cover: a mature autumn afternoon, the build menu open over the map.
  raiseSettlement(game);
  fastForward(game, step, 10);
  setClock(game, 11, 14);
  game.menuOpen = true;
  game.setPlacing('house');
  game.hover = { tx: 14, ty: 9, px: 0, py: 0 };
}
