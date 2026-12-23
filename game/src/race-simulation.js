// race-simulation.js — the race itself: 16 karts on a grid, arcade drift with
// three boost tiers, item boxes, 48 marbles, boost pads, a cardboard shortcut,
// comeback items weighted by position, AI that brakes for curvature and hunts
// the racing line, laps, positions and a finish you can cross first.
import { TRACKS, RACERS, ITEMS, MARBLE_COLOURS, WORLD_W, WORLD_H } from './data-catalog.js';
import { SAMPLES, ROAD_HALF, sampleTrack, locateOnTrack, pointAt, angleDiff, clamp, makeRng } from './track-geometry.js';
import { sfx } from './audio-toybox.js';

export const ITEM_BOX_ROWS = [0.16, 0.38, 0.60, 0.83];   // lap fractions with item boxes
export const BOOST_PADS = [0.27, 0.52, 0.74, 0.94];

export function createRace(trackIdx, mode, seed, playerRacer = 0) {
  const track = TRACKS[trackIdx];
  const samples = sampleTrack(track);
  const rng = makeRng(seed);
  let nextSlot = 0;
  const karts = RACERS.map((racer, i) => {
    // Starting grid: two columns behind the finish line, player starts 8th.
    if (nextSlot === 7) nextSlot++;
    const gridSlot = i === playerRacer ? 7 : nextSlot++;
    const back = 12 + Math.floor(gridSlot / 2) * 9 + (gridSlot % 2) * 3;
    const lat = (gridSlot % 2 ? 1 : -1) * 52;
    const p = pointAt(samples, SAMPLES - back, lat);
    return {
      i, racer, isPlayer: i === playerRacer, seed: rng() * 10,
      x: p.x, y: p.y, a: p.a, vx: 0, vy: 0, speed: 0, steerVis: 0,
      idx: SAMPLES - back, lateral: lat, lap: 0, prog: -back, position: gridSlot + 1,
      item: null, boostT: 0, shieldT: 0, spinT: 0, slowT: 0, starT: 0, magnetT: 0,
      hopT: 0, inkT: 0, drift: 0, driftTier: 0, offRoad: false, farT: 0, wrongWay: false, trackDist: 0, finished: false,
      finishTime: 0, marbles: 0, skill: 0.83 + rng() * 0.15, lane: (rng() - 0.5) * 110,
      itemTimer: 2 + rng() * 5, bestLap: 0, lapStart: 0,
    };
  });
  // 48 marbles strung along the racing line in little arcs.
  const marbles = [];
  for (let m = 0; m < 48; m++) {
    const at = (m / 48 + 0.012) * SAMPLES;
    const p = pointAt(samples, at, Math.sin(m * 1.7) * 62);
    marbles.push({ x: p.x, y: p.y, colour: MARBLE_COLOURS[m % 8], finish: m % 6, taken: false, idx: Math.round(at) });
  }
  const boxes = [];
  for (const f of ITEM_BOX_ROWS) for (const lat of [-64, 0, 64]) {
    const p = pointAt(samples, f * SAMPLES, lat);
    boxes.push({ x: p.x, y: p.y, respawn: 0, spin: rng() * 6 });
  }
  return {
    track, trackIdx, mode, samples, karts, marbles, boxes,
    hazards: [], projectiles: [], floaters: [], particles: [],
    time: 0, countdown: 3.2, state: 'countdown', rng,
    totalLaps: mode === 'endless' ? 99 : track.laps,
    message: '', messageT: 0, winner: null,
  };
}

export function playerKart(race) { return race.karts.find(k => k.isPlayer); }

function addFloater(race, x, y, text, colour = '#ffd23f') {
  race.floaters.push({ x, y, text, colour, t: 0 });
}
function burst(race, x, y, colour, n = 10, spd = 160) {
  for (let i = 0; i < n; i++) {
    const a = race.rng() * Math.PI * 2, v = spd * (0.3 + race.rng() * 0.9);
    race.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.5 + race.rng() * 0.5, colour, r: 2.5 + race.rng() * 4 });
  }
}

