// SEED & SEASON — render.js
// Every pixel of the garden is drawn here, in plain canvas 2D: the season
// calendar strip, the seed sack, the harvest basket, the market board, the
// twelve beds with crops at five growth stages, the watering can in hand,
// butterflies, weather and the day-summary overlay. Nothing is an image file.
import { CANVAS_W, CANVAS_H, LAYOUT, PALETTE, SEASONS, SEASON_COLORS, TOOLS, bedRect, seasonOfDay, dayInSeason } from './config.js';
import { CROPS, cropById, growthStage, isRipe, GROWTH_STAGES } from './crops.js';
import { weatherLabel } from './weather.js';
import { sellPriceOf } from './market.js';

export function seedRowRect(i) {
  return { x: 10, y: 92 + i * 46, w: 190, h: 42 };
}
export function toolRowRect(i) {
  return { x: 10, y: 424 + i * 44, w: 190, h: 40 };
}
export function harvestRowRect(i) {
  return { x: 1080, y: 94 + i * 34, w: 190, h: 30 };
}
export function priceRowRect(i) {
  return { x: 1080, y: 318 + i * 36, w: 190, h: 32 };
}
export function shopButtonRect(kind) {
  return kind === 'compost' ? { x: 1080, y: 586, w: 190, h: 34 } : { x: 1080, y: 624, w: 190, h: 34 };
}
export function sellAllRect() {
  return { x: 1080, y: 666, w: 190, h: 36 };
}

function hit(p, r) {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
  if (title) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, x + 12, y + 22);
  }
}

