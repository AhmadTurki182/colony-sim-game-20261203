// Havenbrook: the colonists — named people with a job, a walk and a day's
// work. Each one runs a small state machine: idle, walking to a task, working
// it, and carrying the yield back to the stockpile.
import { TILE, WORK, JOBS, JOB_PRIORITY } from './config.js';
import { countBuilt, nearestTile, tileCenter } from './world.js';
import { rand } from './random.js';

const SHIRTS = ['#e11d48', '#2563eb', '#059669', '#d97706', '#7c3aed', '#db2777', '#0891b2', '#65a30d'];

// A new colonist, standing by the stockpile with a name and a shirt colour.
export function createColonist(id, name, x, y, rng) {
  return {
    id, name, x, y,
    job: 'idle', state: 'idle', // idle | walk | work | carry | eat
    target: null, // {x, y} pixel target while walking
    work: null, // {kind, tx, ty, building} while working
    progress: 0, carry: null, // {res, amount} while carrying
    speed: WORK.walkSpeed * rand(rng, 0.85, 1.15),
    color: SHIRTS[id % SHIRTS.length],
    wander: 0,
  };
}

// How long one unit of work takes for this colonist (tools speed all work).
export function workTimeFor(c, game, base) {
  const tools = game.resources.tools > 0 ? WORK.toolBoost : 1;
  const camp = c.job === 'woodcutter' && countBuilt(game.world, 'lumber') > 0 ? WORK.lumberBoost : 1;
  return base / (tools * camp);
}

// Drop a carried load at the stockpile. Food never overflows the granary.
function deposit(game, carry) {
  if (carry.res === 'food') {
    const room = Math.max(0, game.foodCap - game.resources.food);
    game.resources.food += Math.min(carry.amount, room);
  } else {
    game.resources[carry.res] = (game.resources[carry.res] ?? 0) + carry.amount;
  }
}

// The foreman: give every idle colonist the most useful job there is work for.
// Construction first, then food, then wood, then stone, then the workshop.
export function assignJobs(game) {
  const { world, colonists } = game;
  const idle = colonists.filter((c) => c.job === 'idle' && c.state !== 'eat');
  if (idle.length === 0) return;
  const sites = world.buildings.filter((b) => !b.built);
  const farms = world.buildings.filter((b) => b.type === 'farm' && b.built);
  const workshop = world.buildings.find((b) => b.type === 'workshop' && b.built);
  const busyBuilders = colonists.filter((c) => c.job === 'builder').length;
  const busyFarmers = colonists.filter((c) => c.job === 'farmer').length;
  const busyWood = colonists.filter((c) => c.job === 'woodcutter').length;
  const busyMiners = colonists.filter((c) => c.job === 'miner').length;
  const busySmiths = colonists.filter((c) => c.job === 'smith').length;

  for (const c of idle) {
    const tx = Math.floor(c.x / TILE);
    const ty = Math.floor(c.y / TILE);
    if (sites.length > busyBuilders && sites.length > 0) {
      const site = sites[busyBuilders % sites.length];
      setJob(c, 'builder', { kind: 'build', building: site, tx: site.tx, ty: site.ty });
    } else if (farms.length > busyFarmers && game.season !== 'Winter') {
      const farm = farms[busyFarmers % farms.length];
      setJob(c, 'farmer', { kind: 'farm', building: farm, tx: farm.tx, ty: farm.ty });
    } else if (nearestTile(world, tx, ty, 'tree') && busyWood < 3) {
      const t = nearestTile(world, tx, ty, 'tree');
      setJob(c, 'woodcutter', { kind: 'tree', tx: t.tx, ty: t.ty });
    } else if (nearestTile(world, tx, ty, 'rock') && busyMiners < 2) {
      const t = nearestTile(world, tx, ty, 'rock');
      setJob(c, 'miner', { kind: 'rock', tx: t.tx, ty: t.ty });
    } else if (workshop && game.resources.wood >= 2 && game.resources.stone >= 1 && busySmiths < 1) {
      setJob(c, 'smith', { kind: 'smith', building: workshop, tx: workshop.tx, ty: workshop.ty });
    } else {
      c.job = 'idle';
      c.state = 'idle';
    }
  }
}

// Hand a colonist a job and point them at its tile.
function setJob(c, job, work) {
  c.job = job;
  c.work = work;
  c.progress = 0;
  c.state = 'walk';
  const p = tileCenter(work.tx, work.ty);
  c.target = { x: p.x, y: p.y };
}

