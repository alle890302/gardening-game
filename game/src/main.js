// SEED & SEASON — main.js
// The game itself: state, the day loop, and every player action by name —
// plantSeedAt, waterBedAt, harvestBedAt, sprayBedAt, hoeBedAt, endDaySleep,
// sellCrop, buySeed, armShop. main.js wires the systems together; it holds no
// drawing and no crop data of its own.
import { CANVAS_W, CANVAS_H, START_COINS, START_SEEDS, HOE_COST, COMPOST_COST, MULCH_COST, OPEN_BEDS, MAX_BEDS, TOOLS, bedRect, seasonOfDay } from './config.js';
import { mulberry32, hashSeed } from './random.js';
import { CROPS, cropById, seasonGrowthRate, isRipe } from './crops.js';
import { newBed, plantInBed, waterBed, overnightBed, applyCompost, applyMulch, clearBed } from './soil.js';
import { rollDailyWeather, applyMorningWeather, weatherLabel } from './weather.js';
import { maybeSpawnAphids, sprayBed, ladybugVisit, clearLadybugs } from './pests.js';
import { rollMarketPrices, buySeed as marketBuySeed, sellHarvest, sellAllHarvest } from './market.js';
import { drawGarden } from './render.js';
import { attachInput } from './input.js';
import { sfx, setSoundEnabled } from './audio.js';
import { applyShot, runSelftest } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shotParam = params.get('shot');
const selftest = params.get('selftest') === '1';

export function newGameState(seedText) {
  const rng = mulberry32(hashSeed(seedText || 'seed-and-season'));
  const beds = [];
  for (let i = 0; i < MAX_BEDS; i++) beds.push(newBed(i >= OPEN_BEDS));
  const state = {
    day: 1,
    year: 1,
    coins: START_COINS,
    seeds: { ...START_SEEDS },
    harvest: {},
    beds,
    tool: 'can',
    selectedSeed: 'radish',
    weather: 'sunny',
    prices: {},
    messages: [],
    overlay: null,
    summary: null,
    paused: false,
    started: false,
    pendingApply: null,
    soundOn: true,
    stats: { planted: 0, harvested: 0, watered: 0, sold: 0, coinsEarned: 0, aphidsSprayed: 0, ladybugs: 0 },
    today: { planted: 0, watered: 0, harvested: 0, coinsEarned: 0 },
    rng,
    mouse: { x: 640, y: 400, inside: false },
    tick: 0,
  };
  state.weather = rollDailyWeather(rng, 1);
  applyMorningWeather(beds, state.weather);
  state.prices = rollMarketPrices(rng, null);
  return state;
}

function log(state, msg) {
  state.messages.push(msg);
  if (state.messages.length > 4) state.messages.shift();
  const el = document.getElementById('status');
  if (el) el.textContent = msg;
}

