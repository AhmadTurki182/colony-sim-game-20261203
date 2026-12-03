// Havenbrook: boot, the game loop and the wiring between the simulation,
// the canvas and the panels. One game object carries everything; the modules
// in this folder each own one job and read it from here.
import { TILE, COLS, ROWS, DAY_LENGTH, SEASONS, SEASON_ICONS, BUILDINGS, BUILD_ORDER, NAMES, START } from './config.js';
import { mulberry32 } from './random.js';
import { createWorld, tileAt, isBuildable, placeBuilding, tileCenter } from './world.js';
import { createColonist, assignJobs, updateColonist, jobLabel } from './colonists.js';
import { createEconomy, tickEconomy, updateScore, canAfford, costText, clockHour } from './economy.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// One game object: the world, the people, the stockpile and the clock.
export function createGame(seed) {
  const rng = mulberry32(seed);
  const world = createWorld(seed);
  const economy = createEconomy();
  const base = tileCenter(world.stockpile.tx, world.stockpile.ty);
  const colonists = [];
  for (let i = 0; i < START.population; i += 1) {
    colonists.push(createColonist(i, NAMES[i], base.x + (rng() - 0.5) * 60, base.y + (rng() - 0.5) * 60, rng));
  }
  // The first house stands from the start, so the camp reads as a settlement.
  const firstHouse = { type: 'house', tx: 14, ty: 6, built: true, progress: 1, name: 'House', icon: '🏠', color: '#b5651d', crop: 0 };
  world.buildings.push(firstHouse);
  const game = {
    seed, rng, world, colonists,
    ...economy,
    speed: 1, paused: true, over: false,
    placing: null, hover: null, selected: null, menuOpen: true,
    anim: 0, assignTimer: 0, nameIndex: START.population,
    log(text) {
      game.events.push(text);
      if (game.events.length > 30) game.events.shift();
      renderLog();
    },
    nextName() {
      const name = NAMES[game.nameIndex % NAMES.length];
      game.nameIndex += 1;
      return name;
    },
    reset(nextSeed) {
      const fresh = createGame(nextSeed);
      // Copy the fresh state, but keep this game's own methods: the fresh
      // one's methods close over the fresh object, and this game must keep
      // answering for itself (placing, selecting, pausing) after a reset.
      const METHODS = ['log', 'nextName', 'reset', 'canPlace', 'tryPlace', 'selectAt', 'setPlacing', 'cancel', 'toggleMenu', 'togglePause', 'cycleSpeed'];
      for (const key of Object.keys(fresh)) {
        if (!METHODS.includes(key)) game[key] = fresh[key];
      }
      game.paused = false;
      game.events = [`Day 1: Havenbrook founded — five colonists, one house, a stockpile.`];
      renderAll();
    },
    canPlace(tx, ty) {
      if (!game.placing) return false;
      return isBuildable(world, tx, ty) && canAfford(game.resources, game.placing);
    },
    tryPlace(tx, ty) {
      if (!game.placing) return;
      const def = BUILDINGS[game.placing];
      const tile = tileAt(world, tx, ty);
      if (!tile || tile.terrain !== 'grass') { game.log(`Cannot build on ${tile ? tile.terrain : 'the edge of the world'}.`); return; }
      if (!isBuildable(world, tx, ty)) { game.log('That plot is already taken.'); return; }
      if (!canAfford(game.resources, game.placing)) { game.log(`Not enough for a ${def.name} — need ${costText(game.placing)}.`); return; }
      const b = placeBuilding(world, game.resources, game.placing, tx, ty);
      if (b) game.log(`Day ${game.day}: a ${def.name} rises at (${tx}, ${ty}).`);
    },
    selectAt(tx, ty, px, py) {
      const c = game.colonists.find((col) => Math.hypot(col.x - px, col.y - py) < 20);
      if (c) {
        game.selected = { kind: 'colonist', ref: c };
        renderStatus();
        return;
      }
      const b = world.buildings.find((bd) => bd.tx === tx && bd.ty === ty);
      if (b) {
        game.selected = { kind: 'building', ref: b };
        renderStatus();
        return;
      }
      game.selected = null;
      renderStatus();
    },
    setPlacing(key) {
      if (!canAfford(game.resources, key)) {
        game.log(`Not enough for a ${BUILDINGS[key].name} — need ${costText(key)}.`);
        return;
      }
      game.placing = key;
      game.menuOpen = true;
      renderMenu();
    },
    cancel() {
      game.placing = null;
      game.selected = null;
      renderMenu();
      renderStatus();
    },
    toggleMenu() {
      game.menuOpen = !game.menuOpen;
      renderMenu();
    },
    togglePause() {
      if (game.over) return;
      game.paused = !game.paused;
      renderTopbar();
    },
    cycleSpeed(dir) {
      game.speed = game.speed + dir > 3 ? 1 : game.speed + dir < 1 ? 3 : game.speed + dir;
      renderTopbar();
    },
  };
  game.events = [`Day 1: Havenbrook founded — five colonists, one house, a stockpile.`];
  return game;
}

const game = createGame(1);

