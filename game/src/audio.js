// audio.js — tiny WebAudio chimes, waves and beacon bells. No files, no network.
let ctx = null;
export function ensureAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export const sfx = {
  pickup() { tone(660, 0.14); tone(990, 0.2, 'sine', 0.07, 0.09); },
  deliver() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'triangle', 0.09, i * 0.1)); },
  beacon() { [392, 587, 784].forEach((f, i) => tone(f, 0.7, 'sine', 0.1, i * 0.16)); },
  shard() { tone(1320, 0.16, 'triangle', 0.06); },
  sail() { tone(330, 0.3, 'triangle', 0.05); tone(440, 0.3, 'triangle', 0.04, 0.12); },
  glide() { tone(880, 0.4, 'sine', 0.05); tone(1174, 0.4, 'sine', 0.04, 0.1); },
};