// One simulation step for one colonist.
export function updateColonist(c, game, dt) {
  const { world } = game;
  if (c.state === 'walk' || c.state === 'carry') {
    const dest = c.state === 'carry'
      ? tileCenter(world.stockpile.tx, world.stockpile.ty)
      : c.target;
    if (!dest) { c.state = 'idle'; return; }
    moveToward(c, dest, dt, world);
    if (Math.hypot(dest.x - c.x, dest.y - c.y) < 4) {
      if (c.state === 'carry') {
        if (c.carry) {
          deposit(game, c.carry);
          c.carry = null;
        }
        c.job = 'idle';
        c.state = 'idle';
      } else {
        c.state = 'work';
        c.progress = 0;
      }
    }
    return;
  }
  if (c.state === 'work') {
    const w = c.work;
    if (!w) { c.state = 'idle'; c.job = 'idle'; return; }
    if (w.kind === 'build') {
      const b = w.building;
      if (b.built) { c.job = 'idle'; c.state = 'idle'; return; }
      b.progress += dt / (b.time ?? 12);
      c.progress = b.progress;
      if (b.progress >= 1) {
        b.built = true;
        b.progress = 1;
        game.log(`Day ${game.day}: ${b.name} finished — ${c.name} hung the door.`);
        c.job = 'idle';
        c.state = 'idle';
      }
      return;
    }
    if (w.kind === 'smith') {
      c.progress += dt / workTimeFor(c, game, WORK.smithTime);
      if (c.progress >= 1) {
        if (game.resources.wood >= 2 && game.resources.stone >= 1) {
          game.resources.wood -= 2;
          game.resources.stone -= 1;
          c.carry = { res: 'tools', amount: 1 };
          c.state = 'carry';
          c.progress = 0;
        } else {
          c.job = 'idle';
          c.state = 'idle';
        }
      }
      return;
    }
    const tile = world.tiles[w.ty]?.[w.tx];
    if (w.kind === 'tree') {
      c.progress += dt / workTimeFor(c, game, WORK.chopTime);
      if (c.progress >= 1) {
        if (tile && tile.tree) {
          tile.tree = false;
          tile.terrain = 'grass';
          c.carry = { res: 'wood', amount: WORK.chopYield };
        }
        c.state = 'carry';
        c.progress = 0;
      }
      return;
    }
    if (w.kind === 'farm') {
      const b = w.building;
      if (!b || !b.built) { c.job = 'idle'; c.state = 'idle'; return; }
      if (b.crop < 1) {
        c.progress += dt / workTimeFor(c, game, WORK.harvestTime);
        if (c.progress >= 1) {
          b.crop = 1;
          c.progress = 0;
        }
      } else {
        c.progress += dt / workTimeFor(c, game, WORK.harvestTime * 0.5);
        if (c.progress >= 1) {
          b.crop = 0;
          c.carry = { res: 'food', amount: WORK.harvestYield };
          c.state = 'carry';
          c.progress = 0;
        }
      }
      return;
    }
    if (w.kind === 'rock') {
      c.progress += dt / workTimeFor(c, game, WORK.mineTime);
      if (c.progress >= 1) {
        if (tile && tile.rock) {
          tile.rock = false;
          tile.terrain = 'grass';
          c.carry = { res: 'stone', amount: WORK.mineYield };
        }
        c.state = 'carry';
        c.progress = 0;
      }
      return;
    }
    c.job = 'idle';
    c.state = 'idle';
    return;
  }
  if (c.state === 'eat') {
    const dest = tileCenter(world.stockpile.tx, world.stockpile.ty);
    moveToward(c, dest, dt, world);
    if (Math.hypot(dest.x - c.x, dest.y - c.y) < 6) {
      // A carrier drops the load before sitting down to eat.
      if (c.carry) {
        deposit(game, c.carry);
        c.carry = null;
      }
      if (game.resources.food > 0) {
        game.resources.food -= 1;
        c.fed = true;
      } else {
        c.fed = false;
      }
      c.state = 'idle';
      c.job = 'idle';
    }
    return;
  }
  // Idle colonists drift a little around the stockpile so the camp feels alive.
  c.wander -= dt;
  if (c.wander <= 0) {
    c.wander = 2 + Math.random() * 3;
    const base = tileCenter(world.stockpile.tx, world.stockpile.ty);
    c.target = { x: base.x + (Math.random() - 0.5) * 90, y: base.y + (Math.random() - 0.5) * 90 };
  }
  if (c.target) moveToward(c, c.target, dt * 0.4, world);
}

// Walk toward a point, sliding around water instead of wading through it.
function moveToward(c, dest, dt, world) {
  const dx = dest.x - c.x;
  const dy = dest.y - c.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 0.1) return;
  const step = Math.min(dist, c.speed * dt);
  const nx = c.x + (dx / dist) * step;
  const ny = c.y + (dy / dist) * step;
  const tile = world.tiles[Math.floor(ny / TILE)]?.[Math.floor(nx / TILE)];
  if (tile && tile.terrain === 'water') {
    const xOnly = world.tiles[Math.floor(c.y / TILE)]?.[Math.floor(nx / TILE)];
    const yOnly = world.tiles[Math.floor(ny / TILE)]?.[Math.floor(c.x / TILE)];
    if (xOnly && xOnly.terrain !== 'water') { c.x = nx; return; }
    if (yOnly && yOnly.terrain !== 'water') { c.y = ny; return; }
    return;
  }
  c.x = nx;
  c.y = ny;
}

// What the colonist is doing, in words, for the selection line.
export function jobLabel(c) {
  const job = JOBS[c.job] ?? JOBS.idle;
  if (c.state === 'carry' && c.carry) return `carrying ${c.carry.amount} ${c.carry.res}`;
  if (c.state === 'eat') return 'eating supper';
  if (c.state === 'walk') return `walking to ${job.name.toLowerCase()} work`;
  if (c.state === 'work') return `${job.name.toLowerCase()}ing`;
  return job.name;
}
