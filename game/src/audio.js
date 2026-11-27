// Gobble Dash — every sound is synthesized with WebAudio: no audio files,
// nothing to load, and the game stays silent until the player first
// interacts (the browser's autoplay rule). All calls are safe before the
// audio context exists; they simply do nothing.
let ctx = null;
let muted = false;
let musicTimer = null;
let musicStep = 0;

// A cheerful banjo-ish pluck loop in A major pentatonic, one note a step.
const MELODY = [440, 554, 659, 880, 659, 554, 440, 330, 392, 440, 494, 554, 659, 554, 440, 392];
const STEP_SECONDS = 0.21;

function ensureCtx() {
  if (ctx) return ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  return ctx;
}

/** Call from the first user gesture: unlocks audio and starts the music. */
export function unlockAudio() {
  const audio = ensureCtx();
  if (!audio) return;
  if (audio.state === 'suspended') void audio.resume();
  startMusic();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  const t0 = audio.currentTime + when;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(audio.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, gain, lowpass = 1200) {
  if (muted) return;
  const audio = ensureCtx();
  if (!audio) return;
  const t0 = audio.currentTime;
  const len = Math.floor(audio.sampleRate * dur);
  const buffer = audio.createBuffer(1, len, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = audio.createBufferSource();
  src.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = audio.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(audio.destination);
  src.start(t0);
}

function startMusic() {
  if (musicTimer !== null || muted) return;
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = MELODY[musicStep % MELODY.length];
    musicStep += 1;
    tone(note, 0.19, 'triangle', 0.05);
    if (musicStep % 4 === 1) tone(note / 2, 0.4, 'sine', 0.06);
  }, STEP_SECONDS * 1000);
}

/** The turkey's happy gobble: three quick descending clucks. */
export function gobble() {
  tone(620, 0.09, 'square', 0.08, 0, 420);
  tone(520, 0.09, 'square', 0.08, 0.09, 360);
  tone(430, 0.12, 'square', 0.08, 0.18, 300);
}

/** A soft landing thud. */
export function thud() {
  noiseBurst(0.08, 0.12, 400);
}

/** The metallic clang of a carving knife sticking in the dirt. */
export function clang() {
  tone(1180, 0.22, 'square', 0.05, 0, 1150);
  tone(1760, 0.16, 'sine', 0.04, 0.01);
  noiseBurst(0.05, 0.08, 4000);
}

/** A bright jingle for a grabbed corn cob. */
export function cornJingle(golden) {
  tone(golden ? 1320 : 880, 0.1, 'sine', 0.09);
  tone(golden ? 1760 : 1174, 0.14, 'sine', 0.09, 0.08);
}

/** A sad slide-whistle down when the turkey is caught. */
export function caughtSound() {
  tone(500, 0.7, 'sawtooth', 0.07, 0, 110);
  tone(250, 0.5, 'sawtooth', 0.05, 0.55, 90);
}

/** A little fanfare when the turkey escapes to the forest. */
export function escapeFanfare() {
  [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.1, i * 0.12));
  tone(1318, 0.5, 'triangle', 0.1, 0.5);
}

/** A whoosh for the dash. */
export function dashWhoosh() {
  noiseBurst(0.18, 0.1, 2400);
}

/** The warning whistle of a knife about to fall. */
export function knifeWhistle() {
  tone(2400, 0.3, 'sine', 0.04, 0, 900);
}
