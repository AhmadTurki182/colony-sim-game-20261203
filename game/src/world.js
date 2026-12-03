// Havenbrook: the map itself — terrain, trees, rock, water, the stockpile and
// the buildings the player raises on it. Everything the colony owns lives here.
import { COLS, ROWS, TILE, BUILDINGS } from './config.js';
import { mulberry32, randInt } from './random.js';

// Terrain kinds. Only grass can hold a building; forest and rock are worked,
// water blocks both building and walking.
export const TERRAIN = { GRASS: 'grass', FOREST: 'forest', ROCK: 'rock', WATER: 'water' };

// Grow a fresh map from a seed: grass everywhere, a pond, forest patches and
// rock outcrops scattered with room left for a settlement in the middle.
export function createWorld(seed) {
  const rng = mulberry32(seed);
  const tiles = [];
  for (let y = 0; y < ROWS; y += 1) {
    const row = [];
    for (let x = 0; x < COLS; x += 1) {
      row.push({ terrain: TERRAIN.GRASS, shade: rng(), tree: false, rock: false });
    }
    tiles.push(row);
  }
  // A pond in the north-west, with a soft edge.
  const pondX = randInt(rng, 3, 7);
  const pondY = randInt(rng, 2, 4);
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const d = Math.hypot(x - pondX, y - pondY);
      if (d < 2.6 && rng() < 0.9) tiles[y][x].terrain = TERRAIN.WATER;
    }
  }
  // Forest patches: three clusters of trees.
  for (let patch = 0; patch < 3; patch += 1) {
    const cx = randInt(rng, 2, COLS - 3);
    const cy = randInt(rng, 2, ROWS - 3);
    for (let i = 0; i < 14; i += 1) {
      const x = Math.max(0, Math.min(COLS - 1, cx + randInt(rng, -2, 2)));
      const y = Math.max(0, Math.min(ROWS - 1, cy + randInt(rng, -2, 2)));
      if (tiles[y][x].terrain === TERRAIN.GRASS) {
        tiles[y][x].terrain = TERRAIN.FOREST;
        tiles[y][x].tree = true;
      }
    }
  }
  // Rock outcrops: two clusters, away from the pond.
  for (let patch = 0; patch < 2; patch += 1) {
    const cx = randInt(rng, 18, COLS - 3);
    const cy = randInt(rng, 8, ROWS - 3);
    for (let i = 0; i < 8; i += 1) {
      const x = Math.max(0, Math.min(COLS - 1, cx + randInt(rng, -1, 1)));
      const y = Math.max(0, Math.min(ROWS - 1, cy + randInt(rng, -1, 1)));
      if (tiles[y][x].terrain === TERRAIN.GRASS) {
        tiles[y][x].terrain = TERRAIN.ROCK;
        tiles[y][x].rock = true;
      }
    }
  }
  // Clear the middle so the settlement has room to grow.
  for (let y = 6; y < 11; y += 1) {
    for (let x = 12; x < 21; x += 1) {
      tiles[y][x].terrain = TERRAIN.GRASS;
      tiles[y][x].tree = false;
      tiles[y][x].rock = false;
    }
  }
  return {
    seed,
    tiles,
    buildings: [],
    stockpile: { tx: 16, ty: 8 },
  };
}

// The tile at grid position (tx, ty), or null outside the map.
export function tileAt(world, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return null;
  return world.tiles[ty][tx];
}

// A building may rise only on clear grass with nothing on it already.
export function isBuildable(world, tx, ty) {
  const tile = tileAt(world, tx, ty);
  if (!tile || tile.terrain !== TERRAIN.GRASS) return false;
  if (world.buildings.some((b) => b.tx === tx && b.ty === ty)) return false;
  if (world.stockpile.tx === tx && world.stockpile.ty === ty) return false;
  return true;
}

// The nearest tile of a kind to a grid position, for the foreman's job search.
export function nearestTile(world, tx, ty, want) {
  let best = null;
  let bestD = Infinity;
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const tile = world.tiles[y][x];
      const ok = want === 'tree' ? tile.tree : want === 'rock' ? tile.rock : tile.terrain === want;
      if (!ok) continue;
      const d = Math.abs(x - tx) + Math.abs(y - ty);
      if (d < bestD) {
        bestD = d;
        best = { tx: x, ty: y };
      }
    }
  }
  return best;
}

// Count the finished buildings of one kind.
export function countBuilt(world, key) {
  return world.buildings.filter((b) => b.type === key && b.built).length;
}

// Count every building of one kind, finished or still rising.
export function countAll(world, key) {
  return world.buildings.filter((b) => b.type === key).length;
}

// Raise a building on a tile: charge the cost, mark the plot under
// construction, and hand back the new building (or null when it cannot rise).
export function placeBuilding(world, resources, key, tx, ty) {
  const def = BUILDINGS[key];
  if (!def || !isBuildable(world, tx, ty)) return null;
  for (const [res, amount] of Object.entries(def.cost)) {
    if ((resources[res] ?? 0) < amount) return null;
  }
  for (const [res, amount] of Object.entries(def.cost)) resources[res] -= amount;
  const building = {
    type: key, tx, ty, built: false, progress: 0,
    name: def.name, icon: def.icon, color: def.color,
    crop: 0, // farms: 0..1, the crop growing back after each harvest
  };
  world.buildings.push(building);
  return building;
}

// The pixel centre of a tile, where colonists stand and work.
export function tileCenter(tx, ty) {
  return { x: tx * TILE + TILE / 2, y: ty * TILE + TILE / 2 };
}