// ---- crop drawing: one recognisable silhouette per crop per stage --------
function drawLeaf(ctx, x, y, len, ang, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawCrop(ctx, crop, stage, cx, soilY, s, tick) {
  const bob = stage === 4 ? Math.sin(tick / 14 + cx) * 1.5 : 0;
  ctx.save();
  ctx.translate(cx, soilY + bob);
  ctx.scale(s, s);
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.arc(dx, -4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (stage === 1) {
    drawLeaf(ctx, 0, -4, 16, -0.5, crop.leaf);
    drawLeaf(ctx, 0, -4, 16, 0.5, crop.leaf);
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -12);
    ctx.stroke();
  } else if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    for (const [dx, ang] of [[-10, -0.9], [10, 0.9], [0, 0]]) drawLeaf(ctx, 0, -20, 20, ang, crop.leaf);
  } else if (stage === 3) {
    // Bushy / flowering stage.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -34);
    ctx.stroke();
    for (const [dx, dy, ang] of [[-16, -22, -1.0], [16, -22, 1.0], [-8, -34, -0.4], [8, -34, 0.4], [0, -40, 0]]) {
      drawLeaf(ctx, dx, dy, 24, ang, crop.leaf);
    }
    // First flowers / fruit buds in the crop's own colour.
    ctx.fillStyle = crop.color;
    for (const [fx, fy] of [[-12, -38], [12, -38], [0, -46]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Ripe: each crop unmistakable.
    if (crop.id === 'radish') {
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.arc(0, -12, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-6, -18, 5, 0, Math.PI * 2);
      ctx.fill();
      for (const ang of [-0.7, 0, 0.7]) drawLeaf(ctx, 0, -28, 26, ang, crop.leaf);
    } else if (crop.id === 'lettuce') {
      ctx.fillStyle = '#8fc97e';
      ctx.beginPath();
      ctx.arc(0, -16, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#a8dba0';
      ctx.beginPath();
      ctx.arc(0, -14, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#5d9151';
      ctx.lineWidth = 2;
      for (let a = 0; a < 5; a++) {
        ctx.beginPath();
        ctx.arc(0, -16, 20, a * 1.25, a * 1.25 + 0.7);
        ctx.stroke();
      }
    } else if (crop.id === 'carrot') {
      for (const ang of [-0.6, -0.2, 0.2, 0.6]) drawLeaf(ctx, 0, -30, 30, ang, crop.leaf);
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.moveTo(-13, -30);
      ctx.lineTo(13, -30);
      ctx.lineTo(4, 2);
      ctx.lineTo(-4, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#b85c1e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, -18);
      ctx.lineTo(8, -18);
      ctx.moveTo(-6, -8);
      ctx.lineTo(6, -8);
      ctx.stroke();
    } else if (crop.id === 'tomato') {
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(-14, -44);
      ctx.moveTo(18, 0);
      ctx.lineTo(14, -44);
      ctx.stroke();
      for (const [dx, dy, ang] of [[-14, -26, -1.0], [14, -26, 1.0], [0, -40, 0]]) drawLeaf(ctx, dx, dy, 26, ang, crop.leaf);
      ctx.fillStyle = crop.color;
      for (const [fx, fy] of [[-14, -32], [12, -36], [0, -26]]) {
        ctx.beginPath();
        ctx.arc(fx, fy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8a0a0';
        ctx.beginPath();
        ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = crop.color;
      }
    } else if (crop.id === 'sunflower') {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, -30, 2, -58);
      ctx.stroke();
      drawLeaf(ctx, -2, -30, 24, -1.1, crop.leaf);
      ctx.fillStyle = crop.color;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ctx.save();
        ctx.translate(2, -66);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -16, 6, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.arc(2, -66, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b4a2f';
      for (const [dx, dy] of [[-5, -4], [5, -4], [0, 4], [-4, 2], [4, 0]]) {
        ctx.beginPath();
        ctx.arc(2 + dx, -66 + dy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (crop.id === 'pumpkin') {
      for (const ang of [-0.8, 0.8]) drawLeaf(ctx, 0, -14, 26, ang, crop.leaf);
      ctx.fillStyle = crop.color;
      ctx.beginPath();
      ctx.ellipse(0, -16, 34, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85c1e';
      ctx.lineWidth = 3;
      for (const dx of [-16, 0, 16]) {
        ctx.beginPath();
        ctx.ellipse(dx, -16, 8, 24, 0, -Math.PI / 2.4, Math.PI / 2.4);
        ctx.stroke();
      }
      ctx.strokeStyle = '#4c8c3f';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.quadraticCurveTo(4, -50, 12, -48);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ---- the watering can, drawn at the cursor and in the bottom bar ---------
export function drawWateringCan(ctx, x, y, s, tint) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = tint || '#5aa9e6';
  ctx.strokeStyle = '#2f6da3';
  ctx.lineWidth = 2;
  // Body
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(10, 14);
  ctx.lineTo(-10, 14);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spout
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(28, -14);
  ctx.lineTo(30, -8);
  ctx.lineTo(14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Rose head + drops
  ctx.fillStyle = '#7fb069';
  ctx.beginPath();
  ctx.arc(29, -13, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5aa9e6';
  for (const [dx, dy] of [[34, -4], [30, 2], [38, 4]]) {
    ctx.beginPath();
    ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Handle
  ctx.beginPath();
  ctx.arc(-2, -8, 12, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawToolIcon(ctx, toolId, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  if (toolId === 'can') {
    drawWateringCan(ctx, 0, 0, 1);
  } else if (toolId === 'trowel') {
    ctx.fillStyle = '#c9b489';
    ctx.fillRect(-2, -14, 5, 12);
    ctx.fillStyle = '#8a97a3';
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.lineTo(7, -2);
    ctx.lineTo(2, 14);
    ctx.lineTo(-3, 14);
    ctx.closePath();
    ctx.fill();
  } else if (toolId === 'basket') {
    ctx.strokeStyle = '#8a5a3b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -2, 10, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.moveTo(-14, -2);
    ctx.lineTo(14, -2);
    ctx.lineTo(10, 12);
    ctx.lineTo(-10, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d94f3d';
    ctx.beginPath();
    ctx.arc(-4, -4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e9b949';
    ctx.beginPath();
    ctx.arc(5, -5, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (toolId === 'spray') {
    ctx.fillStyle = '#5aa9e6';
    ctx.fillRect(-6, -4, 12, 18);
    ctx.fillStyle = '#2f6da3';
    ctx.fillRect(-8, -10, 16, 7);
    ctx.fillStyle = '#8a97a3';
    ctx.fillRect(4, -16, 10, 5);
    ctx.fillStyle = '#bfe3ff';
    for (const [dx, dy] of [[16, -16], [20, -10], [16, -6]]) {
      ctx.beginPath();
      ctx.arc(dx, dy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolId === 'hoe') {
    ctx.strokeStyle = '#6b4a2f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-8, 14);
    ctx.lineTo(8, -10);
    ctx.stroke();
    ctx.fillStyle = '#8a97a3';
    ctx.beginPath();
    ctx.moveTo(8, -10);
    ctx.lineTo(20, -14);
    ctx.lineTo(16, -2);
    ctx.lineTo(6, 0);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// ---- beds -----------------------------------------------------------------
function drawBed(ctx, state, index, tick) {
  const bed = state.beds[index];
  const r = bedRect(index);
  const cx = r.x + r.w / 2;
  const soilY = r.y + r.h - 34;
  // Grass mound under the bed.
  ctx.fillStyle = index % 2 ? '#7fa465' : '#86ac6b';
  rr(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 12);
  ctx.fill();
  if (bed.locked) {
    ctx.fillStyle = '#6e8a54';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#55703f';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    rr(ctx, r.x + 6, r.y + 6, r.w - 12, r.h - 12, 8);
    ctx.stroke();
    ctx.setLineDash([]);
    // Padlock drawn in vector — no emoji font needed.
    ctx.fillStyle = '#eef3d8';
    ctx.beginPath();
    ctx.arc(cx, r.y + 52, 9, Math.PI, 0);
    ctx.stroke();
    ctx.fillRect(cx - 11, r.y + 52, 22, 16);
    ctx.fillStyle = '#eef3d8';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOCKED', cx, r.y + 96);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('Hoe it open — 8 coins', cx, r.y + 118);
    ctx.fillText('(press 5, then click)', cx, r.y + 138);
    return;
  }
  // Soil: wet beds are dark, dry beds pale and cracked.
  ctx.fillStyle = bed.moisture > 0 ? PALETTE.soilWet : PALETTE.soil;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.strokeStyle = PALETTE.soilDark;
  ctx.lineWidth = 3;
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const y = r.y + (i * r.h) / 4;
    ctx.beginPath();
    ctx.moveTo(r.x + 10, y);
    ctx.lineTo(r.x + r.w - 10, y);
    ctx.stroke();
  }
  // Moisture drops.
  if (bed.moisture > 0) {
    ctx.fillStyle = '#5aa9e6';
    for (let i = 0; i < bed.moisture * 3; i++) {
      const dx = 24 + i * 26;
      ctx.beginPath();
      ctx.arc(r.x + dx, r.y + r.h - 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (bed.cropId) {
    ctx.fillStyle = '#ffd9a0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRY — water me!', cx, r.y + 18);
  }
  // Mulch straw + compost specks.
  if (bed.mulch) {
    ctx.strokeStyle = '#d9c27a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const x = r.x + 20 + i * 28;
      ctx.beginPath();
      ctx.moveTo(x, soilY + 8);
      ctx.lineTo(x + 12, soilY + 2);
      ctx.stroke();
    }
  }
  if (bed.compost) {
    ctx.fillStyle = '#3b2f23';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(r.x + 30 + i * 30, soilY + 12, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // The crop itself.
  if (bed.cropId) {
    const crop = cropById(bed.cropId);
    const stage = growthStage(crop, bed.growth);
    drawCrop(ctx, crop, stage, cx, soilY, 1.05, tick);
    // Growth stage label + progress bar.
    ctx.fillStyle = 'rgba(247,239,220,0.95)';
    rr(ctx, cx - 62, r.y + 8, 124, 22, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${crop.name} · ${GROWTH_STAGES[stage]}`, cx, r.y + 23);
    ctx.fillStyle = '#d8c9a3';
    rr(ctx, cx - 52, r.y + r.h - 26, 104, 7, 3);
    ctx.fill();
    ctx.fillStyle = isRipe(crop, bed.growth) ? PALETTE.gold : PALETTE.good;
    const frac = Math.min(1, bed.growth / crop.days);
    rr(ctx, cx - 52, r.y + r.h - 26, 104 * frac, 7, 3);
    ctx.fill();
    if (isRipe(crop, bed.growth)) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText('★ RIPE — harvest! ★', cx, r.y + 40);
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed — plant a seed', cx, r.y + 62);
  }
  // Aphids: dark specks + warning badge.
  if (bed.aphids > 0) {
    ctx.fillStyle = '#2b2b2b';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(cx - 30 + i * 10, soilY - 30 - (i % 3) * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#b3402e';
    ctx.beginPath();
    ctx.arc(r.x + r.w - 18, r.y + 18, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', r.x + r.w - 18, r.y + 23);
    ctx.fillStyle = '#ffd9d9';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('APHIDS! Spray me (4)', cx, r.y + 40);
  }
  // Ladybug ally.
  if (bed.ladybug) {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(r.x + 22, r.y + 22, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2b2b2b';
    for (const [dx, dy] of [[-3, -2], [3, -2], [0, 3]]) {
      ctx.beginPath();
      ctx.arc(r.x + 22 + dx, r.y + 22 + dy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('ladybug ate the aphids!', r.x + 34, r.y + 26);
  }
  // Fresh water droplets.
  if (bed.wateredToday) {
    ctx.fillStyle = 'rgba(90,169,230,0.9)';
    for (let i = 0; i < 3; i++) {
      const dy = ((tick * 2 + i * 14) % 46);
      ctx.beginPath();
      ctx.arc(cx - 24 + i * 24, r.y + 46 + dy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// ---- top bar: title, season calendar, day, coins, weather -----------------
function drawTopBar(ctx, state) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = '#5d7d46';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#f7efdc';
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'left';
  // Drawn sprout mark (no emoji font needed).
  ctx.fillStyle = '#a8dba0';
  ctx.beginPath();
  ctx.ellipse(20, 30, 5, 11, -0.5, 0, Math.PI * 2);
  ctx.ellipse(30, 30, 5, 11, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7efdc';
  ctx.fillText('SEED & SEASON', 42, 40);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6c2';
  ctx.fillText('a year in one garden', 16, 56);

  // Season calendar strip: 4 seasons x 7 day-dots, current day lit.
  const calX = 330;
  const calW = 560;
  const seasonW = calW / 4;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  rr(ctx, calX, 8, calW, 48, 10);
  ctx.fill();
  for (let s = 0; s < 4; s++) {
    const sx = calX + s * seasonW;
    const current = SEASONS[s] === seasonOfDay(state.day);
    ctx.fillStyle = current ? '#fff' : SEASON_COLORS[SEASONS[s]];
    if (current) {
      rr(ctx, sx + 3, 11, seasonW - 6, 42, 8);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
    }
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(SEASONS[s].toUpperCase(), sx + seasonW / 2, 26);
    for (let d = 0; d < 7; d++) {
      const dx = sx + 22 + d * 15;
      const dayNum = s * 7 + d + 1;
      const isToday = dayNum === state.day;
      const isPast = dayNum < state.day;
      ctx.beginPath();
      ctx.arc(dx, 42, isToday ? 6 : 4.5, 0, Math.PI * 2);
      ctx.fillStyle = isToday ? '#b3402e' : isPast ? '#fff' : 'rgba(255,255,255,0.55)';
      ctx.fill();
      if (isToday) {
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  // Day / year / coins / weather, right side.
  const w = weatherLabel(state.weather);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(`Day ${state.day} / 28 · Year ${state.year}`, 1270, 26);
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`● ${state.coins} coins`, 1270, 50);
  ctx.fillStyle = '#d8e6c2';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`${w.icon} ${w.label} — ${w.note}`, 912, 40);
}

// ---- left panel: seed sack + tools ----------------------------------------
function drawLeftPanel(ctx, state) {
  const p = LAYOUT.leftPanel;
  panel(ctx, p.x + 6, p.y + 6, p.w - 12, 300, 'SEED SACK');
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = seedRowRect(i);
    const count = state.seeds[crop.id] || 0;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : count > 0 ? '#fffdf4' : '#efe8d2';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.accent : '#d8c9a3';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    drawCrop(ctx, crop, 4, r.x + 24, r.y + 38, 0.42, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 44, r.y + 18);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(crop.note, r.x + 44, r.y + 33);
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = count > 0 ? PALETTE.ink : PALETTE.bad;
    ctx.fillText(`x${count}`, r.x + r.w - 52, r.y + 20);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(`BUY ${crop.seedCost}c`, r.x + r.w - 6, r.y + 36);
  }
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Click a seed to plant it ·', 16, 388);
  ctx.fillText('click BUY to buy one more.', 16, 402);

  panel(ctx, p.x + 6, p.y + 352, p.w - 12, 300, 'TOOLS  (keys 1-5)');
  for (let i = 0; i < TOOLS.length; i++) {
    const tool = TOOLS[i];
    const r = toolRowRect(i);
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? '#cfe8ff' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.fill();
    ctx.strokeStyle = active ? '#2f6da3' : '#d8c9a3';
    ctx.lineWidth = active ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 8);
    ctx.stroke();
    drawToolIcon(ctx, tool.id, r.x + 22, r.y + 22, 1.0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(tool.name, r.x + 44, r.y + 17);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(tool.verb, r.x + 44, r.y + 32);
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(`[${tool.key}]`, r.x + r.w - 10, r.y + 24);
  }
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('Space = water · S = sleep', 16, 668);
  ctx.fillText('P = pause · R = restart', 16, 684);
}

// ---- right panel: harvest basket, market board, garden shop ---------------
function drawRightPanel(ctx, state) {
  const p = LAYOUT.rightPanel;
  const season = seasonOfDay(state.day);
  panel(ctx, p.x + 6, p.y + 6, p.w - 12, 236, 'HARVEST BASKET');
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = harvestRowRect(i);
    const count = state.harvest[crop.id] || 0;
    const price = sellPriceOf(crop, season, state.prices);
    ctx.fillStyle = count > 0 ? '#fffdf4' : '#efe8d2';
    rr(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    drawCrop(ctx, crop, 4, r.x + 18, r.y + 27, 0.32, 0);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 34, r.y + 14);
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText(`x${count}`, r.x + 34, r.y + 27);
    ctx.textAlign = 'right';
    ctx.fillStyle = count > 0 ? PALETTE.good : PALETTE.inkSoft;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText(count > 0 ? `SELL ${price}c ea` : `${price}c ea`, r.x + r.w - 6, r.y + 19);
  }
  panel(ctx, p.x + 6, p.y + 248, p.w - 12, 236, 'MARKET BOARD');
  for (let i = 0; i < CROPS.length; i++) {
    const crop = CROPS[i];
    const r = priceRowRect(i);
    const price = sellPriceOf(crop, season, state.prices);
    const up = state.prices && state.prices[crop.id] ? state.prices[crop.id].up : true;
    const seasonBonus = season === crop.bestSeason;
    ctx.fillStyle = seasonBonus ? '#ffe9a8' : '#fffdf4';
    rr(ctx, r.x, r.y, r.w, r.h, 7);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, r.x + 10, r.y + 21);
    ctx.textAlign = 'right';
    ctx.fillStyle = up ? PALETTE.good : PALETTE.bad;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`${up ? '▲' : '▼'} ${price}c${seasonBonus ? '  ★x2 season!' : ''}`, r.x + r.w - 8, r.y + 21);
  }
  panel(ctx, p.x + 6, p.y + 492, p.w - 12, 118, 'GARDEN SHOP');
  const compost = shopButtonRect('compost');
  const mulch = shopButtonRect('mulch');
  for (const [rect, label, cost, armed] of [
    [compost, 'Compost +1 stage', 5, state.pendingApply === 'compost'],
    [mulch, 'Mulch holds water', 4, state.pendingApply === 'mulch'],
  ]) {
    ctx.fillStyle = armed ? '#ffe9a8' : '#fffdf4';
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    ctx.strokeStyle = armed ? PALETTE.accent : '#d8c9a3';
    ctx.lineWidth = armed ? 3 : 1.5;
    rr(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, rect.x + 10, rect.y + 22);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`${cost}c`, rect.x + rect.w - 10, rect.y + 22);
  }
  const sellAll = sellAllRect();
  const totalHarvest = CROPS.reduce((n, c) => n + (state.harvest[c.id] || 0), 0);
  ctx.fillStyle = totalHarvest > 0 ? PALETTE.good : '#b9b09a';
  rr(ctx, sellAll.x, sellAll.y, sellAll.w, sellAll.h, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SELL ALL HARVEST', sellAll.x + sellAll.w / 2, sellAll.y + 23);
}

// ---- butterflies, garden header, bottom bar -------------------------------
function drawButterflies(ctx, tick) {
  const spots = [
    { x: 300, y: 130, c: '#e9a8c8', ph: 0 },
    { x: 900, y: 700, c: '#a8c8e9', ph: 40 },
    { x: 640, y: 96, c: '#e9d28a', ph: 80 },
  ];
  for (const b of spots) {
    const t = tick + b.ph;
    const x = b.x + Math.sin(t / 30) * 26;
    const y = b.y + Math.cos(t / 22) * 12;
    const flap = Math.sin(t / 5) * 0.6;
    ctx.fillStyle = b.c;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(flap * 0.3);
    ctx.beginPath();
    ctx.ellipse(-5, 0, 6, 9, -0.5 - flap * 0.4, 0, Math.PI * 2);
    ctx.ellipse(5, 0, 6, 9, 0.5 + flap * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBottomBar(ctx, state) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = '#5d7d46';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const tool = TOOLS.find((t) => t.id === state.tool);
  // "In hand" — the watering can (or current tool) is always visible here.
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  rr(ctx, 12, 748, 300, 44, 10);
  ctx.fill();
  drawToolIcon(ctx, state.tool, 40, 772, 1.1);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`In hand: ${tool.name}`, 66, 766);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#d8e6c2';
  ctx.fillText(tool.hint, 66, 784);
  // Message line.
  ctx.fillStyle = '#fff';
  ctx.font = '14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const msg = state.messages[state.messages.length - 1] || 'Welcome to your garden! Plant a seed, water it, harvest it.';
  ctx.fillText(msg.slice(0, 90), 640, 772);
  // Sleep button.
  const s = LAYOUT.sleepButton;
  ctx.fillStyle = '#d97b29';
  rr(ctx, s.x, s.y, s.w, s.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SLEEP  (S)', s.x + s.w / 2, s.y + 28);
}

// ---- overlays --------------------------------------------------------------
function drawOverlayCard(ctx, title, lines, foot) {
  ctx.fillStyle = 'rgba(30,40,20,0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  const w = 560;
  const h = 120 + lines.length * 30;
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 14);
  ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, CANVAS_W / 2, y + 44);
  ctx.font = '16px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillText(line, CANVAS_W / 2, y + 84 + i * 30);
  });
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(foot, CANVAS_W / 2, y + h - 20);
}

// ---- main draw -------------------------------------------------------------
export function drawGarden(state, ctx, mouse, tick) {
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  // Lawn.
  ctx.fillStyle = PALETTE.lawn;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Grass tufts.
  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const gx = (i * 173) % 1280;
    const gy = 70 + ((i * 97) % 660);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 4, gy - 8);
    ctx.moveTo(gx + 6, gy);
    ctx.lineTo(gx + 8, gy - 9);
    ctx.stroke();
  }
  drawButterflies(ctx, tick);
  // Garden header: season + weather banner inside the garden area.
  const season = seasonOfDay(state.day);
  ctx.fillStyle = 'rgba(247,239,220,0.95)';
  rr(ctx, 226, 72, 828, 34, 9);
  ctx.fill();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const w = weatherLabel(state.weather);
  ctx.fillText(
    `${season} · Day ${dayInSeason(state.day)} of 7  —  ${w.icon} ${w.label}: ${w.note}  —  12 beds, 6 crops, 4 seasons`,
    640, 94,
  );

  for (let i = 0; i < 12; i++) drawBed(ctx, state, i, tick);
  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);

  // Tool cursor: the watering can (or current tool) follows the mouse.
  if (mouse && mouse.inside && !state.overlay) {
    ctx.save();
    ctx.globalAlpha = 0.95;
    drawToolIcon(ctx, state.tool, mouse.x, mouse.y - 8, 1.15);
    ctx.restore();
    ctx.fillStyle = 'rgba(59,47,35,0.85)';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'left';
    const tool = TOOLS.find((t) => t.id === state.tool);
    ctx.fillText(tool.name, mouse.x + 18, mouse.y - 12);
  }

  if (state.overlay === 'summary' && state.summary) {
    const s = state.summary;
    drawOverlayCard(
      ctx,
      `Day ${s.day} complete — ${seasonOfDay(s.day)}`,
      [
        `Planted ${s.planted} · Watered ${s.watered} · Harvested ${s.harvested} crops`,
        `Coins earned today: ${s.coinsEarned}  ·  Coins now: ${s.coins}`,
        s.events.length ? `Tonight: ${s.events.join(' · ')}` : 'A quiet night in the garden.',
        `Tomorrow: ${weatherLabel(s.nextWeather).icon} ${weatherLabel(s.nextWeather).label} — ${weatherLabel(s.nextWeather).note}`,
      ],
      'Click anywhere to keep gardening',
    );
  } else if (state.overlay === 'year') {
    drawOverlayCard(
      ctx,
      `Year ${state.year - 1} complete!`,
      [
        `You harvested ${state.stats.harvested} crops and earned ${state.stats.coinsEarned} coins.`,
        `Aphids sprayed: ${state.stats.aphidsSprayed} · Ladybug visits: ${state.stats.ladybugs}`,
        `Year ${state.year} begins — a fresh Spring, same garden.`,
      ],
      'Click anywhere to start the new year',
    );
  } else if (state.paused) {
    drawOverlayCard(ctx, 'Paused', ['Take a breath. The garden waits for you.'], 'Press P or click to resume');
  } else if (!state.started) {
    drawOverlayCard(
      ctx,
      'SEED & SEASON',
      [
        'Plant seeds · water with the can · harvest before the season turns.',
        '6 crops, 4 seasons, rain, drought, aphids, ladybugs and a daily market.',
        'Mouse: plant / water / harvest · 1–5: tools · Space: water · S: sleep',
      ],
      'Click anywhere to start gardening',
    );
  }
}

export { hit };
