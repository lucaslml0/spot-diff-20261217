// Tiny WebAudio synth: no audio files, everything is oscillators and a
// noise buffer. The context is created lazily on the first user gesture so
// browsers never block it, and every cue is a short envelope-shaped tone.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, start, dur, { type = 'sine', gain = 0.16, slideTo = null } = {}) {
  const ac = ensureCtx();
  if (!ac || muted) return;
  const t0 = ac.currentTime + start;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

// A bright two-note chime; pitch climbs with the player's combo streak.
export function sfxFound(combo = 0) {
  const base = 660 * Math.pow(2, Math.min(combo, 8) / 12);
  tone(base, 0, 0.18, { type: 'triangle', gain: 0.2 });
  tone(base * 1.5, 0.07, 0.26, { type: 'triangle', gain: 0.18 });
  tone(base * 2, 0.14, 0.3, { type: 'sine', gain: 0.1 });
}

// Low buzz for a wrong guess.
export function sfxWrong() {
  tone(150, 0, 0.22, { type: 'sawtooth', gain: 0.07, slideTo: 105 });
  tone(75, 0, 0.22, { type: 'square', gain: 0.045, slideTo: 58 });
}

// Soft harp-like arpeggio when a hint is spent.
export function sfxHint() {
  [523.25, 659.25, 783.99].forEach((f, i) =>
    tone(f, i * 0.09, 0.34, { type: 'sine', gain: 0.12 }));
}

// Little fanfare for finishing a picture, bigger one for the whole game.
export function sfxWin(big = false) {
  const notes = big
    ? [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.5]
    : [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((f, i) => {
    tone(f, i * 0.13, 0.42, { type: 'triangle', gain: 0.18 });
    tone(f / 2, i * 0.13, 0.42, { type: 'sine', gain: 0.07 });
  });
}

export function sfxClick() { tone(880, 0, 0.07, { type: 'triangle', gain: 0.08 }); }
export function sfxTick() { tone(1174.66, 0, 0.06, { type: 'sine', gain: 0.05 }); }
