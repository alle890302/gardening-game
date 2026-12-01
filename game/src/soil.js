// SEED & SEASON — soil.js
// Soil is the memory of the garden: moisture, compost and mulch live on each
// bed and carry between days. A dry bed stops growth; compost jumps a crop one
// whole stage; mulch holds water for two days instead of one.
export function newBed(locked) {
  return {
    locked: !!locked,
    cropId: null, // null = empty bed
    growth: 0, // accumulated growth days (float)
    moisture: 0, // 0 dry, 1 watered, 2 soaked
    compost: false,
    mulch: false,
    aphids: 0, // 0 none, 1 infested, 2 dying (second day infested)
    ladybug: false, // a ladybug is visiting this bed today
    wateredToday: false,
  };
}

export function plantInBed(bed, cropId) {
  bed.cropId = cropId;
  bed.growth = 0;
  bed.aphids = 0;
  bed.ladybug = false;
}

export function waterBed(bed, amount) {
  bed.moisture = Math.min(2, bed.moisture + amount);
  bed.wateredToday = true;
}

// One night passes for one bed. Returns a short event string or null.
// growthRate already folds in season; drought doubles the water the day costs.
export function overnightBed(bed, growthRate, drought) {
  if (bed.locked || !bed.cropId) {
    // Empty beds still dry out; mulch halves the daily drying.
    const drain = bed.mulch ? 0.5 : 1;
    bed.moisture = Math.max(0, bed.moisture - drain);
    return null;
  }
  if (bed.aphids > 0) {
    // Aphids eat the crop: no growth, and a second infested night kills it.
    bed.aphids += 1;
    if (bed.aphids >= 3) {
      const lost = bed.cropId;
      bed.cropId = null;
      bed.growth = 0;
      bed.aphids = 0;
      return `aphids ate the ${lost}`;
    }
    return 'aphids nibble a crop';
  }
  if (bed.moisture <= 0) return 'a crop went thirsty';
  bed.growth += growthRate;
  // Drought doubles the water the day costs; mulch halves it.
  const drain = (drought ? 2 : 1) * (bed.mulch ? 0.5 : 1);
  bed.moisture = Math.max(0, bed.moisture - drain);
  bed.wateredToday = false;
  return null;
}

// Compost: +1 full growth stage, once per application.
export function applyCompost(bed, crop) {
  if (!bed.cropId || bed.compost) return false;
  bed.compost = true;
  bed.growth = Math.min(crop.days, bed.growth + crop.days / 4);
  return true;
}

export function applyMulch(bed) {
  if (bed.mulch) return false;
  bed.mulch = true;
  return true;
}

export function clearBed(bed) {
  bed.cropId = null;
  bed.growth = 0;
  bed.aphids = 0;
  bed.ladybug = false;
  bed.compost = false;
}
