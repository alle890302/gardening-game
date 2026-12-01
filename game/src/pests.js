// SEED & SEASON — pests.js
// Aphids arrive on a random planted bed each night. Spray them off with the
// Spray tool, or a ladybug ally may visit and eat them for you. A bed left
// infested for two nights loses its crop — see soil.js overnightBed.
export function maybeSpawnAphids(rng, beds) {
  const planted = beds.filter((b) => !b.locked && b.cropId && b.aphids === 0);
  if (planted.length === 0) return null;
  if (rng() >= 0.22) return null;
  const bed = planted[Math.floor(rng() * planted.length)];
  bed.aphids = 1;
  return bed;
}

export function sprayBed(bed) {
  if (bed.aphids === 0) return false;
  bed.aphids = 0;
  return true;
}

// A ladybug visits one infested bed (or, when none, a random planted bed) and
// clears the aphids there. Returns the bed it helped, or null.
export function ladybugVisit(rng, beds) {
  const infested = beds.filter((b) => b.aphids > 0);
  if (infested.length > 0 && rng() < 0.5) {
    const bed = infested[Math.floor(rng() * infested.length)];
    bed.aphids = 0;
    bed.ladybug = true;
    return bed;
  }
  if (rng() < 0.12) {
    const planted = beds.filter((b) => !b.locked && b.cropId);
    if (planted.length === 0) return null;
    const bed = planted[Math.floor(rng() * planted.length)];
    bed.ladybug = true;
    return bed;
  }
  return null;
}

export function clearLadybugs(beds) {
  for (const bed of beds) bed.ladybug = false;
}
