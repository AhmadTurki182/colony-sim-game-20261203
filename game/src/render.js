// Havenbrook: everything the eye sees — the map, the settlement, the people
// at work and the light of the day. One canvas, drawn fresh every frame from
// the same game state the simulation runs on.
import { TILE, COLS, ROWS, BUILDINGS, SEASONS } from './config.js';
import { JOBS } from './config.js';

// Draw the whole game into the canvas context.
export function drawGame(ctx, game) {
  const { world } = game;
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  drawTerrain(ctx, world, game);
  drawStockpile(ctx, world);
  for (const b of world.buildings) drawBuilding(ctx, b, game);
  for (const c of game.colonists) drawColonist(ctx, c, game);
  if (game.placing && game.hover) drawGhost(ctx, game);
  drawSelection(ctx, game);
  drawLight(ctx, game);
}

// The ground: grass with a little shade per tile, water that shimmers,
// forest floor under the trees, and rock under the stones.
function drawTerrain(ctx, world, game) {
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      const tile = world.tiles[y][x];
      const px = x * TILE;
      const py = y * TILE;
      if (tile.terrain === 'water') {
        ctx.fillStyle = '#4aa3df';
        ctx.fillRect(px, py, TILE, TILE);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        const wob = Math.sin(game.anim * 2 + x * 1.3 + y) * 3;
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 14 + wob);
        ctx.lineTo(px + TILE - 6, py + 14 + wob);
        ctx.moveTo(px + 8, py + 26 - wob);
        ctx.lineTo(px + TILE - 8, py + 26 - wob);
        ctx.stroke();
        continue;
      }
      const shade = 0.92 + tile.shade * 0.14;
      ctx.fillStyle = tile.terrain === 'forest'
        ? rgb(96 * shade, 150 * shade, 74 * shade)
        : tile.terrain === 'rock'
          ? rgb(150 * shade, 148 * shade, 140 * shade)
          : rgb(126 * shade, 200 * shade, 80 * shade);
      ctx.fillRect(px, py, TILE, TILE);
      if (tile.terrain === 'forest' && tile.tree) drawTree(ctx, px, py, game.anim + x);
      if (tile.terrain === 'rock' && tile.rock) drawRock(ctx, px, py);
    }
  }
}

function rgb(r, g, b) {
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
}

