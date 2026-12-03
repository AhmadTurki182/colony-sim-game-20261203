// Havenbrook: the player's hands — mouse clicks on the map and the keyboard.
// Clicking picks a building from the menu and a tile to raise it on; clicking
// a colonist or a finished building selects it; Esc or right-click cancels.
import { TILE, BUILD_ORDER } from './config.js';

// Wire the canvas and the keyboard to one game object. The game object must
// expose: placing, hover, selected, canPlace(tx, ty), tryPlace(tx, ty),
// selectAt(tx, ty, px, py), setPlacing(key), toggleMenu(), togglePause(),
// cycleSpeed(dir) and cancel().
export function attachInput(canvas, game) {
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    game.hover = { tx: Math.floor(px / TILE), ty: Math.floor(py / TILE), px, py };
  });
  canvas.addEventListener('mouseleave', () => {
    game.hover = null;
  });
  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    game.cancel();
  });
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const tx = Math.floor(px / TILE);
    const ty = Math.floor(py / TILE);
    if (game.placing) {
      game.tryPlace(tx, ty);
      return;
    }
    game.selectAt(tx, ty, px, py);
  });
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ') {
      event.preventDefault();
      game.togglePause();
    } else if (key === 'p') {
      game.togglePause();
    } else if (key === 'escape') {
      game.cancel();
    } else if (key === 'b') {
      game.toggleMenu();
    } else if (key === '+' || key === '=') {
      game.cycleSpeed(1);
    } else if (key === '-') {
      game.cycleSpeed(-1);
    } else if (/^[1-8]$/.test(key)) {
      const def = BUILD_ORDER[Number(key) - 1];
      if (def) game.setPlacing(def);
    }
  });
}
