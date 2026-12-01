// SEED & SEASON — shots.js
// Deterministic screenshot states (?shot=1..4) and the scripted self-test
// (?selftest=1). Each shot sets one fixed garden by hand — no dice rolls at
// capture time — so the same URL always renders the same picture.
import { plantInBed } from './soil.js';
import { rollMarketPrices } from './market.js';

function setBed(state, index, cropId, growth, moisture, extra) {
  const bed = state.beds[index];
  bed.locked = false;
  plantInBed(bed, cropId);
  bed.growth = growth;
  bed.moisture = moisture;
  if (extra) Object.assign(bed, extra);
}

export function applyShot(state, n) {
  state.started = true;
  state.paused = false;
  state.overlay = null;
  state.summary = null;
  state.tick = 120;
  // Fixed prices per shot so the market board reads the same every time.
  state.prices = {
    radish: { mult: 1.1, up: true },
    lettuce: { mult: 0.85, up: false },
    carrot: { mult: 1.2, up: true },
    tomato: { mult: 1.25, up: true },
    sunflower: { mult: 0.9, up: false },
    pumpkin: { mult: 1.3, up: true },
  };

  if (n === 1) {
    // COVER — summer mid-garden: crops at four growth stages at once.
    state.day = 10; // Summer, day 3 of 7
    state.year = 1;
    state.weather = 'sunny';
    state.coins = 128;
    state.seeds = { radish: 6, lettuce: 4, carrot: 3, tomato: 2, sunflower: 2, pumpkin: 1 };
    state.harvest = { radish: 3, carrot: 2, tomato: 1 };
    state.tool = 'can';
    state.selectedSeed = 'tomato';
    state.mouse = { x: 700, y: 330, inside: true };
    setBed(state, 0, 'radish', 1, 1); // ripe
    setBed(state, 1, 'lettuce', 1.5, 1); // flowering
    setBed(state, 2, 'carrot', 1.5, 0); // young, dry — needs water
    setBed(state, 3, 'tomato', 3, 2, { compost: true }); // flowering + compost
    setBed(state, 4, 'sunflower', 5, 1); // ripe
    setBed(state, 5, 'pumpkin', 3, 1, { mulch: true }); // young + mulch
    setBed(state, 6, 'lettuce', 2, 2); // ripe
    setBed(state, 7, 'carrot', 0.8, 1); // sprout
    setBed(state, 8, 'tomato', 4, 1); // ripe
    state.beds[9].locked = false; // freshly hoed, empty
    state.messages = ['Summer sun — tomatoes earn DOUBLE this season!'];
  } else if (n === 2) {
    // PLANT — spring planting day in the rain.
    state.day = 2; // Spring, day 2
    state.weather = 'rain';
    state.coins = 46;
    state.seeds = { radish: 4, lettuce: 3, carrot: 2, tomato: 1, sunflower: 1, pumpkin: 0 };
    state.harvest = {};
    state.tool = 'trowel';
    state.selectedSeed = 'carrot';
    state.mouse = { x: 420, y: 420, inside: true };
    setBed(state, 0, 'radish', 0.4, 2); // sprout, rain-soaked
    setBed(state, 1, 'lettuce', 0.1, 2); // just planted
    state.beds[2].locked = false; // empty bed, just hoed open
    state.messages = ['Rain waters every bed for free — plant now, save your water!'];
  } else if (n === 3) {
    // HARVEST — autumn pumpkin day, market board high.
    state.day = 18; // Autumn, day 4 of 7
    state.weather = 'sunny';
    state.coins = 240;
    state.seeds = { radish: 2, lettuce: 1, carrot: 2, tomato: 0, sunflower: 1, pumpkin: 2 };
    state.harvest = { pumpkin: 2, sunflower: 1, carrot: 1 };
    state.tool = 'basket';
    state.selectedSeed = 'pumpkin';
    state.mouse = { x: 560, y: 500, inside: true };
    setBed(state, 0, 'radish', 1, 0); // ripe
    setBed(state, 1, 'carrot', 3, 1); // ripe
    setBed(state, 2, 'tomato', 4, 0); // ripe
    setBed(state, 3, 'lettuce', 2, 1); // ripe
    setBed(state, 4, 'sunflower', 5, 1); // ripe
    setBed(state, 5, 'pumpkin', 7, 1); // THE big ripe pumpkin
    setBed(state, 6, 'pumpkin', 5.5, 2); // nearly ripe
    setBed(state, 7, 'carrot', 2.2, 1); // flowering
    state.messages = ['Pumpkin season! Autumn pays DOUBLE for pumpkins — sell high!'];
  } else if (n === 4) {
    // DAY END — day summary overlay + an aphid event and a ladybug ally.
    state.day = 15; // Summer, day 1 of 7
    state.weather = 'dew';
    state.coins = 96;
    state.seeds = { radish: 3, lettuce: 2, carrot: 1, tomato: 1, sunflower: 0, pumpkin: 1 };
    state.harvest = { lettuce: 2, radish: 1 };
    state.tool = 'spray';
    state.selectedSeed = 'lettuce';
    state.mouse = { x: 958, y: 200, inside: true }; // spray can over the aphid tomato
    setBed(state, 0, 'radish', 1, 1);
    setBed(state, 1, 'lettuce', 1.2, 1);
    setBed(state, 2, 'carrot', 2.1, 0);
    setBed(state, 3, 'tomato', 2.5, 1, { aphids: 1 }); // aphids! spray me
    setBed(state, 4, 'sunflower', 3.5, 1);
    setBed(state, 5, 'pumpkin', 4, 1);
    setBed(state, 6, 'lettuce', 2, 1, { ladybug: true }); // ladybug ally
    setBed(state, 7, 'carrot', 1.4, 2);
    state.summary = {
      day: 15,
      planted: 3,
      watered: 6,
      harvested: 2,
      coinsEarned: 34,
      coins: 96,
      events: ['aphids appeared on a Tomato', 'a ladybug ate the aphids!'],
      nextWeather: 'rain',
    };
    state.overlay = 'summary';
    state.messages = ['Day 15 done — aphids came, but the ladybug saved a crop!'];
  }
}

