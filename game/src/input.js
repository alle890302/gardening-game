// SEED & SEASON — input.js
// Mouse + keyboard: every click and keypress routes to one named action on the
// game. Hit regions come from render.js so the picture and the clicks agree.
import { CROPS } from './crops.js';
import { LAYOUT, TOOLS, bedRect } from './config.js';
import {
  seedRowRect, toolRowRect, harvestRowRect, shopButtonRect, sellAllRect, hit,
} from './render.js';

export function attachInput(canvas, actions, getState) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    actions.setMouse({ x: p.x, y: p.y, inside: true });
  });
  canvas.addEventListener('pointerleave', () => actions.setMouse({ x: 0, y: 0, inside: false }));

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event);
    actions.setMouse({ x: p.x, y: p.y, inside: true });
    const state = getState();
    if (!state.started) { actions.startGame(); return; }
    if (state.paused) { actions.togglePause(); return; }
    if (state.overlay) { actions.closeOverlay(); return; }
    handleClick(p, state, actions);
  });

  window.addEventListener('keydown', (event) => {
    const state = getState();
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '5') {
      actions.selectTool(TOOLS[Number(key) - 1].id);
      return;
    }
    if (key === ' ') {
      event.preventDefault();
      actions.waterAtMouse();
      return;
    }
    if (key === 's') { actions.sleep(); return; }
    if (key === 'p') { actions.togglePause(); return; }
    if (key === 'r') { actions.restart(); return; }
    if (key === 'm') { actions.toggleSound(); return; }
    if (key === 'escape') {
      if (state.overlay) actions.closeOverlay();
      else if (state.pendingApply) actions.cancelApply();
    }
  });
}

function handleClick(p, state, actions) {
  // Sleep button.
  if (hit(p, LAYOUT.sleepButton)) { actions.sleep(); return; }
  // Seed sack: left part selects the seed, BUY corner buys one.
  for (let i = 0; i < CROPS.length; i++) {
    const r = seedRowRect(i);
    if (hit(p, r)) {
      if (p.x > r.x + r.w - 58 && p.y > r.y + 24) actions.buySeed(CROPS[i].id);
      else actions.selectSeed(CROPS[i].id);
      return;
    }
  }
  // Tools.
  for (let i = 0; i < TOOLS.length; i++) {
    if (hit(p, toolRowRect(i))) { actions.selectTool(TOOLS[i].id); return; }
  }
  // Harvest basket: click a row to sell that crop.
  for (let i = 0; i < CROPS.length; i++) {
    if (hit(p, harvestRowRect(i))) { actions.sellCrop(CROPS[i].id); return; }
  }
  // Garden shop.
  if (hit(p, shopButtonRect('compost'))) { actions.armShop('compost'); return; }
  if (hit(p, shopButtonRect('mulch'))) { actions.armShop('mulch'); return; }
  if (hit(p, sellAllRect())) { actions.sellAll(); return; }
  // Beds.
  for (let i = 0; i < 12; i++) {
    if (hit(p, bedRect(i))) { actions.useToolOnBed(i); return; }
  }
}