export function createGame(canvas) {
  const ctx = canvas.getContext('2d');
  let state = newGameState('seed-and-season');
  if (shotParam) {
    applyShot(state, Number(shotParam));
  }

  // ---- player actions ------------------------------------------------------
  const actions = {
    setMouse(m) { state.mouse = m; },
    startGame() { state.started = true; log(state, 'Welcome! Pick a seed, plant it, water it.'); },
    selectTool(toolId) {
      state.tool = toolId;
      state.pendingApply = null;
      const tool = TOOLS.find((t) => t.id === toolId);
      log(state, `${tool.name} in hand — ${tool.hint}`);
    },
    selectSeed(cropId) {
      state.selectedSeed = cropId;
      state.tool = 'trowel';
      const crop = cropById(cropId);
      log(state, `${crop.name} selected — click an empty bed to plant (trowel in hand).`);
    },
    buySeed(cropId) {
      const crop = cropById(cropId);
      if (marketBuySeed(state, crop)) {
        sfx.coin();
        log(state, `Bought 1 ${crop.name} seed for ${crop.seedCost} coins.`);
      } else {
        sfx.error();
        log(state, `Not enough coins for a ${crop.name} seed (${crop.seedCost}c). Sell some harvest!`);
      }
    },
    armShop(kind) {
      const cost = kind === 'compost' ? COMPOST_COST : MULCH_COST;
      if (state.coins < cost) {
        sfx.error();
        log(state, `Not enough coins for ${kind} (${cost}c).`);
        return;
      }
      state.pendingApply = kind;
      log(state, `${kind === 'compost' ? 'Compost' : 'Mulch'} ready — click a bed to apply it (${cost}c).`);
    },
    cancelApply() { state.pendingApply = null; },
    sellCrop(cropId) {
      const crop = cropById(cropId);
      const gained = sellHarvest(state, cropId, seasonOfDay(state.day));
      if (gained > 0) {
        sfx.coin();
        state.today.coinsEarned += gained;
        log(state, `Sold ${crop.name} harvest for ${gained} coins!`);
      } else {
        log(state, `No ${crop.name} in the basket yet — harvest a ripe one first.`);
      }
    },
    sellAll() {
      const gained = sellAllHarvest(state, seasonOfDay(state.day));
      if (gained > 0) {
        sfx.coin();
        state.today.coinsEarned += gained;
        log(state, `Sold the whole basket for ${gained} coins!`);
      } else {
        log(state, 'The basket is empty — nothing to sell.');
      }
    },
    waterAtMouse() {
      // Space: water the bed under the cursor, else the thirstiest planted bed.
      let target = -1;
      for (let i = 0; i < MAX_BEDS; i++) {
        const r = bedRect(i);
        if (state.mouse.x >= r.x && state.mouse.x <= r.x + r.w && state.mouse.y >= r.y && state.mouse.y <= r.y + r.h) target = i;
      }
      if (target === -1) {
        for (let i = 0; i < MAX_BEDS; i++) {
          const b = state.beds[i];
          if (!b.locked && b.cropId && b.moisture === 0) { target = i; break; }
        }
      }
      if (target >= 0) actions.useToolOnBed(target, 'can');
    },
    useToolOnBed(index, forceTool) {
      const bed = state.beds[index];
      const tool = forceTool || state.tool;
      // Shop items apply first, whatever the tool is.
      if (state.pendingApply) {
        const kind = state.pendingApply;
        const cost = kind === 'compost' ? COMPOST_COST : MULCH_COST;
        if (bed.locked || !bed.cropId) { sfx.error(); log(state, `${kind} needs a planted bed.`); return; }
        const ok = kind === 'compost' ? applyCompost(bed, cropById(bed.cropId)) : applyMulch(bed);
        if (!ok) { sfx.error(); log(state, kind === 'compost' ? 'That bed already has compost.' : 'That bed is already mulched.'); return; }
        state.coins -= cost;
        state.pendingApply = null;
        sfx.plant();
        log(state, kind === 'compost' ? 'Compost worked in — the crop jumps a whole stage!' : 'Mulch laid down — this bed holds water for 2 days.');
        return;
      }
      if (tool === 'hoe') {
        if (!bed.locked) { log(state, 'That bed is already open.'); return; }
        if (state.coins < HOE_COST) { sfx.error(); log(state, `Opening a bed costs ${HOE_COST} coins.`); return; }
        state.coins -= HOE_COST;
        bed.locked = false;
        sfx.plant();
        log(state, 'New bed opened with the hoe! Plant something in it.');
        return;
      }
      if (bed.locked) { sfx.error(); log(state, 'That bed is locked — open it with the Hoe (5).'); return; }
      if (tool === 'can') {
        waterBed(bed, 1);
        state.stats.watered += 1;
        state.today.watered += 1;
        sfx.water();
        log(state, bed.cropId ? `Watered the ${cropById(bed.cropId).name}. It will grow tonight.` : 'Watered the bed — now plant a seed in it.');
        return;
      }
      if (tool === 'trowel') {
        if (bed.cropId) { log(state, 'Something already grows here. Harvest it first.'); return; }
        const crop = cropById(state.selectedSeed);
        const count = state.seeds[crop.id] || 0;
        if (count <= 0) { sfx.error(); log(state, `Out of ${crop.name} seeds — buy more in the Seed Sack (BUY).`); return; }
        state.seeds[crop.id] = count - 1;
        plantInBed(bed, crop.id);
        state.stats.planted += 1;
        state.today.planted += 1;
        sfx.plant();
        log(state, `Planted ${crop.name} — water it so it grows tonight! (${crop.days}-day crop)`);
        return;
      }
      if (tool === 'basket') {
        if (!bed.cropId) { log(state, 'Nothing to harvest here.'); return; }
        const crop = cropById(bed.cropId);
        if (!isRipe(crop, bed.growth)) {
          log(state, `${crop.name} is not ripe yet — ${Math.max(0, crop.days - bed.growth).toFixed(1)} days to go. Keep watering!`);
          return;
        }
        state.harvest[crop.id] = (state.harvest[crop.id] || 0) + 1;
        state.stats.harvested += 1;
        state.today.harvested += 1;
        clearBed(bed);
        sfx.harvest();
        log(state, `Harvested a ${crop.name}! Sell it on the Market Board when the price is high.`);
        return;
      }
      if (tool === 'spray') {
        if (sprayBed(bed)) {
          state.stats.aphidsSprayed += 1;
          sfx.spray();
          log(state, 'Aphids sprayed away — the crop is safe!');
        } else {
          log(state, 'No aphids on this bed. Good.');
        }
        return;
      }
    },
    sleep() { endDaySleep(state); },
    togglePause() {
      state.paused = !state.paused;
      log(state, state.paused ? 'Paused.' : 'Back to the garden!');
    },
    toggleSound() {
      state.soundOn = !state.soundOn;
      setSoundEnabled(state.soundOn);
      log(state, state.soundOn ? 'Sound on.' : 'Sound off.');
    },
    restart() {
      state = newGameState('seed-and-season');
      state.started = true;
      log(state, 'A fresh garden — same soil, new year.');
    },
    closeOverlay() {
      state.overlay = null;
      state.summary = null;
    },
  };

  attachInput(canvas, actions, () => state);

  // Expose the game for the self-test and for debugging in the console.
  window.__game = { get state() { return state; }, actions, newGameState };

  // ---- frame loop -----------------------------------------------------------
  function frame() {
    if (!shotParam) state.tick += 1;
    else state.tick = 120; // frozen frame: screenshots stay deterministic
    drawGarden(state, ctx, state.mouse, state.tick);
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);

  if (selftest) {
    // Run synchronously at load so --dump-dom sees the result in the title.
    runSelftest(window.__game);
  }
  return { get state() { return state; }, actions };
}

