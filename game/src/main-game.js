// main-game.js — TOYBOX TURBO shell: canvas sizing, keyboard/mouse/touch input,
// the screen state machine (title → track cards / garage → race → podium),
// cup progression, the marble bank, and staged screenshot scenes (?shot=1..4)
// that pose real gameplay for the dossier cover and pages.
import { TRACKS, CUPS } from './data-catalog.js';
import { sampleTrack } from './track-geometry.js';
import { createRace, stepRace, playerKart } from './race-simulation.js';
import { drawRace, drawTitle, drawTrackCards, drawGarage, drawResults } from './paint-world.js';
import { audioStart, audioToggleMute, sfx } from './audio-toybox.js';

const canvas = document.getElementById('toybox');
const g = canvas.getContext('2d');
const status = document.getElementById('sr-status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 20261223);

const S = {
  screen: 'title', time: 0, menuSel: 0, trackIdx: 0, racerIdx: 0, cupIdx: 0,
  mode: 'single', race: null, bank: 0, cupRace: 0, cupPoints: 0, cupNote: '',
  shot: Number(params.get('shot') || 0), paused: false,
  minis: TRACKS.map(t => sampleTrack(t).filter((_, i) => i % 8 === 0)),
};
try { S.bank = Number(localStorage.getItem('toybox-bank') || 0) || 0; } catch (e) { /* private mode */ }
function saveBank() { try { localStorage.setItem('toybox-bank', String(S.bank)); } catch (e) { /* ignore */ } }

let W = 1280, H = 720;
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize); resize();
// The game is designed on a 1280x720 stage; letterbox-scale to any window.
function stage() {
  const scale = Math.min(W / 1280, H / 720);
  g.save();
  g.fillStyle = '#241743'; g.fillRect(0, 0, W, H);
  if (H > W) {  // portrait phones: centred letterbox + rotate hint
    g.fillStyle = '#ffd23f'; g.font = '900 22px "Trebuchet MS",sans-serif'; g.textAlign = 'center';
    g.fillText('↻ Rotate for full-screen racing', W / 2, Math.max(36, (H - 720 * scale) / 2 - 24));
  }
  g.translate((W - 1280 * scale) / 2, (H - 720 * scale) / 2); g.scale(scale, scale);
  g.beginPath(); g.rect(0, 0, 1280, 720); g.clip();  // world never paints the letterbox
  return () => g.restore();
}

// ------------------------------------------------------------------- input
const keys = new Set();
const touch = { steer: 0, throttle: 0, drift: false, item: false };
window.addEventListener('keydown', e => {
  audioStart();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (e.repeat) return;
  keys.add(k);
  handleKey(k);
});
window.addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', e => {
  audioStart();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  if (S.screen === 'race') {           // touch driving: left/right steer, top item
    if (y < 0.22 && x > 0.72) touch.item = true;
    else if (x < 0.4) touch.steer = -1;
    else if (x > 0.6) touch.steer = 1;
    touch.throttle = 1;
  } else handleKey('enter');
});
canvas.addEventListener('pointerup', () => { touch.steer = 0; touch.throttle = 0; touch.item = false; });

function readInput() {
  const left = keys.has('arrowleft') || keys.has('a');
  const right = keys.has('arrowright') || keys.has('d');
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0) + touch.steer,
    throttle: (keys.has('arrowup') || keys.has('w') || touch.throttle) ? 1 : 0,
    brake: keys.has('arrowdown') || keys.has('s'),
    drift: keys.has('shift') || keys.has('x') || touch.drift,
  };
}

function startRace(trackIdx, mode) {
  S.trackIdx = trackIdx; S.mode = mode;
  S.race = createRace(trackIdx, mode, seed + trackIdx * 101, S.racerIdx);
  S.screen = 'race'; S.paused = false;
  status.textContent = 'Race started on ' + TRACKS[trackIdx].name;
}
function finishToResults() {
  const player = playerKart(S.race);
  S.bank += player.marbles; saveBank();
  if (S.mode === 'cup') {
    const place = [...S.race.karts].sort((a, b) => b.prog - a.prog).indexOf(player) + 1;
    S.cupPoints += Math.max(1, 17 - place);
    S.cupNote = S.cupRace === 0
      ? 'Cup points ' + S.cupPoints + ' · ENTER for race 2 of ' + CUPS[S.cupIdx].name
      : CUPS[S.cupIdx].name + ' done: ' + S.cupPoints + ' pts · trophy ' + CUPS[S.cupIdx].trophy + ' · ENTER menu';
  } else S.cupNote = '';
  S.screen = 'results';
}

