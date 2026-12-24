// audio.js — all sound is synthesized with WebAudio: no audio files, no
// network. A tiny chiptune loop plus one-shot effects for pickup, delivery,
// car and UI. Mute with N.

let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// Gentle pentatonic loop, one soft pluck every 240 ms.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 440, 523, 659, 784];

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  else startMusic();
  return muted;
}

function tone(freq, dur, type, vol, when) {
  if (!ctx || muted) return;
  // Headless / pre-gesture: the context is suspended until the player
  // interacts; skip silently instead of warning on every note.
  if (ctx.state === 'suspended') return;
  const t0 = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playPickup() {
  tone(880, 0.12, 'sine', 0.14);
  tone(1318, 0.18, 'sine', 0.1, 0.07);
}

export function playDeliver() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.14, i * 0.09));
}

export function playClick() { tone(660, 0.06, 'square', 0.05); }

export function playHorn() {
  tone(392, 0.18, 'sawtooth', 0.06);
  tone(494, 0.18, 'sawtooth', 0.05, 0.02);
}

export function playWin() {
  [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, i * 0.12));
}

export function startMusic() {
  if (!ctx || muted || musicTimer) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const f = MELODY[musicStep % MELODY.length];
    tone(f, 0.5, 'sine', 0.045);
    musicStep += 1;
  }, 260);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