// Comeback weighting: leaders get peels, tail-enders get crowns and rockets.
export function rollItem(race, kart) {
  const pos = kart.position, r = race.rng();
  const pool = pos <= 3
    ? ['peel', 'glue', 'bubble', 'windup', 'ink', 'magnet']
    : pos <= 8
      ? ['windup', 'duck', 'bubble', 'peel', 'magnet', 'spring', 'ghost', 'rainbow']
      : ['triple', 'star', 'rocket', 'crown', 'alarm', 'swap', 'duck', 'spring'];
  const id = pool[Math.floor(r * pool.length)];
  return ITEMS.find(it => it.id === id);
}

export function useItem(race, kart) {
  if (!kart.item || kart.spinT > 0) return;
  const item = kart.item; kart.item = null;
  const ahead = [...race.karts].filter(k => !k.finished).sort((a, b) => b.prog - a.prog);
  const myRank = ahead.indexOf(kart);
  if (kart.isPlayer) sfx(item.kind === 'homing' ? 'duck' : 'boost');
  switch (item.kind) {
    case 'boost': kart.boostT = Math.max(kart.boostT, 2.5); break;
    case 'boost3': kart.boostT = Math.max(kart.boostT, 5.5); break;
    case 'shield': kart.shieldT = 9; break;
    case 'star': kart.starT = 4; kart.boostT = Math.max(kart.boostT, 4); break;
    case 'magnet': kart.magnetT = 6; break;
    case 'spring': kart.hopT = 0.55; kart.boostT = Math.max(kart.boostT, 1.6); break;
    case 'rainbow': kart.boostT = Math.max(kart.boostT, 3.4); kart.rainbowT = 3.4; break;
    case 'crown': kart.boostT = Math.max(kart.boostT, 6); kart.starT = Math.max(kart.starT, 2.5); break;
    case 'rocket': kart.rocketT = 3.2; kart.boostT = Math.max(kart.boostT, 3.2); break;
    case 'drop': case 'gluedrop': {
      const bx = kart.x - Math.cos(kart.a) * 42, by = kart.y - Math.sin(kart.a) * 42;
      race.hazards.push({ x: bx, y: by, kind: item.kind === 'drop' ? 'peel' : 'glue', owner: kart.i, t: 0 });
      break;
    }
    case 'homing': {
      const target = ahead[myRank - 1] || ahead[0];
      if (target && target !== kart) race.projectiles.push({ x: kart.x, y: kart.y, a: kart.a, target, owner: kart.i, t: 0 });
      break;
    }
    case 'ink': ahead.slice(Math.max(0, myRank - 3), myRank).forEach(k => { k.inkT = 3.5; k.slowT = Math.max(k.slowT, 1.2); }); break;
    case 'alarm': ahead.slice(0, 4).forEach(k => { if (k !== kart) k.slowT = Math.max(k.slowT, 2.2); }); break;
    case 'ghost': {
      const donor = ahead.find(k => k !== kart && k.item);
      if (donor) { kart.item = donor.item; donor.item = null; addFloater(race, kart.x, kart.y - 40, 'STOLEN!', '#caf0f8'); }
      else kart.boostT = Math.max(kart.boostT, 1.8);
      break;
    }
    case 'swap': {
      const other = ahead[Math.max(0, myRank - 4)];
      if (other && other !== kart) {
        [kart.x, other.x] = [other.x, kart.x]; [kart.y, other.y] = [other.y, kart.y];
        [kart.idx, other.idx] = [other.idx, kart.idx]; [kart.lap, other.lap] = [other.lap, kart.lap];
        burst(race, kart.x, kart.y, '#f72585', 16, 200);
      }
      break;
    }
  }
  if (kart.isPlayer) addFloater(race, kart.x, kart.y - 46, item.name.toUpperCase() + '!', '#ffffff');
}