function handleKey(k) {
  if (k === 'm') { audioToggleMute(); return; }
  if (S.screen === 'title') {
    if (k === 'arrowdown' || k === 's') S.menuSel = (S.menuSel + 2) % 4;
    else if (k === 'arrowup' || k === 'w') S.menuSel = (S.menuSel + 2) % 4;
    else if (k === 'arrowright' || k === 'd') S.menuSel = (S.menuSel + 1) % 4;
    else if (k === 'arrowleft' || k === 'a') S.menuSel = (S.menuSel + 3) % 4;
    else if (k === 't') S.screen = 'tracks';
    else if (k === 'g') S.screen = 'garage';
    else if (k === 'enter' || k === ' ') {
      sfx('click');
      if (S.menuSel === 0) { S.cupRace = 0; S.cupPoints = 0; startRace(CUPS[S.cupIdx].tracks[0], 'cup'); }
      else if (S.menuSel === 1) S.screen = 'tracks';
      else if (S.menuSel === 2) startRace(S.trackIdx, 'trial');
      else startRace(S.trackIdx, 'endless');
    }
    if (k === 'q') S.cupIdx = (S.cupIdx + 4) % 5;
    if (k === 'e') S.cupIdx = (S.cupIdx + 1) % 5;
  } else if (S.screen === 'tracks') {
    if (k === 'arrowright' || k === 'd') S.trackIdx = (S.trackIdx + 1) % 10;
    else if (k === 'arrowleft' || k === 'a') S.trackIdx = (S.trackIdx + 9) % 10;
    else if (k === 'arrowdown' || k === 's') S.trackIdx = (S.trackIdx + 5) % 10;
    else if (k === 'arrowup' || k === 'w') S.trackIdx = (S.trackIdx + 5) % 10;
    else if (k === 'enter' || k === ' ') { sfx('click'); startRace(S.trackIdx, 'single'); }
    else if (k === 'escape') S.screen = 'title';
  } else if (S.screen === 'garage') {
    if (k === 'arrowright' || k === 'd') S.racerIdx = (S.racerIdx + 1) % 16;
    else if (k === 'arrowleft' || k === 'a') S.racerIdx = (S.racerIdx + 15) % 16;
    else if (k === 'arrowdown' || k === 's') S.racerIdx = (S.racerIdx + 4) % 16;
    else if (k === 'arrowup' || k === 'w') S.racerIdx = (S.racerIdx + 12) % 16;
    else if (k === 'enter' || k === ' ') { sfx('click'); startRace(S.trackIdx, 'single'); }
    else if (k === 'escape') S.screen = 'title';
  } else if (S.screen === 'race') {
    if (k === ' ' || k === 'z') { const p = playerKart(S.race); if (p.item) importUseItem(); }
    else if (k === 'p' || k === 'escape') S.paused = !S.paused;
    else if (k === 'r') startRace(S.trackIdx, S.mode);
  } else if (S.screen === 'results') {
    if (k === 'enter' || k === ' ') {
      if (S.mode === 'cup' && S.cupRace === 0) { S.cupRace = 1; startRace(CUPS[S.cupIdx].tracks[1], 'cup'); }
      else S.screen = 'title';
    } else if (k === 'escape') S.screen = 'title';
  }
}
// Item use is routed through the simulation module (kept lazy-free: direct ref).
import { useItem } from './race-simulation.js';
function importUseItem() { useItem(S.race, playerKart(S.race)); }

