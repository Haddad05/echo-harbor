// Procedural harbor audio: a low foghorn for the ping, glass bells for
// finds, a dull thud for misses, gull cries and water underneath. No files,
// no network — WebAudio oscillators and filtered noise only.

let ctx = null;
let muted = false;
let master = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startWater();
  } catch { ctx = null; }
}
export function setMuted(value) { muted = value; if (master) master.gain.value = muted ? 0 : 0.5; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master); osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export function foghorn() { // the signature ping: two low reeds beating
  tone(98, 1.15, 'sawtooth', 0.10, 92);
  tone(147, 1.15, 'triangle', 0.16, 139);
  tone(196, 0.9, 'sine', 0.08, 185, 0.04);
}
export function echoTick(step) { tone(880 + step * 110, 0.34, 'sine', 0.11); tone(1760 + step * 220, 0.2, 'sine', 0.04); }
export function foundBell(combo) {
  const base = 659 * Math.pow(1.059, Math.min(combo, 8));
  tone(base, 0.55, 'sine', 0.2); tone(base * 2, 0.4, 'sine', 0.08); tone(base * 1.5, 0.45, 'triangle', 0.1, null, 0.05);
}
export function missThud() { tone(120, 0.28, 'triangle', 0.22, 62); }
export function hintChime() { tone(1175, 0.4, 'sine', 0.12); tone(1568, 0.5, 'sine', 0.1, null, 0.09); }
export function sceneClear() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.6, 'triangle', 0.16, null, i * 0.11)); }
export function tourFanfare() { [392, 523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.8, 'triangle', 0.17, null, i * 0.13)); }
export function gullCry() { tone(1420, 0.32, 'sawtooth', 0.025, 980); tone(1560, 0.26, 'sawtooth', 0.02, 1100, 0.16); }
export function uiClick() { tone(740, 0.09, 'triangle', 0.08); }

function startWater() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const white = Math.random() * 2 - 1; last = (last + 0.02 * white) / 1.02; data[i] = last * 3.2; }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.022;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(); lfo.start();
}