function hitKart(race, kart, kind) {
  if (kart.starT > 0 || kart.hopT > 0) return;
  if (kart.shieldT > 0) {
    kart.shieldT = 0; burst(race, kart.x, kart.y, '#8ce6ff', 14, 190);
    if (kart.isPlayer) { sfx('pickup'); addFloater(race, kart.x, kart.y - 44, 'BUBBLE POPPED!', '#8ce6ff'); }
    return;
  }
  kart.spinT = kind === 'glue' ? 0.7 : 1.15;   // spins exactly once
  kart.vx *= 0.25; kart.vy *= 0.25;
  burst(race, kart.x, kart.y, '#ffd23f', 12, 170);
  if (kart.isPlayer) { sfx('spin'); addFloater(race, kart.x, kart.y - 44, 'SPUN OUT!', '#ff8fab'); }
}

// input: {steer -1..1, throttle 0..1, brake, drift, useItem}
export function stepRace(race, dt, input, autopilot = false) {
  race.time += dt;
  if (race.state === 'countdown') {
    const before = Math.ceil(race.countdown);
    race.countdown -= dt;
    if (Math.ceil(race.countdown) !== before && race.countdown > 0) sfx('count');
    if (race.countdown <= 0) { race.state = 'racing'; race.message = 'GO!'; race.messageT = 1.1; sfx('go'); }
    updateFx(race, dt); return;
  }
  const sorted = [...race.karts].sort((a, b) => b.prog - a.prog);
  sorted.forEach((k, i) => k.position = i + 1);
  const leaderProg = sorted[0].prog;

  for (const kart of race.karts) {
    const ctl = (kart.isPlayer && !autopilot) ? input : aiControl(race, kart, leaderProg);
    stepKart(race, kart, dt, ctl);
  }
  // soft kart-kart bumps
  for (let i = 0; i < race.karts.length; i++) for (let j = i + 1; j < race.karts.length; j++) {
    const a = race.karts[i], b = race.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 > 1 && d2 < 44 * 44) {
      const d = Math.sqrt(d2), push = (44 - d) / d * 0.5;
      a.x -= dx * push * 0.6; a.y -= dy * push * 0.6;
      b.x += dx * push * 0.6; b.y += dy * push * 0.6;
      if (a.starT > 0) hitKart(race, b, 'star');
      if (b.starT > 0) hitKart(race, a, 'star');
    }
  }
  for (const k of race.karts) {  // bumps can't shove anyone through a wall
    k.x = clamp(k.x, 64, WORLD_W - 64); k.y = clamp(k.y, 64, WORLD_H - 64);
  }
  // pickups
  for (const kart of race.karts) {
    if (kart.finished) continue;
    for (const box of race.boxes) {
      if (box.respawn > 0 || kart.item) continue;
      if ((box.x - kart.x) ** 2 + (box.y - kart.y) ** 2 < 40 * 40) {
        kart.item = rollItem(race, kart); box.respawn = 4;
        burst(race, box.x, box.y, '#4cc9f0', 10, 150);
        if (kart.isPlayer) { sfx('pickup'); addFloater(race, kart.x, kart.y - 48, kart.item.name.toUpperCase(), '#4cc9f0'); }
      }
    }
    for (const m of race.marbles) {
      if (m.taken) continue;
      const reach = kart.magnetT > 0 ? 150 : 34;
      const d2 = (m.x - kart.x) ** 2 + (m.y - kart.y) ** 2;
      if (kart.magnetT > 0 && d2 < reach * reach && d2 > 30 * 30) {
        m.x += (kart.x - m.x) * dt * 6; m.y += (kart.y - m.y) * dt * 6;
      } else if (d2 < 42 * 42) {
        m.taken = true; kart.marbles++;
        if (kart.isPlayer) { sfx('marble'); addFloater(race, kart.x, kart.y - 42, '+1 MARBLE', '#ffd23f'); }
      }
    }
    for (const f of BOOST_PADS) {
      const p = pointAt(race.samples, f * SAMPLES, 0);
      if ((p.x - kart.x) ** 2 + (p.y - kart.y) ** 2 < 56 * 56 && kart.boostT < 0.4) {
        kart.boostT = 1.5; if (kart.isPlayer) sfx('boost');
      }
    }
  }
  for (const box of race.boxes) box.respawn = Math.max(0, box.respawn - dt);
  // hazards + homing ducks
  race.hazards = race.hazards.filter(h => {
    h.t += dt;
    for (const kart of race.karts) {
      if (kart.i === h.owner && h.t < 1) continue;
      if ((h.x - kart.x) ** 2 + (h.y - kart.y) ** 2 < 30 * 30) { hitKart(race, kart, h.kind); return false; }
    }
    return h.t < 25;
  });
  race.projectiles = race.projectiles.filter(pr => {
    pr.t += dt;
    const want = Math.atan2(pr.target.y - pr.y, pr.target.x - pr.x);
    pr.a += clamp(angleDiff(want, pr.a), -3.4 * dt, 3.4 * dt);
    pr.x += Math.cos(pr.a) * 560 * dt; pr.y += Math.sin(pr.a) * 560 * dt;
    if ((pr.target.x - pr.x) ** 2 + (pr.target.y - pr.y) ** 2 < 38 * 38) { hitKart(race, pr.target, 'duck'); return false; }
    return pr.t < 6;
  });
  if (race.messageT > 0) race.messageT -= dt;
  updateFx(race, dt);
  const p = playerKart(race);
  if (p.finished && race.state === 'racing') { race.state = 'finished'; sfx('finish'); }
}

