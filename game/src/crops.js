// SEED & SEASON — crops.js
// The six crops: each has its own harvest schedule, seed cost, base sell price,
// best season (x2 sell value there) and a colour the renderer draws per stage.
// Growth stages: 0 seed, 1 sprout, 2 young, 3 flowering/bush, 4 ripe.
export const GROWTH_STAGES = ['Seed', 'Sprout', 'Young', 'Flowering', 'Ripe'];
export const STAGE_COUNT = 5;

export const CROPS = [
  { id: 'radish', name: 'Radish', days: 1, seedCost: 2, baseSell: 5, bestSeason: 'Winter', hardy: true, color: '#d94f3d', leaf: '#4c8c3f', note: '1 day · winter-hardy' },
  { id: 'lettuce', name: 'Lettuce', days: 2, seedCost: 3, baseSell: 8, bestSeason: 'Spring', color: '#7fb069', leaf: '#5d9151', note: '2 days · loves spring' },
  { id: 'carrot', name: 'Carrot', days: 3, seedCost: 4, baseSell: 12, bestSeason: 'Autumn', color: '#e07b39', leaf: '#4c8c3f', note: '3 days · autumn gold' },
  { id: 'tomato', name: 'Tomato', days: 4, seedCost: 6, baseSell: 20, bestSeason: 'Summer', needsSupport: true, color: '#c0392b', leaf: '#3f7d33', note: '4 days · x2 in summer' },
  { id: 'sunflower', name: 'Sunflower', days: 5, seedCost: 8, baseSell: 26, bestSeason: 'Summer', honey: 4, color: '#e9b949', leaf: '#4c8c3f', note: '5 days · +honey' },
  { id: 'pumpkin', name: 'Pumpkin', days: 7, seedCost: 10, baseSell: 45, bestSeason: 'Autumn', color: '#d97b29', leaf: '#3f7d33', note: '7 days · x2 in autumn' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Growth per watered day: 1 normally, 0.5 out of season (except hardy radish in
// winter), 1.5 in the crop's best season. The choice "plant now vs wait for the
// season bonus" lives here.
export function seasonGrowthRate(crop, season) {
  if (season === crop.bestSeason) return 1.5;
  if (crop.hardy && season === 'Winter') return 1;
  // Radish is the only winter-hardy crop; everything else crawls in winter.
  if (season === 'Winter') return 0.5;
  return 1;
}

// Sell value of one harvested crop: base x season bonus x today's market drift.
export function harvestValue(crop, season, marketMult) {
  const seasonMult = season === crop.bestSeason ? 2 : 1;
  return Math.max(1, Math.round(crop.baseSell * seasonMult * marketMult));
}

// Which growth stage a crop shows for its accumulated growth (0..days).
export function growthStage(crop, growth) {
  const frac = Math.min(1, growth / crop.days);
  return Math.min(STAGE_COUNT - 1, Math.floor(frac * STAGE_COUNT));
}

export function isRipe(crop, growth) {
  return growth >= crop.days;
}