// A tree: trunk and a round crown that sways a touch as it is felled.
// In winter the crown wears snow.
function drawTree(ctx, px, py, sway) {
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(px + 18, py + 24, 5, 12);
  ctx.fillStyle = '#2d6a2e';
  ctx.beginPath();
  ctx.arc(px + 20 + Math.sin(sway) * 1.5, py + 16, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3d8b40';
  ctx.beginPath();
  ctx.arc(px + 16, py + 12, 7, 0, Math.PI * 2);
  ctx.fill();
}

// A rock: a grey boulder with a lighter top.
function drawRock(ctx, px, py) {
  ctx.fillStyle = '#8a8781';
  ctx.beginPath();
  ctx.moveTo(px + 8, py + 32);
  ctx.lineTo(px + 12, py + 14);
  ctx.lineTo(px + 26, py + 10);
  ctx.lineTo(px + 33, py + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b5b2ac';
  ctx.beginPath();
  ctx.moveTo(px + 12, py + 14);
  ctx.lineTo(px + 26, py + 10);
  ctx.lineTo(px + 28, py + 18);
  ctx.lineTo(px + 14, py + 20);
  ctx.closePath();
  ctx.fill();
}

// The stockpile: crates and a tarpaulin where carried goods are dropped.
function drawStockpile(ctx, world) {
  const px = world.stockpile.tx * TILE;
  const py = world.stockpile.ty * TILE;
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = '#8a6d3b';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = '#a9803e';
  ctx.fillRect(px + 8, py + 8, 10, 10);
  ctx.fillRect(px + 22, py + 8, 10, 10);
  ctx.fillRect(px + 15, py + 20, 10, 10);
  ctx.fillStyle = '#5b4636';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('STOCK', px + 20, py + 37);
}

// One building, finished or still rising under its scaffolding.
function drawBuilding(ctx, b, game) {
  const px = b.tx * TILE;
  const py = b.ty * TILE;
  if (!b.built) {
    ctx.fillStyle = '#d9c08a';
    ctx.fillRect(px + 4, py + 4, TILE - 8, TILE - 8);
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 4);
    ctx.lineTo(px + TILE - 4, py + TILE - 4);
    ctx.moveTo(px + TILE - 4, py + 4);
    ctx.lineTo(px + 4, py + TILE - 4);
    ctx.stroke();
    ctx.fillStyle = '#333';
    ctx.fillRect(px + 4, py + TILE - 10, TILE - 8, 6);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(px + 4, py + TILE - 10, (TILE - 8) * b.progress, 6);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🔨', px + 20, py + 18);
    return;
  }
  ctx.fillStyle = b.color;
  switch (b.type) {
    case 'house':
      ctx.fillRect(px + 6, py + 16, 28, 20);
      ctx.fillStyle = '#7c2d12';
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 18);
      ctx.lineTo(px + 20, py + 4);
      ctx.lineTo(px + 36, py + 18);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(px + 16, py + 24, 8, 12);
      break;
    case 'farm': {
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(px + 3, py + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = '#5b3a17';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.moveTo(px + 6, py + 10 + i * 10);
        ctx.lineTo(px + TILE - 6, py + 10 + i * 10);
        ctx.stroke();
      }
      const h = 4 + b.crop * 8;
      ctx.fillStyle = b.crop >= 1 ? '#fbbf24' : '#4ade80';
      for (let i = 0; i < 4; i += 1) {
        ctx.fillRect(px + 7 + i * 8, py + 30 - h, 3, h);
      }
      break;
    }
    case 'lumber':
      ctx.fillStyle = '#7a4a21';
      ctx.fillRect(px + 5, py + 20, 30, 14);
      ctx.fillStyle = '#c89b6a';
      ctx.beginPath();
      ctx.arc(px + 11, py + 20, 5, 0, Math.PI * 2);
      ctx.arc(px + 22, py + 20, 5, 0, Math.PI * 2);
      ctx.arc(px + 31, py + 20, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5b3a17';
      ctx.fillRect(px + 8, py + 6, 4, 14);
      ctx.fillRect(px + 28, py + 6, 4, 14);
      break;
    case 'mine':
      ctx.fillStyle = '#6b7280';
      ctx.beginPath();
      ctx.moveTo(px + 4, py + 36);
      ctx.lineTo(px + 10, py + 10);
      ctx.lineTo(px + 30, py + 10);
      ctx.lineTo(px + 36, py + 36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(px + 20, py + 28, 8, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'well':
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(px + 20, py + 22, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b82f6';
      ctx.beginPath();
      ctx.arc(px + 20, py + 22, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(px + 8, py + 4, 4, 10);
      ctx.fillRect(px + 28, py + 4, 4, 10);
      ctx.fillRect(px + 6, py + 2, 28, 4);
      break;
    case 'workshop':
      ctx.fillRect(px + 5, py + 14, 30, 22);
      ctx.fillStyle = '#4c1d95';
      ctx.fillRect(px + 24, py + 2, 8, 14);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath();
      ctx.arc(px + 28 + Math.sin(game.anim * 2) * 2, py + 2 - ((game.anim * 8) % 10), 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(px + 10, py + 26, 20, 6);
      break;
    case 'market':
      ctx.fillStyle = '#db2777';
      ctx.fillRect(px + 4, py + 8, 32, 8);
      ctx.fillStyle = '#fdf2f8';
      ctx.fillRect(px + 10, py + 8, 6, 8);
      ctx.fillRect(px + 24, py + 8, 6, 8);
      ctx.fillStyle = '#92400e';
      ctx.fillRect(px + 6, py + 20, 28, 12);
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px + 14, py + 26, 4, 0, Math.PI * 2);
      ctx.arc(px + 26, py + 26, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    case 'granary':
      ctx.fillStyle = '#a16207';
      ctx.fillRect(px + 10, py + 8, 20, 28);
      ctx.beginPath();
      ctx.arc(px + 20, py + 8, 10, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(px + 16, py + 20, 8, 8);
      break;
    default:
      ctx.fillRect(px + 5, py + 5, TILE - 10, TILE - 10);
  }
  // The building's own mark, so its purpose reads at a glance.
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.icon, px + 20, py + 24);
}

// A colonist: a coloured body, a face, a name overhead and the mark of the
// job they are doing, with a work ring while they labour.
function drawColonist(ctx, c, game) {
  const bob = c.state === 'walk' ? Math.sin(game.anim * 10 + c.id) * 1.5 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + 10, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.color;
  ctx.beginPath();
  ctx.arc(c.x, c.y + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fcd9b8';
  ctx.beginPath();
  ctx.arc(c.x, c.y - 7 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#222';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(c.name, c.x, c.y - 16 + bob);
  const job = JOBS[c.job] ?? JOBS.idle;
  ctx.font = '12px sans-serif';
  ctx.fillText(job.icon, c.x + 14, c.y - 12 + bob);
  if (c.carry) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(c.x - 12, c.y - 4 + bob, 7, 7);
    ctx.fillStyle = '#111';
    ctx.font = 'bold 8px sans-serif';
    ctx.fillText(String(c.carry.amount), c.x - 8.5, c.y + 3 + bob);
  }
  if (c.state === 'work' && c.progress > 0) {
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(c.x, c.y + bob, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * c.progress);
    ctx.stroke();
  }
}

// The placement ghost: the building's outline on the hovered tile, green
// when the plot can rise, red when it cannot.
function drawGhost(ctx, game) {
  const def = BUILDINGS[game.placing];
  if (!def) return;
  const px = game.hover.tx * TILE;
  const py = game.hover.ty * TILE;
  const ok = game.canPlace(game.hover.tx, game.hover.ty);
  ctx.fillStyle = ok ? 'rgba(34,197,94,0.35)' : 'rgba(239,68,68,0.35)';
  ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
  ctx.strokeStyle = ok ? '#22c55e' : '#ef4444';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  ctx.fillStyle = '#111';
  ctx.font = '20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(def.icon, px + 20, py + 27);
}

// A ring around whatever the player selected.
function drawSelection(ctx, game) {
  const s = game.selected;
  if (!s) return;
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  if (s.kind === 'colonist') {
    ctx.beginPath();
    ctx.arc(s.ref.x, s.ref.y, 16, 0, Math.PI * 2);
    ctx.stroke();
  } else if (s.kind === 'building') {
    ctx.strokeRect(s.ref.tx * TILE + 1, s.ref.ty * TILE + 1, TILE - 2, TILE - 2);
  }
}

// The light of the day: dusk falls after 18:00, and winter lays snow.
function drawLight(ctx, game) {
  const t = game.time;
  let alpha = 0;
  if (t > 0.5 && t < 0.9) alpha = 0.28 * Math.min(1, (t - 0.5) / 0.2);
  else if (t >= 0.9) alpha = 0.28 * Math.max(0.1, 1 - (t - 0.9) / 0.1);
  if (alpha > 0) {
    ctx.fillStyle = `rgba(8,8,48,${alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
  }
  if (game.season === 'Winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(0, 0, COLS * TILE, ROWS * TILE);
    // Snow settles on the treetops.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const tile = game.world.tiles[y][x];
        if (tile.tree) {
          ctx.beginPath();
          ctx.arc(x * TILE + 20, y * TILE + 8, 7, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
}