function updateFx(race, dt) {
  for (const f of race.floaters) { f.t += dt; f.y -= 44 * dt; }
  race.floaters = race.floaters.filter(f => f.t < 1.25);
  for (const pt of race.particles) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy *= 0.92; }
  race.particles = race.particles.filter(pt => pt.t < pt.life);
}

function aiControl(race, kart, leaderProg) {
  if (kart.finished) return { steer: 0, throttle: 0.4, brake: false, drift: false };
  // Rocket auto-pilot and normal AI share the racing-line hunt; the lane
  // wanders slowly so the pack strings out instead of forming a train.
  kart.lane += Math.sin(race.time * 0.35 + kart.seed * 7) * 0.55;
  kart.lane = clamp(kart.lane, -78, 78);
  const look = 34 + Math.abs(kart.speed) * 0.085;
  const target = pointAt(race.samples, kart.idx + look, kart.lane * 0.75);
  const want = Math.atan2(target.y - kart.y, target.x - kart.x);
  const diff = angleDiff(want, kart.a);
  const curveAhead = pointAt(race.samples, kart.idx + 46, 0).curve;
  // Rubber-banding is gentle and capped: the pack stays honest, comebacks
  // come from items, not from teleporting rivals.
  const gap = clamp((leaderProg - kart.prog) / SAMPLES, -0.4, 1.2);
  const pace = kart.skill * (1 + gap * 0.045) * (kart.rocketT > 0 ? 1.3 : 1);
  const cornerSpeed = clamp(1.12 - curveAhead * 1.15, 0.52, 1);
  kart.itemTimer -= 1 / 60;
  if (kart.item && kart.itemTimer <= 0 && race.state === 'racing') {
    useItem(race, kart); kart.itemTimer = 3.5 + race.rng() * 5;
  }
  return {
    steer: clamp(diff * 2.1, -1, 1),
    throttle: pace * cornerSpeed,
    brake: Math.abs(diff) > 1.15 && kart.speed > 260,
    drift: Math.abs(diff) > 0.62 && kart.speed > 300,
  };
}

