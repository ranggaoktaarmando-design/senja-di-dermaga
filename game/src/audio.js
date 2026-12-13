// audio.js — tiny WebAudio synth: cast whoosh, bobber plip, reel clicks,
// a chime for the catch. No files, no network; starts on first input.

let ctx = null;
let muted = false;

export function unlockAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, gain = 0.1, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.9;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast: () => noise(0.42, 1400, 0.07),
  plip: () => { tone(620, 0.16, 'sine', 0.1, 240); noise(0.12, 900, 0.05); },
  nibble: () => tone(880, 0.07, 'sine', 0.05),
  bite: () => { tone(1180, 0.12, 'triangle', 0.14); tone(1560, 0.16, 'triangle', 0.12, null, 0.09); },
  reel: () => noise(0.05, 2600, 0.035),
  splash: () => noise(0.3, 700, 0.11),
  snap: () => { tone(1900, 0.1, 'square', 0.05, 300); noise(0.18, 1800, 0.06); },
  catch: (stars) => {
    const base = 523 + stars * 40;
    [0, 4, 7, 12].forEach((semi, i) =>
      tone(base * Math.pow(2, semi / 12), 0.34, 'triangle', 0.11, null, i * 0.09));
  },
  coin: () => { tone(1320, 0.09, 'square', 0.045); tone(1760, 0.16, 'square', 0.045, null, 0.07); },
  buy: () => { tone(784, 0.12, 'triangle', 0.1); tone(1046, 0.2, 'triangle', 0.1, null, 0.09); },
};
