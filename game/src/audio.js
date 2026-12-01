// SEED & SEASON — audio.js
// Tiny WebAudio bleeps, no audio files: plant pops, water splashes, harvest
// chimes, coin clinks and the sleep lullaby. Silent until the first user
// gesture (browsers demand it), and a no-op when sound is off.
let ctx = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = !!on;
}

function audioCtx() {
  if (!enabled) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, vol, when = 0) {
  const ac = audioCtx();
  if (!ac) return;
  try {
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export const sfx = {
  plant() { blip(320, 0.09, 'triangle', 0.14); blip(520, 0.08, 'sine', 0.1, 0.05); },
  water() { blip(900, 0.12, 'sine', 0.08); blip(620, 0.14, 'sine', 0.08, 0.06); blip(440, 0.16, 'sine', 0.06, 0.12); },
  harvest() { blip(660, 0.1, 'triangle', 0.14); blip(880, 0.12, 'triangle', 0.14, 0.07); blip(1320, 0.14, 'sine', 0.1, 0.14); },
  coin() { blip(1180, 0.08, 'square', 0.06); blip(1560, 0.12, 'square', 0.05, 0.06); },
  error() { blip(160, 0.15, 'sawtooth', 0.07); },
  spray() { blip(1400, 0.1, 'sawtooth', 0.05); blip(1100, 0.12, 'sawtooth', 0.05, 0.05); },
  sleep() { blip(392, 0.25, 'sine', 0.1); blip(330, 0.25, 'sine', 0.1, 0.18); blip(262, 0.4, 'sine', 0.1, 0.36); },
  rain() { blip(700, 0.2, 'sine', 0.05); blip(500, 0.2, 'sine', 0.05, 0.1); },
};
