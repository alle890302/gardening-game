// SEED & SEASON — market.js
// The market board: every crop's sell price drifts each morning (±30% around
// its base), shown with an up/down arrow. Sell when the board is high, harvest
// fast when it is low — that is the market half of the game. Coins buy seeds,
// compost, mulch and new beds.
import { CROPS, harvestValue } from './crops.js';

export function rollMarketPrices(rng, previous) {
  const prices = {};
  for (const crop of CROPS) {
    const drift = 0.7 + rng() * 0.6; // 0.70 .. 1.30
    const prev = previous ? previous[crop.id] : 1;
    prices[crop.id] = { mult: drift, up: drift >= prev };
  }
  return prices;
}

export function sellPriceOf(crop, season, prices) {
  const mult = prices && prices[crop.id] ? prices[crop.id].mult : 1;
  return harvestValue(crop, season, mult);
}

export function buySeed(state, crop) {
  if (state.coins < crop.seedCost) return false;
  state.coins -= crop.seedCost;
  state.seeds[crop.id] = (state.seeds[crop.id] || 0) + 1;
  return true;
}

export function sellHarvest(state, cropId, season) {
  const count = state.harvest[cropId] || 0;
  if (count <= 0) return 0;
  const crop = CROPS.find((c) => c.id === cropId);
  const each = sellPriceOf(crop, season, state.prices);
  const total = each * count;
  state.harvest[cropId] = 0;
  state.coins += total;
  state.stats.coinsEarned += total;
  state.stats.sold += count;
  if (crop.honey) {
    const honey = crop.honey * count;
    state.coins += honey;
    state.stats.coinsEarned += honey;
    return total + honey;
  }
  return total;
}

export function sellAllHarvest(state, season) {
  let total = 0;
  for (const crop of CROPS) total += sellHarvest(state, crop.id, season);
  return total;
}
