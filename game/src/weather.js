// SEED & SEASON — weather.js
// One weather roll per day, from the seeded stream. Rain waters every bed for
// free; drought makes every bed drink twice as fast; morning dew gives a light
// drink; a sunny day is just a sunny day. The forecast strip shows it.
export const WEATHERS = {
  sunny: { label: 'Sunny', icon: '☀', color: '#e9b949', note: 'A clear day in the garden' },
  rain: { label: 'Rain', icon: '☂', color: '#5aa9e6', note: 'Rain waters every bed for free!' },
  drought: { label: 'Drought', icon: '~', color: '#d97b29', note: 'Dry wind — beds drink 2x water' },
  dew: { label: 'Morning Dew', icon: '◦', color: '#7fb069', note: 'Dew gives every bed a light drink' },
};

export function rollDailyWeather(rng, day) {
  // Slightly seasonal odds: rain likes spring, drought likes summer.
  const season = Math.floor((day - 1) / 7) % 4;
  const r = rng();
  if (season === 0) return r < 0.32 ? 'rain' : r < 0.44 ? 'dew' : r < 0.52 ? 'drought' : 'sunny';
  if (season === 1) return r < 0.16 ? 'rain' : r < 0.26 ? 'dew' : r < 0.44 ? 'drought' : 'sunny';
  if (season === 2) return r < 0.28 ? 'rain' : r < 0.38 ? 'dew' : r < 0.48 ? 'drought' : 'sunny';
  return r < 0.22 ? 'rain' : r < 0.30 ? 'dew' : r < 0.38 ? 'drought' : 'sunny';
}

// Apply the morning weather to every bed before the player acts.
export function applyMorningWeather(beds, weather) {
  for (const bed of beds) {
    if (bed.locked) continue;
    if (weather === 'rain') bed.moisture = 2;
    else if (weather === 'dew') bed.moisture = Math.max(bed.moisture, 1);
  }
}

export function weatherLabel(weather) {
  return WEATHERS[weather] || WEATHERS.sunny;
}