// ---- the day loop -----------------------------------------------------------
export function endDaySleep(state) {
  if (state.overlay) return;
  sfx.sleep();
  const season = seasonOfDay(state.day);
  const drought = state.weather === 'drought';
  const events = [];
  clearLadybugs(state.beds);
  for (const bed of state.beds) {
    if (!bed.cropId) { overnightBed(bed, 1, drought); continue; }
    const crop = cropById(bed.cropId);
    const rate = seasonGrowthRate(crop, season);
    const note = overnightBed(bed, rate, drought);
    if (note) events.push(note);
  }
  // Pests arrive overnight; a ladybug may save the day.
  const aphidBed = maybeSpawnAphids(state.rng, state.beds);
  if (aphidBed) events.push(`aphids appeared on a ${cropById(aphidBed.cropId).name}`);
  const ladybugBed = ladybugVisit(state.rng, state.beds);
  if (ladybugBed) {
    state.stats.ladybugs += 1;
    events.push('a ladybug ate the aphids!');
  }
  // Advance the calendar.
  const sleptDay = state.day;
  state.day += 1;
  if (state.day > 28) {
    state.day = 1;
    state.year += 1;
    state.overlay = 'year';
    state.summary = null;
    state.today = { planted: 0, watered: 0, harvested: 0, coinsEarned: 0 };
    log(state, `Year ${state.year} begins — a fresh Spring!`);
    return;
  }
  // A new morning: weather, prices, and the summary of the day just slept.
  state.weather = rollDailyWeather(state.rng, state.day);
  applyMorningWeather(state.beds, state.weather);
  state.prices = rollMarketPrices(state.rng, state.prices);
  if (state.weather === 'rain') sfx.rain();
  state.summary = {
    day: sleptDay,
    planted: state.today.planted,
    watered: state.today.watered,
    harvested: state.today.harvested,
    coinsEarned: state.today.coinsEarned,
    coins: state.coins,
    events,
    nextWeather: state.weather,
  };
  state.today = { planted: 0, watered: 0, harvested: 0, coinsEarned: 0 };
  state.overlay = 'summary';
  log(state, `Day ${sleptDay} done — ${weatherLabel(state.weather).label} tomorrow.`);
}

// ---- boot --------------------------------------------------------------------
const canvas = document.getElementById('game');
if (canvas) createGame(canvas);