// ---- scripted self-test: plant + water + sleep + harvest + sell ------------
// Runs the real action functions, not a copy of them, and reports the result
// on window.__selftestResult and in the document title.
export function runSelftest(game) {
  const steps = [];
  const check = (name, ok, detail) => {
    steps.push({ name, ok: !!ok, detail: detail || '' });
    return !!ok;
  };
  try {
    const { actions } = game;
    actions.restart();
    let s = game.state;
    check('fresh garden', s.day === 1 && s.coins === 50 && s.beds.length === 12, `day=${s.day} coins=${s.coins}`);
    // Plant a radish (1-day crop) in bed 0.
    actions.selectSeed('radish');
    actions.useToolOnBed(0);
    s = game.state;
    check('plant radish', s.beds[0].cropId === 'radish' && s.seeds.radish === 3, `crop=${s.beds[0].cropId} seeds=${s.seeds.radish}`);
    // Water it with the can.
    actions.useToolOnBed(0, 'can');
    s = game.state;
    check('water bed', s.beds[0].moisture >= 1, `moisture=${s.beds[0].moisture}`);
    // Sleep: the radish must grow to ripe overnight.
    actions.sleep();
    s = game.state;
    check('sleep advances day', s.day === 2 && s.overlay === 'summary', `day=${s.day} overlay=${s.overlay}`);
    check('radish ripe after 1 day', s.beds[0].cropId === 'radish' && s.beds[0].growth >= 1, `growth=${s.beds[0].growth}`);
    actions.closeOverlay();
    // Harvest with the basket, then sell.
    actions.selectTool('basket');
    actions.useToolOnBed(0);
    s = game.state;
    check('harvest radish', (s.harvest.radish || 0) === 1 && !s.beds[0].cropId, `harvest=${JSON.stringify(s.harvest)}`);
    const coinsBefore = s.coins;
    actions.sellCrop('radish');
    s = game.state;
    check('sell radish earns coins', s.coins > coinsBefore, `coins ${coinsBefore} -> ${s.coins}`);
    // Hoe opens a locked bed; spray clears aphids.
    actions.useToolOnBed(8, 'hoe');
    s = game.state;
    check('hoe opens bed', s.beds[8].locked === false, `locked=${s.beds[8].locked}`);
    actions.selectSeed('lettuce');
    actions.useToolOnBed(1);
    s = game.state;
    s.beds[1].aphids = 1;
    actions.selectTool('spray');
    actions.useToolOnBed(1);
    s = game.state;
    check('spray clears aphids', s.beds[1].aphids === 0, `aphids=${s.beds[1].aphids}`);
    // Buy a seed.
    const coinsBeforeBuy = s.coins;
    actions.buySeed('pumpkin');
    s = game.state;
    check('buy pumpkin seed', s.seeds.pumpkin === 1 && s.coins === coinsBeforeBuy - 10, `seeds=${s.seeds.pumpkin} coins=${s.coins}`);
  } catch (err) {
    steps.push({ name: 'exception', ok: false, detail: String(err && err.message ? err.message : err) });
  }
  const pass = steps.every((st) => st.ok);
  window.__selftestResult = { pass, steps };
  document.title = pass ? 'SELFTEST PASS' : `SELFTEST FAIL: ${steps.filter((st) => !st.ok).map((st) => st.name).join(', ')}`;
}
