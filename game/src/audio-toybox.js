// audio-toybox.js — a music-box waltz and toy sound effects, all synthesised
// with WebAudio. No audio files, no network. Starts on the first user gesture
// (browser rule); M mutes. The tune is an original music-box loop in C major.

let ctx = null, master = null, muted = false, musicTimer = null, step = 0;

// Music-box melody (MIDI notes, 0 = rest) over a soft oom-pah-pah bass.
const MELODY = [72,0,76,79, 81,0,79,76, 74,0,76,74, 72,0,0,0,
                72,0,76,79, 84,0,81,79, 76,0,74,71, 72,0,0,0,
                77,0,81,79, 76,0,74,76, 79,0,76,74, 72,0,0,0,
                74,0,71,74, 76,0,79,76, 74,0,71,0, 72,0,0,0];
const BASS = [48,55,52,55, 53,57,55,59, 48,55,52,55, 43,50,48,0];

export function audioStart() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    musicTimer = setInterval(playStep, 215);
  } catch (e) { ctx = null; }
}
export function audioToggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
function tone(midi, dur, vol, type = 'sine', slideTo = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime, osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(440 * Math.pow(2, (midi - 69) / 12), t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(440 * Math.pow(2, (slideTo - 69) / 12), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(master); osc.start(t); osc.stop(t + dur + 0.02);
}
function playStep() {
  if (!ctx || muted) return;
  const m = MELODY[step % MELODY.length];
  if (m) { tone(m, 0.55, 0.10); tone(m + 12, 0.3, 0.025); }   // music-box sparkle octave
  if (step % 4 === 0) { const b = BASS[(step / 4) % BASS.length]; if (b) tone(b, 0.8, 0.07, 'triangle'); }
  step++;
}

// Named toy effects: pickup chime, drift squeak, boost whoosh, spin whistle…
export function sfx(name) {
  if (!ctx || muted) return;
  if (name === 'pickup') { tone(88, 0.18, 0.12); setTimeout(() => tone(93, 0.25, 0.12), 70); }
  else if (name === 'marble') tone(96 + Math.floor(Math.random() * 5), 0.22, 0.09);
  else if (name === 'boost') tone(64, 0.5, 0.14, 'sawtooth', 88);
  else if (name === 'drift') tone(79, 0.16, 0.05, 'square', 84);
  else if (name === 'spin') tone(88, 0.6, 0.12, 'triangle', 59);
  else if (name === 'hit') { tone(45, 0.25, 0.18, 'square'); tone(38, 0.35, 0.14, 'triangle'); }
  else if (name === 'count') tone(69, 0.2, 0.14, 'square');
  else if (name === 'go') { tone(81, 0.5, 0.16, 'square'); tone(88, 0.6, 0.12); }
  else if (name === 'lap') { tone(76, 0.2, 0.12); setTimeout(() => tone(83, 0.35, 0.12), 110); }
  else if (name === 'finish') [72, 76, 79, 84, 88].forEach((n, i) => setTimeout(() => tone(n, 0.6, 0.13), i * 130));
  else if (name === 'click') tone(84, 0.08, 0.07, 'triangle');
  else if (name === 'duck') { tone(79, 0.12, 0.14, 'square', 74); setTimeout(() => tone(79, 0.12, 0.14, 'square', 74), 140); }
}
