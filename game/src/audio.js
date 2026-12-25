// Tiny synthesized sound: chimes, sword whooshes and a soft wandering melody.
// No audio files — everything is WebAudio oscillators, started after a user gesture.

let ctx = null;
let muted = false;
let melodyTimer = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

export const sfx = {
  pickup() { tone(880, 0.16, 'sine', 0.09); setTimeout(() => tone(1318, 0.22, 'sine', 0.08), 70); },
  quest() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.34, 'triangle', 0.1), i * 110)); },
  sword() { tone(720, 0.13, 'sawtooth', 0.028, -520); },
  hit() { tone(180, 0.16, 'square', 0.05, -90); },
  hurt() { tone(240, 0.22, 'triangle', 0.1, -120); },
  neigh() { tone(620, 0.28, 'sawtooth', 0.035, 260); setTimeout(() => tone(880, 0.2, 'sawtooth', 0.025, -300), 130); },
  beacon() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.09), i * 130)); },
};

const SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
export function updateMelody(dt, playing) {
  if (!ctx || muted || !playing) return;
  melodyTimer -= dt;
  if (melodyTimer <= 0) {
    melodyTimer = 1.7 + Math.random() * 1.6;
    const note = SCALE[Math.floor(Math.random() * SCALE.length)];
    tone(note, 1.5, 'triangle', 0.028);
    if (Math.random() < 0.4) tone(note / 2, 2.2, 'sine', 0.03);
  }
}