// One fixed simulation step: the clock, the foreman, then every colonist.
export function stepGame(g, dt) {
  if (g.paused || g.over) return;
  g.anim += dt;
  tickEconomy(g, dt);
  g.assignTimer -= dt;
  if (g.assignTimer <= 0) {
    g.assignTimer = 0.5;
    assignJobs(g);
  }
  for (const c of g.colonists) updateColonist(c, g, dt);
  if (g.colonists.length === 0 && !g.over) {
    g.over = true;
    updateScore(g);
    document.getElementById('overlay').classList.remove('hidden');
    document.getElementById('overlay-text').textContent =
      `Every colonist has left. The colony lasted ${g.day} days and scored ${g.score} points — a better winter stockpile might have held them.`;
    document.getElementById('overlay-start').textContent = 'Found it again';
  }
}

// ---- DOM: top bar, build menu, event log, overlays ----

const topbar = document.getElementById('topbar');
const menuEl = document.getElementById('menu');
const eventsEl = document.getElementById('events');
const statusEl = document.getElementById('status');

function renderTopbar() {
  const hour = String(clockHour(game)).padStart(2, '0');
  const icon = SEASON_ICONS[SEASONS.indexOf(game.season)];
  topbar.querySelector('#res-wood').textContent = `🪵 ${game.resources.wood}`;
  topbar.querySelector('#res-food').textContent = `🌾 ${game.resources.food}/${game.foodCap}`;
  topbar.querySelector('#res-stone').textContent = `🪨 ${game.resources.stone}`;
  topbar.querySelector('#res-tools').textContent = `🔧 ${game.resources.tools}`;
  topbar.querySelector('#res-gold').textContent = `🪙 ${game.resources.gold}`;
  topbar.querySelector('#clock').textContent = `Day ${game.day} · ${icon} ${game.season} · ${hour}:00`;
  topbar.querySelector('#score').textContent = `Score ${game.score} · 👥 ${game.colonists.length} · 😊 ${game.happiness}`;
  topbar.querySelector('#btn-pause').textContent = game.paused ? '▶️' : '⏸️';
  topbar.querySelector('#btn-speed').textContent = `${game.speed}x`;
}

function renderMenu() {
  menuEl.classList.toggle('hidden', !game.menuOpen);
  for (const key of BUILD_ORDER) {
    const card = menuEl.querySelector(`[data-build="${key}"]`);
    if (!card) continue;
    const def = BUILDINGS[key];
    const afford = canAfford(game.resources, key);
    card.classList.toggle('selected', game.placing === key);
    card.classList.toggle('poor', !afford);
    card.querySelector('.cost').textContent = costText(key);
  }
}

function renderLog() {
  const last = game.events.slice(-4);
  eventsEl.innerHTML = last.map((text) => `<div>${text}</div>`).join('');
}

function renderStatus() {
  const s = game.selected;
  if (!s) {
    statusEl.textContent = game.placing
      ? `Placing ${BUILDINGS[game.placing].name} — click a grass tile, Esc to cancel.`
      : 'Click a colonist or a building to inspect it. B opens the build menu.';
    return;
  }
  if (s.kind === 'colonist') {
    const c = s.ref;
    statusEl.textContent = `${c.name} — ${jobLabel(c)}${c.carry ? `, carrying ${c.carry.amount} ${c.carry.res}` : ''}.`;
  } else {
    const b = s.ref;
    statusEl.textContent = `${b.name} at (${b.tx}, ${b.ty}) — ${b.built ? 'finished' : `rising, ${Math.round(b.progress * 100)}%`}. ${BUILDINGS[b.type].desc}`;
  }
}

function renderAll() {
  renderTopbar();
  renderMenu();
  renderLog();
  renderStatus();
}

// Build the menu cards once, from the same definitions as the game.
for (const key of BUILD_ORDER) {
  const def = BUILDINGS[key];
  const card = document.createElement('button');
  card.className = 'card';
  card.dataset.build = key;
  card.innerHTML = `<span class="icon">${def.icon}</span><span class="name">${def.name}</span><span class="cost"></span><span class="desc">${def.desc}</span>`;
  card.addEventListener('click', () => game.setPlacing(key));
  menuEl.querySelector('.cards').appendChild(card);
}

document.getElementById('btn-pause').addEventListener('click', () => game.togglePause());
document.getElementById('btn-speed').addEventListener('click', () => game.cycleSpeed(1));
document.getElementById('btn-menu').addEventListener('click', () => game.toggleMenu());
document.getElementById('overlay-start').addEventListener('click', () => {
  if (game.over) game.reset(1);
  game.paused = false;
  document.getElementById('overlay').classList.add('hidden');
  renderTopbar();
});

attachInput(canvas, game);

// The game loop: fixed simulation steps, a fresh frame each time.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!game.paused && !game.over) {
    const scaled = dt * game.speed;
    let acc = scaled;
    while (acc > 0) {
      const step = Math.min(acc, 1 / 30);
      stepGame(game, step);
      acc -= step;
    }
  }
  drawGame(ctx, game);
  renderTopbar();
  requestAnimationFrame(frame);
}

// A screenshot scene stages the game, draws one frame and stops.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') ?? 1);
  game.paused = false;
  stageShot(shot, game, stepGame);
  game.paused = true;
  document.getElementById('overlay').classList.add('hidden');
  drawGame(ctx, game);
  renderAll();
  document.title = `Havenbrook — ${shot}`;
} else {
  renderAll();
  requestAnimationFrame(frame);
}