function stepKart(race, kart, dt, ctl) {
  for (const key of ['boostT', 'shieldT', 'spinT', 'slowT', 'starT', 'magnetT', 'hopT', 'inkT', 'rocketT', 'rainbowT']) {
    if (kart[key] > 0) kart[key] = Math.max(0, kart[key] - dt);
  }
  const loc = locateOnTrack(race.samples, kart.x, kart.y, kart.idx);
  const prevIdx = kart.idx;
  kart.idx = loc.idx; kart.lateral = loc.lateral; kart.trackDist = loc.dist;
  kart.offRoad = loc.dist > ROAD_HALF + 6 && kart.hopT <= 0;
  // Wrong-way flag: heading against the centreline at speed (HUD arrow).
  kart.wrongWay = race.state === 'racing' && kart.speed > 70 &&
    Math.abs(angleDiff(kart.a, race.samples[kart.idx].a)) > 2.25;
  // Far off-road for ~2.5s: a toy hand puts you back on the centreline,
  // facing the right way at rolling speed — nobody gets lost off-screen.
  if (loc.dist > ROAD_HALF + 240 && race.state === 'racing' && !kart.finished) {
    kart.farT += dt;
    if (kart.farT > 2.5) {
      const home = pointAt(race.samples, kart.idx, 0);
      kart.x = home.x; kart.y = home.y; kart.a = home.a;
      kart.vx = Math.cos(home.a) * 190; kart.vy = Math.sin(home.a) * 190;
      kart.farT = 0; kart.spinT = 0;
      burst(race, kart.x, kart.y, '#ffd23f', 16, 210);
      if (kart.isPlayer) { sfx('pickup'); addFloater(race, kart.x, kart.y - 52, 'BACK ON TRACK!', '#7bf1a8'); }
    }
  } else kart.farT = Math.max(0, kart.farT - dt * 2);
  // Lap crossing: index wraps from the end of the loop back to the start.
  if (prevIdx > SAMPLES - 90 && kart.idx < 90 && race.state === 'racing') {
    const lapTime = race.time - kart.lapStart; kart.lapStart = race.time;
    if (kart.lap >= 1 && lapTime > 5) kart.bestLap = kart.bestLap ? Math.min(kart.bestLap, lapTime) : lapTime;
    kart.lap++;
    if (kart.isPlayer) {
      if (kart.lap === race.totalLaps) { race.message = 'FINAL LAP!'; race.messageT = 1.6; sfx('lap'); }
      else if (kart.lap < race.totalLaps) { race.message = 'LAP ' + kart.lap + ' / ' + race.totalLaps; race.messageT = 1.3; sfx('lap'); }
    }
    if (kart.lap > race.totalLaps && !kart.finished) {
      kart.finished = true; kart.finishTime = race.time;
      if (!race.winner) race.winner = kart;
    }
  }
  kart.prog = (kart.lap - 1) * SAMPLES + kart.idx;

  const racer = kart.racer;
  let topSpeed = 430 + racer.spd * 16;
  if (kart.boostT > 0) topSpeed *= 1.42;
  if (kart.offRoad) topSpeed *= 0.52;
  if (kart.slowT > 0) topSpeed *= 0.55;
  if (kart.spinT > 0) topSpeed = 60;

  const gripBase = 5.2 + racer.grp * 0.85;
  const drifting = ctl.drift && Math.abs(ctl.steer) > 0.25 && kart.speed > 240 && kart.spinT <= 0;
  if (drifting) {
    kart.drift += dt;
    const tier = kart.drift > 1.5 ? 3 : kart.drift > 0.9 ? 2 : kart.drift > 0.45 ? 1 : 0;
    if (tier > kart.driftTier) { kart.driftTier = tier; if (kart.isPlayer) sfx('drift'); }
    if (race.rng() > 0.4) burst(race, kart.x - Math.cos(kart.a) * 24, kart.y - Math.sin(kart.a) * 24,
      ['#ffffff', '#4cc9f0', '#ffd23f', '#f72585'][kart.driftTier], 1, 60);
  } else {
    if (kart.driftTier > 0) {           // release: tiered mini-turbo
      kart.boostT = Math.max(kart.boostT, [0, 0.7, 1.25, 1.9][kart.driftTier]);
      if (kart.isPlayer) { sfx('boost'); addFloater(race, kart.x, kart.y - 44, 'DRIFT BOOST x' + kart.driftTier, '#4cc9f0'); }
    }
    kart.drift = 0; kart.driftTier = 0;
  }

  if (kart.spinT > 0) kart.a += dt * 11;
  else {
    const turnRate = (drifting ? 2.65 : 2.05) * clamp(Math.abs(kart.speed) / 300, 0.25, 1.12);
    kart.a += ctl.steer * turnRate * dt * (kart.speed < -5 ? -1 : 1);
  }
  kart.steerVis += ((ctl.steer || 0) - kart.steerVis) * Math.min(1, dt * 10);

  const fx = Math.cos(kart.a), fy = Math.sin(kart.a);
  const forward = kart.vx * fx + kart.vy * fy;
  let accel = 0;
  if (kart.spinT <= 0) {
    if (ctl.throttle > 0) accel = 340 * ctl.throttle * clamp(1 - forward / (topSpeed * 1.25), 0, 1.2);
    if (ctl.brake) accel = forward > 30 ? -520 : -190;
    if (kart.boostT > 0) accel += 430;
  }
  kart.vx += fx * accel * dt; kart.vy += fy * accel * dt;
  // Grip: bleed sideways velocity; drifting keeps the slide alive.
  const grip = drifting ? 1.7 : gripBase;
  const sideX = -fy, sideY = fx;
  const side = kart.vx * sideX + kart.vy * sideY;
  const bleed = side * Math.min(1, grip * dt);
  kart.vx -= sideX * bleed; kart.vy -= sideY * bleed;
  const drag = kart.offRoad ? 0.86 : 0.55;
  kart.vx *= Math.exp(-drag * dt * 0.35); kart.vy *= Math.exp(-drag * dt * 0.35);
  const spd = Math.hypot(kart.vx, kart.vy);
  const cap = topSpeed * 1.18;
  if (spd > cap) { kart.vx *= cap / spd; kart.vy *= cap / spd; }
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  // Playroom walls: karts slide/bounce inside the world, never leave it.
  const M = 64;
  if (kart.x < M) { kart.x = M; kart.vx = Math.abs(kart.vx) * 0.45; }
  if (kart.x > WORLD_W - M) { kart.x = WORLD_W - M; kart.vx = -Math.abs(kart.vx) * 0.45; }
  if (kart.y < M) { kart.y = M; kart.vy = Math.abs(kart.vy) * 0.45; }
  if (kart.y > WORLD_H - M) { kart.y = WORLD_H - M; kart.vy = -Math.abs(kart.vy) * 0.45; }
  kart.speed = kart.vx * fx + kart.vy * fy;
  if (kart.rainbowT > 0 && race.rng() > 0.55) {
    race.hazards.push({ x: kart.x - fx * 30, y: kart.y - fy * 30, kind: 'glue', owner: kart.i, t: 0.9 });
  }
  if (kart.boostT > 0 && race.rng() > 0.35) {
    burst(race, kart.x - fx * 30, kart.y - fy * 30, kart.starT > 0 ? '#ffd60a' : '#ff9f1c', 1, 90);
  }
}

export function raceStandings(race) {
  return [...race.karts].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1; if (b.finished) return 1;
    return b.prog - a.prog;
  });
}
export function formatTime(t) {
  if (!t && t !== 0) return '--:--.-';
  const m = Math.floor(t / 60), s = t - m * 60;
  return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
}