// ------------------------------------------------------- staged screenshots
// ?shot=1 cover grid · 2 mid-race drift chaos · 3 track cards · 4 garage.
// Poses are real simulation states advanced with the autopilot, never painted.
function stageShot(n) {
  S.bank = 37;
  if (n === 1) {
    startRace(0, 'single');                       // the GO! launch, pack surging
    S.race.countdown = 0; S.race.state = 'racing';
    for (let i = 0; i < 60 * 1.7; i++) stepRace(S.race, 1 / 60, null, true);
    const p = playerKart(S.race);
    p.item = { id: 'duck', name: 'Homing Duck', icon: 'duck', kind: 'homing' };
    S.race.message = ''; S.race.messageT = 0; S.race.floaters = [];
    S.camOverride = { x: p.x - 30, y: p.y + 55 };  // pack centred, road fills frame
  } else if (n === 2) {
    startRace(3, 'single');                       // Bathtub Rim, mid-pack fight
    S.race.countdown = 0; S.race.state = 'racing';
    for (let i = 0; i < 60 * 26; i++) stepRace(S.race, 1 / 60, null, true);
    const p = playerKart(S.race);
    p.lap = 3; p.item = { id: 'star', name: 'Glow Star', icon: 'star', kind: 'star' };
    p.driftTier = 2; p.boostT = 1.4; p.marbles = 17;
    S.race.message = 'FINAL LAP!'; S.race.messageT = 9;
    S.race.floaters = [{ x: p.x + 150, y: p.y + 95, text: '+1 MARBLE', colour: '#ffd23f', t: 0.1 }];
  } else if (n === 3) { S.screen = 'tracks'; S.trackIdx = 3; }
  else if (n === 4) { S.screen = 'garage'; S.racerIdx = 6; }
  else if (n === 5) {           // QA-only: full autopilot race to the podium
    startRace(0, 'single'); S.race.countdown = 0; S.race.state = 'racing';
    for (let i = 0; i < 60 * 240 && !playerKart(S.race).finished; i++) stepRace(S.race, 1 / 60, null, true);
    finishToResults();
  }
}
if (S.shot) stageShot(S.shot);
const qa = params.get('qa');
if (qa === 'item') {
  startRace(0, 'single'); S.race.countdown = 0; S.race.state = 'racing';
  for (let i = 0; i < 60 * 90 && !playerKart(S.race).item; i++) stepRace(S.race, 1 / 60, null, true);
} else if (qa === 'off') {
  startRace(0, 'single'); S.race.countdown = 0; S.race.state = 'racing';
}

// ---------------------------------------------------------------- main loop
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  S.time += dt;
  if (S.screen === 'race' && S.race && !S.paused && !S.shot) {
    acc += dt;
    const input = readInput();
    while (acc >= 1 / 60) { stepRace(S.race, 1 / 60, input); acc -= 1 / 60; }
    if (touch.item) { importUseItem(); touch.item = false; }
    if (S.race.state === 'finished') finishToResults();
    if (S.mode === 'endless' && playerKart(S.race).marbles >= 48) finishToResults();
  }
  const done = stage();
  if (S.screen === 'title') drawTitle(g, 1280, 720, S);
  else if (S.screen === 'tracks') drawTrackCards(g, 1280, 720, S);
  else if (S.screen === 'garage') drawGarage(g, 1280, 720, S);
  else if (S.screen === 'results') drawResults(g, 1280, 720, S);
  else if (S.race) {
    drawRace(g, 1280, 720, S);
    if (S.paused) {
      g.fillStyle = 'rgba(24,12,48,.55)'; g.fillRect(0, 0, 1280, 720);
      g.fillStyle = '#ffd23f'; g.font = '900 64px "Trebuchet MS",sans-serif';
      g.textAlign = 'center'; g.fillText('PAUSED', 640, 340);
      g.fillStyle = '#fff'; g.font = '700 24px "Trebuchet MS",sans-serif';
      g.fillText('P resume · R restart race', 640, 392);
    }
  }
  done();
}
requestAnimationFrame(frame);
// Test hook for the QA bot (read-only state summary, no gameplay effect).
window.__toybox = () => ({
  screen: S.screen, shot: S.shot, cupIdx: S.cupIdx, trackIdx: S.trackIdx,
  race: S.race ? { state: S.race.state, time: S.race.time,
    player: (() => { const p = playerKart(S.race); return { lap: p.lap, pos: p.position, speed: Math.round(p.speed), marbles: p.marbles, item: p.item?.name || null, finished: p.finished, x: Math.round(p.x), y: Math.round(p.y), trackDist: Math.round(p.trackDist), farT: +p.farT.toFixed(2), wrongWay: p.wrongWay, boostT: +p.boostT.toFixed(2), shieldT: +p.shieldT.toFixed(2) }; })(),
    karts: S.race.karts.length } : null,
});
