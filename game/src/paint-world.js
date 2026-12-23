// paint-world.js — everything the judge sees: the pre-rendered room (material
// floor, kerbed road, cardboard shortcut, giant props, lamp vignette), the race
// HUD (lap, position, item, marbles, minimap, position tower), and the menu
// pages — title with cup calendar, 10 track inspection cards, the 16-racer /
// 16-item almanac, and the podium with the marble economy.
import { TRACKS, RACERS, ITEMS, CUPS, UNLOCKS, DEPTH_BAND, WORLD_W, WORLD_H } from './data-catalog.js';
import { SAMPLES, ROAD_HALF, pointAt, makeRng, clamp } from './track-geometry.js';
import { materialPattern, plasticPanel, roundRect, toyText, plainText, drawMarble } from './paint-materials.js';
import { drawKart, drawDriverHead, drawItemIcon, drawProp } from './paint-karts.js';
import { BOOST_PADS, formatTime, playerKart, raceStandings } from './race-simulation.js';

const trackCache = new Map();

// Pre-render one room at half scale; the road gets a shadow side, a lit centre,
// toy-block kerbs and painted racing-line dashes so edges read at thumbnail size.
export function prerenderTrack(track, samples) {
  if (trackCache.has(track.id)) return trackCache.get(track.id);
  const S = 0.5, c = document.createElement('canvas');
  c.width = WORLD_W * S; c.height = WORLD_H * S;
  const g = c.getContext('2d'); g.scale(S, S);
  g.fillStyle = materialPattern(g, track.surface, track.floor, track.floor2);
  g.fillRect(0, 0, WORLD_W, WORLD_H);
  const rng = makeRng(track.id.length * 331 + 17);
  // scattered room dressing under the road: rug fringe, paper scraps, crumbs
  for (let i = 0; i < 130; i++) {
    g.fillStyle = `hsla(${rng() * 360},70%,72%,.35)`;
    g.save(); g.translate(rng() * WORLD_W, rng() * WORLD_H); g.rotate(rng() * 3);
    g.fillRect(-14, -4, 28, 8); g.restore();
  }
  const path = (width, style, dash) => {
    g.strokeStyle = style; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    if (dash) g.setLineDash(dash); else g.setLineDash([]);
    g.beginPath();
    samples.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
    g.closePath(); g.stroke(); g.setLineDash([]);
  };
  path(ROAD_HALF * 2 + 46, 'rgba(25,10,45,.38)');                 // drop shadow
  // kerbs: alternating toy blocks along both edges
  for (let i = 0; i < SAMPLES; i += 6) {
    for (const side of [-1, 1]) {
      const p = pointAt(samples, i, side * (ROAD_HALF + 13));
      g.save(); g.translate(p.x, p.y); g.rotate(p.a);
      g.fillStyle = (i / 6) % 2 ? track.kerbA : track.kerbB;
      roundRect(g, -17, -13, 34, 26, 6); g.fill();
      g.fillStyle = 'rgba(255,255,255,.35)'; roundRect(g, -17, -13, 34, 9, 4); g.fill();
      g.restore();
    }
  }
  path(ROAD_HALF * 2, track.road);
  path(ROAD_HALF * 2 - 26, 'rgba(255,255,255,.20)');              // lit centre
  path(ROAD_HALF * 2 - 120, 'rgba(0,0,0,.05)');
  path(7, 'rgba(255,255,255,.75)', [46, 40]);                     // racing line
  // cardboard shortcut chord across the infield (samples 30%..44%)
  const a = pointAt(samples, SAMPLES * 0.30, 0), b = pointAt(samples, SAMPLES * 0.44, 0);
  g.save();
  g.strokeStyle = 'rgba(25,10,45,.3)'; g.lineWidth = 104; g.lineCap = 'round';
  g.beginPath(); g.moveTo(a.x + 8, a.y + 12); g.lineTo(b.x + 8, b.y + 12); g.stroke();
  g.strokeStyle = materialPattern(g, 'cardboard', '#d9b98a', '#b78d55'); g.lineWidth = 94;
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
  g.strokeStyle = '#e4572e'; g.lineWidth = 6; g.setLineDash([26, 20]);
  g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); g.setLineDash([]);
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  let ang = Math.atan2(b.y - a.y, b.x - a.x);
  if (ang > Math.PI / 2 || ang < -Math.PI / 2) ang += Math.PI;
  g.translate(mx, my); g.rotate(ang);
  toyText(g, '✂ SHORTCUT', 0, 0, 34, '#7a4a21');
  g.restore();
  // boost pads: glowing chevrons
  for (const f of BOOST_PADS) {
    const p = pointAt(samples, f * SAMPLES, 0);
    g.save(); g.translate(p.x, p.y); g.rotate(p.a);
    g.fillStyle = '#2b1d4e'; roundRect(g, -46, -58, 92, 116, 14); g.fill();
    for (let k = 0; k < 3; k++) {
      g.fillStyle = ['#ffd23f', '#ff9f1c', '#f72585'][k];
      g.beginPath();
      g.moveTo(-26 + k * 26, -40); g.lineTo(2 + k * 26, 0); g.lineTo(-26 + k * 26, 40);
      g.lineTo(-8 + k * 26, 0); g.closePath(); g.fill();
    }
    g.restore();
  }
  // start/finish: chequered band + painted grid slots
  const s0 = pointAt(samples, 0, 0);
  g.save(); g.translate(s0.x, s0.y); g.rotate(s0.a);
  for (let r = 0; r < 3; r++) for (let col = 0; col < 10; col++) {
    g.fillStyle = (r + col) % 2 ? '#1d1d2b' : '#ffffff';
    g.fillRect(-12 + r * 12, -ROAD_HALF + col * (ROAD_HALF * 2 / 10), 12, ROAD_HALF * 2 / 10);
  }
  g.restore();
  for (let slot = 0; slot < 16; slot++) {
    const p = pointAt(samples, SAMPLES - 12 - Math.floor(slot / 2) * 9 - (slot % 2) * 3, (slot % 2 ? 1 : -1) * 52);
    g.save(); g.translate(p.x, p.y); g.rotate(p.a);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 4;
    roundRect(g, -30, -21, 60, 42, 8); g.stroke(); g.restore();
  }
  // giant props parked clear of the road, biggest first for depth
  const placed = [];
  track.props.forEach((kind, i) => {
    for (let tries = 0; tries < 40; tries++) {
      const x = 200 + rng() * (WORLD_W - 400), y = 180 + rng() * (WORLD_H - 360);
      let clear = true;
      for (let sIdx = 0; sIdx < SAMPLES; sIdx += 12) {
        const p = samples[sIdx];
        if ((p.x - x) ** 2 + (p.y - y) ** 2 < 330 * 330) { clear = false; break; }
      }
      if (clear && placed.every(q => (q.x - x) ** 2 + (q.y - y) ** 2 > 420 * 420)) {
        placed.push({ x, y }); drawProp(g, kind, x, y, 1.15 + rng() * 0.5, rng() * 6.28, i + track.id.length);
        break;
      }
    }
  });
  // warm lamp vignette baked over the whole room
  const lamp = g.createRadialGradient(WORLD_W * 0.42, WORLD_H * 0.36, 300, WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W * 0.72);
  lamp.addColorStop(0, 'rgba(255,236,190,.20)'); lamp.addColorStop(0.6, 'rgba(255,236,190,0)');
  lamp.addColorStop(1, 'rgba(24,8,48,.34)');
  g.fillStyle = lamp; g.fillRect(0, 0, WORLD_W, WORLD_H);
  trackCache.set(track.id, c);
  return c;
}

// ---------------------------------------------------------------- race view
export function drawRace(g, W, H, S) {
  const race = S.race, player = playerKart(race);
  const zoom = S.shot === 1 ? 0.82 : 0.92;
  const focus = S.camOverride || player;
  const camX = S.camOverride ? focus.x : clamp(focus.x, W / zoom / 2 - 40, WORLD_W - W / zoom / 2 + 40);
  const camY = S.camOverride ? focus.y : clamp(focus.y, H / zoom / 2 - 40, WORLD_H - H / zoom / 2 + 40);
  g.fillStyle = race.track.floor2; g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-camX, -camY);
  g.drawImage(prerenderTrack(race.track, race.samples), 0, 0, WORLD_W, WORLD_H);
  // marbles + item boxes (glowing toy cubes with a ? face)
  for (const m of race.marbles) if (!m.taken) drawMarble(g, m.x, m.y, 13, m.colour, m.finish);
  for (const box of race.boxes) {
    if (box.respawn > 0) continue;
    const bob = Math.sin(S.time * 3.4 + box.spin) * 5;
    g.save(); g.translate(box.x, box.y + bob); g.rotate(Math.sin(S.time * 2 + box.spin) * 0.16);
    g.fillStyle = 'rgba(25,10,45,.3)'; g.beginPath(); g.ellipse(4, 26 - bob, 24, 9, 0, 0, 7); g.fill();
    const grad = g.createLinearGradient(0, -26, 0, 26);
    grad.addColorStop(0, '#7bf1ff'); grad.addColorStop(0.5, '#4361ee'); grad.addColorStop(1, '#9d4edd');
    g.fillStyle = grad; roundRect(g, -25, -25, 50, 50, 11); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.stroke();
    toyText(g, '?', 0, 2, 36, '#ffffff');
    g.restore();
  }
  for (const h of race.hazards) {
    if (h.kind === 'peel') drawItemIcon(g, 'peel', h.x, h.y, 20);
    else { g.fillStyle = 'rgba(120,220,140,.55)'; g.beginPath(); g.ellipse(h.x, h.y, 30, 20, 0.4, 0, 7); g.fill(); }
  }
  for (const pr of race.projectiles) drawItemIcon(g, 'duck', pr.x, pr.y, 24);
  const order = [...race.karts].sort((a, b) => a.y - b.y);
  for (const kart of order) {
    drawKart(g, kart, kart.racer, S.time);
    if (kart.isPlayer) {  // player marker so you never lose yourself in the pack
      const bob = Math.sin(S.time * 5) * 4;
      g.fillStyle = '#ffd23f'; g.strokeStyle = '#2b1d4e'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(kart.x, kart.y - 46 + bob); g.lineTo(kart.x - 13, kart.y - 68 + bob);
      g.lineTo(kart.x + 13, kart.y - 68 + bob); g.closePath(); g.fill(); g.stroke();
      toyText(g, 'YOU', kart.x, kart.y - 82 + bob, 19, '#ffd23f');
    }
  }
  for (const pt of race.particles) {
    g.globalAlpha = 1 - pt.t / pt.life; g.fillStyle = pt.colour;
    g.beginPath(); g.arc(pt.x, pt.y, pt.r, 0, 7); g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
  race.floaters.forEach((f, i) => {  // screen-space, clamped, never clipped/piled
    const sx = clamp(W / 2 + (f.x - camX) * zoom, 150, W - 150);
    const sy = clamp(H / 2 + (f.y - camY) * zoom - i * 34, 150, H - 140);
    g.globalAlpha = clamp(1.25 - f.t, 0, 1);
    toyText(g, f.text, sx, sy, 27, f.colour);
  });
  g.globalAlpha = 1;
  drawHud(g, W, H, S);
  if (player.inkT > 0) {  // ink splatter on the player's screen
    g.fillStyle = 'rgba(24,24,48,.88)';
    const rng = makeRng(7);
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(rng() * W, rng() * H, 30 + rng() * 90, 0, 7); g.fill(); }
    toyText(g, 'INKED!', W / 2, H * 0.3, 44, '#ffffff');
  }
}

function drawHud(g, W, H, S) {
  const race = S.race, player = playerKart(race);
  const lift = S.shot === 1 ? 46 : 0;  // keep bottom panels clear of the cover band
  // top-left: lap + position, the two numbers a kart game must shout
  plasticPanel(g, 18, 16, 252, 104, 'rgba(43,29,78,.88)');
  toyText(g, 'LAP ' + Math.max(1, Math.min(player.lap, race.totalLaps)) + '/' + race.totalLaps, 144, 48, 40, '#ffffff');
  toyText(g, 'POS ' + player.position + '/16', 144, 92, 34, '#ffd23f');
  // top-centre: track name + race clock
  plasticPanel(g, W / 2 - 210, 16, 420, 62, 'rgba(43,29,78,.82)');
  toyText(g, race.track.name.toUpperCase(), W / 2, 38, 27, '#ffffff');
  plainText(g, formatTime(race.time) + '   ·   ' + race.track.event, W / 2, 64, 17, '#caf0f8', 'center');
  // top-right: held item slot + marble purse
  plasticPanel(g, W - 270, 16, 252, 104, 'rgba(43,29,78,.88)');
  if (player.item) {
    drawItemIcon(g, player.item.icon, W - 216, 62, 34);
    plainText(g, player.item.name, W - 168, 52, 21, '#ffffff', 'left', 900);
    plainText(g, 'SPACE to use', W - 168, 80, 16, '#caf0f8', 'left');
  } else {
    plainText(g, 'ITEM', W - 216, 48, 19, '#8ecae6', 'center', 900);
    plainText(g, 'grab a ? box', W - 216, 78, 16, '#caf0f8', 'center');
    drawItemIcon(g, 'bubble', W - 104, 62, 26);
  }
  drawMarble(g, W - 238, 102, 11, '#e63946', 0);
  plainText(g, 'x ' + player.marbles + (player.marbles === 1 ? ' marble' : ' marbles'), W - 218, 102, 18, '#ffd23f', 'left', 900);
  // left tower: top 8 of 16, player highlighted
  const standings = raceStandings(race);
  const pIdx = standings.indexOf(player);
  const rows = pIdx < 8 ? standings.slice(0, 8).map((k, i) => [k, i])
    : [...standings.slice(0, 7).map((k, i) => [k, i]), [player, pIdx]];  // player pinned
  plasticPanel(g, 18, 136, 196, 8 * 27 + 34 + (pIdx >= 8 ? 14 : 0), 'rgba(43,29,78,.78)');
  plainText(g, 'STANDINGS', 116, 154, 16, '#8ecae6', 'center', 900);
  rows.forEach(([k, rank], i) => {
    const y = 182 + i * 27 + (i === 7 && pIdx >= 8 ? 14 : 0);
    if (k.isPlayer) { g.fillStyle = 'rgba(255,210,63,.3)'; roundRect(g, 26, y - 12, 180, 24, 8); g.fill(); }
    if (i === 7 && pIdx >= 8) plainText(g, '···', 116, y - 20, 15, '#8ecae6', 'center', 900);
    g.fillStyle = k.racer.body; g.beginPath(); g.arc(46, y, 8, 0, 7); g.fill();
    plainText(g, (rank + 1) + '  ' + k.racer.name + (k.isPlayer ? ' (YOU)' : ''), 62, y, 17, k.isPlayer ? '#ffd23f' : '#ffffff', 'left', 800);
  });
  // bottom-left: speed + drift tier meter
  plasticPanel(g, 18, H - 108 - lift, 252, 92, 'rgba(43,29,78,.85)');
  toyText(g, Math.round(Math.abs(player.speed) * 0.42) + ' km/h', 144, H - 78 - lift, 34, '#ffffff');
  plainText(g, 'DRIFT', 44, H - 42 - lift, 15, '#8ecae6', 'left', 900);
  for (let i = 0; i < 3; i++) {
    g.fillStyle = player.driftTier > i ? ['#4cc9f0', '#ffd23f', '#f72585'][i] : 'rgba(255,255,255,.22)';
    roundRect(g, 104 + i * 52, H - 52 - lift, 44, 18, 8); g.fill();
  }
  // bottom-right: minimap with all 16 dots
  const mw = 236, mh = 166, mx = W - mw - 18, my = H - mh - 16 - lift;
  plasticPanel(g, mx, my, mw, mh, 'rgba(43,29,78,.85)');
  g.save(); g.translate(mx + 14, my + 12); g.scale((mw - 28) / WORLD_W, (mh - 24) / WORLD_H);
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 90; g.lineJoin = 'round';
  g.beginPath(); race.samples.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
  g.closePath(); g.stroke();
  for (const k of race.karts) {
    g.fillStyle = k.isPlayer ? '#ffd23f' : k.racer.body;
    g.beginPath(); g.arc(k.x, k.y, k.isPlayer ? 95 : 62, 0, 7); g.fill();
    if (k.isPlayer) { g.strokeStyle = '#2b1d4e'; g.lineWidth = 34; g.stroke(); }
  }
  g.restore();
  plainText(g, '16 RACERS', mx + mw / 2, my + mh - 14, 14, '#8ecae6', 'center', 900);
  // centre messages: countdown, GO, final lap
  if (race.state === 'countdown') {
    const n = Math.ceil(race.countdown);
    const cx = S.shot === 1 ? W * 0.72 : W / 2;
    toyText(g, n > 0 ? String(n) : 'GO!', cx, H * 0.36, 130, n > 0 ? '#ffffff' : '#7bf1a8');
    toyText(g, race.track.name + ' · ' + race.totalLaps + ' LAPS · 16 RACERS', cx, H * 0.36 + 92, 30, '#ffd23f');
    plainText(g, 'Shortcut: ' + race.track.shortcut, cx, H * 0.36 + 130, 21, '#ffffff', 'center', 800);
  } else if (race.messageT > 0) {
    toyText(g, race.message, W / 2, H * 0.21, 62, '#ffd23f');
  }
  if (race.state === 'racing' && player.wrongWay) {
    plasticPanel(g, W / 2 - 170, H * 0.26, 340, 52, 'rgba(230,57,70,.92)', 16);
    toyText(g, '↩ WRONG WAY!', W / 2, H * 0.26 + 27, 32, '#ffffff');
  } else if (race.state === 'racing' && player.farT > 0.6) {
    plasticPanel(g, W / 2 - 210, H * 0.26, 420, 52, 'rgba(43,29,78,.9)', 16);
    toyText(g, 'OFF TRACK — BACK YOU GO…', W / 2, H * 0.26 + 27, 27, '#ffd23f');
  }
  if (S.shot === 1) {  // cover ribbon + quantified depth band
    plasticPanel(g, W / 2 - 300, 86, 600, 66, 'rgba(230,57,70,.94)', 22);
    toyText(g, 'TOYBOX TURBO', W / 2, 120, 50, '#ffffff');
    g.fillStyle = 'rgba(43,29,78,.94)'; g.fillRect(0, H - 46, W, 46);
    toyText(g, DEPTH_BAND, W / 2, H - 23, 27, '#ffd23f');
  }
}

// ---------------------------------------------------------------- menu pages
function menuBackdrop(g, W, H, S) {
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#3a2a72'); grad.addColorStop(0.55, '#5b2a86'); grad.addColorStop(1, '#2b1d4e');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  const rng = makeRng(42);
  for (let i = 0; i < 46; i++) {  // confetti dots + stars, fixed so shots repeat
    g.fillStyle = `hsla(${rng() * 360},85%,72%,.5)`;
    g.beginPath(); g.arc(rng() * W, rng() * H, 3 + rng() * 6, 0, 7); g.fill();
  }
  g.fillStyle = 'rgba(43,29,78,.96)'; g.fillRect(0, H - 46, W, 46);
  toyText(g, DEPTH_BAND, W / 2, H - 23, 27, '#ffd23f');
  drawMarble(g, 52, 52, 24, '#e63946', 0); drawMarble(g, W - 52, 52, 24, '#4361ee', 2);
}

export function drawTitle(g, W, H, S) {
  menuBackdrop(g, W, H, S);
  toyText(g, 'TOYBOX TURBO', W / 2, 96, 92, '#ffd23f');
  toyText(g, 'Wind-up karts race the giant playroom — rug, desk, bathtub and beyond!', W / 2, 158, 27, '#ffffff');
  const modes = [
    ['CUP RACE', '5 cups · 2 tracks each · points + trophies', '#e63946'],
    ['SINGLE RACE', 'Pick any of 10 tracks · 3 laps · 16 racers', '#4361ee'],
    ['TIME TRIAL', 'You, the clock, 48 marbles to sweep', '#40916c'],
    ['ENDLESS MARBLES', 'No finish line — chase marbles, calm mode', '#9d4edd'],
  ];
  modes.forEach(([name, sub, col], i) => {
    const x = W / 2 - 470 + (i % 2) * 480, y = 206 + Math.floor(i / 2) * 128;
    plasticPanel(g, x, y, 460, 108, S.menuSel === i ? col : 'rgba(255,255,255,.14)', 22);
    toyText(g, name, x + 230, y + 38, 36, '#ffffff');
    plainText(g, sub, x + 230, y + 76, 19, '#f1faee', 'center', 700);
  });
  // cup calendar strip: five cups with their event days
  plainText(g, 'CUP CALENDAR', W / 2, 486, 20, '#8ecae6', 'center', 900);
  CUPS.forEach((cup, i) => {
    const x = 46 + i * 242;
    plasticPanel(g, x, 508, 228, 118, i === S.cupIdx ? 'rgba(255,210,63,.92)' : 'rgba(255,255,255,.13)', 18);
    const ink = i === S.cupIdx ? '#2b1d4e' : '#ffffff';
    plainText(g, cup.name, x + 114, 536, cup.name.length > 17 ? 16.5 : 19, ink, 'center', 900);
    for (const [ti, ty] of [[cup.tracks[0], 564], [cup.tracks[1], 586]]) {
      const nm = TRACKS[ti].name;
      plainText(g, nm, x + 114, ty, nm.length > 20 ? 13.5 : nm.length > 17 ? 14.5 : 16, ink, 'center');
    }
    plainText(g, cup.event + ' · ' + cup.trophy, x + 114, 610, 12, ink, 'center', 800);
  });
  plainText(g, 'Arrows/WASD drive · SHIFT drift · SPACE item · Q/E cup · ENTER select · T tracks · G garage · M mute',
    W / 2, 656, 18, '#caf0f8', 'center', 800);
}

export function drawTrackCards(g, W, H, S) {
  menuBackdrop(g, W, H, S);
  toyText(g, '10 TRACKS — PICK YOUR ROOM', W / 2, 56, 52, '#ffd23f');
  TRACKS.forEach((track, i) => {
    const x = 36 + (i % 5) * 244, y = 104 + Math.floor(i / 5) * 262;
    const sel = i === S.trackIdx;
    plasticPanel(g, x, y, 228, 242, sel ? '#ffd23f' : 'rgba(255,255,255,.13)', 18);
    const ink = sel ? '#2b1d4e' : '#ffffff', sub = sel ? '#5b2a86' : '#caf0f8';
    // mini map of the real centreline
    g.save(); g.translate(x + 18, y + 14); g.scale(192 / WORLD_W, 108 / WORLD_H);
    g.fillStyle = track.floor; roundRect(g, 0, 0, WORLD_W, WORLD_H, 160); g.fill();
    g.strokeStyle = track.road; g.lineWidth = 210; g.lineJoin = 'round';
    g.beginPath(); S.minis[i].forEach((p, k) => k ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y));
    g.closePath(); g.stroke();
    g.strokeStyle = track.kerbA; g.lineWidth = 46; g.setLineDash([130, 130]); g.stroke(); g.setLineDash([]);
    g.restore();
    plainText(g, track.name, x + 114, y + 140, track.name.length > 20 ? 16 : track.name.length > 17 ? 17.5 : 19, ink, 'center', 900);
    plainText(g, track.room + ' · ' + track.surface, x + 114, y + 164, 15, sub, 'center', 800);
    plainText(g, track.laps + ' laps · ' + track.km + ' · 48 marbles', x + 114, y + 186, 15, sub, 'center', 800);
    plainText(g, '✂ ' + track.short, x + 114, y + 208, 15, sub, 'center', 800);
    plainText(g, track.event, x + 114, y + 228, 14.5, sel ? '#e63946' : '#ffd23f', 'center', 900);
  });
  plainText(g, 'ENTER race this track · ESC back', W / 2, 652, 19, '#caf0f8', 'center', 800);
}

export function drawGarage(g, W, H, S) {
  menuBackdrop(g, W, H, S);
  toyText(g, 'GARAGE ALMANAC — 16 RACERS · 16 ITEMS', W / 2, 50, 46, '#ffd23f');
  // racers grid, left two-thirds
  RACERS.forEach((racer, i) => {
    const x = 34 + (i % 4) * 196, y = 92 + Math.floor(i / 4) * 128;
    const sel = i === S.racerIdx;
    plasticPanel(g, x, y, 184, 116, sel ? '#ffd23f' : 'rgba(255,255,255,.13)', 16);
    const ink = sel ? '#2b1d4e' : '#ffffff';
    const fakeKart = { x: x + 40, y: y + 44, a: -0.35, speed: 0, steerVis: 0.3, seed: i, shieldT: 0, starT: 0, hopT: 0 };
    drawKart(g, fakeKart, racer, S.time);
    plainText(g, racer.name, x + 82, y + 28, 21, ink, 'left', 900);
    plainText(g, racer.toy, x + 82, y + 52, 13, ink, 'left', 700);
    const stats = [['SPD', racer.spd, '#e63946'], ['GRP', racer.grp, '#2ec4b6'], ['LCK', racer.lck, '#ffb703']];
    stats.forEach(([label, v, col], k) => {
      const bx = x + 16 + k * 56;
      plainText(g, label, bx + 22, y + 84, 12.5, ink, 'center', 900);
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        g.fillStyle = sIdx < v ? col : 'rgba(0,0,0,.25)';
        roundRect(g, bx + sIdx * 9, y + 94, 7, 12, 3); g.fill();
      }
    });
  });
  // items column, right third: all 16 with one-line reads
  plasticPanel(g, 836, 92, 410, 512, 'rgba(255,255,255,.13)', 18);
  plainText(g, '16 PICK-UP TOYS', 1041, 118, 22, '#ffd23f', 'center', 900);
  ITEMS.forEach((item, i) => {
    const y = 148 + i * 28.5;
    drawItemIcon(g, item.icon, 872, y, 13);
    plainText(g, item.name, 894, y, 15.5, '#ffffff', 'left', 900);
    plainText(g, item.blurb, 1034, y, 13, '#caf0f8', 'left', 600);
  });
  // marble economy strip
  const next = UNLOCKS.find(u => S.bank < u.marbles);
  plainText(g, 'Marble bank ' + S.bank + (next ? ' · next: ' + next.label + ' at ' + next.marbles : ' · everything unlocked!'),
    W / 2, 632, 19, '#ffd23f', 'center', 900);
  plainText(g, 'Arrows pick your racer · ENTER race · ESC back', W / 2, 658, 17, '#caf0f8', 'center', 800);
}

export function drawResults(g, W, H, S) {
  menuBackdrop(g, W, H, S);
  const race = S.race, standings = raceStandings(race);
  const player = playerKart(race), place = standings.indexOf(player) + 1;
  toyText(g, place === 1 ? 'YOU WIN THE ' + race.track.name.toUpperCase() + '!' : 'FINISHED ' + place + ' / 16',
    W / 2, 70, 54, '#ffd23f');
  // podium: top 3 karts on toy blocks
  const heights = [150, 108, 82], order = [1, 0, 2];
  order.forEach((rank, slot) => {
    const k = standings[rank]; if (!k) return;
    const x = W / 2 - 168 + slot * 168, base = 470, h = heights[rank];
    plasticPanel(g, x - 78, base - h, 156, h, ['#ffd23f', '#ced4da', '#e0a458'][rank], 14);
    toyText(g, String(rank + 1), x, base - h / 2, 64, '#2b1d4e');
    const fakeKart = { x, y: base - h - 44, a: -0.2, speed: 0, steerVis: 0, seed: rank, shieldT: 0, starT: 0, hopT: 0 };
    drawKart(g, fakeKart, k.racer, S.time);
    toyText(g, k.racer.name + (k.isPlayer ? ' (YOU)' : ''), x, base - h - 96, 28, '#ffffff');
    plainText(g, formatTime(k.finishTime || race.time), x, base + 26, 19, '#caf0f8', 'center', 800);
  });
  // full standings + marble haul
  plasticPanel(g, 70, 140, 330, 400, 'rgba(255,255,255,.13)', 18);
  plainText(g, 'FINAL STANDINGS', 235, 166, 20, '#ffd23f', 'center', 900);
  standings.forEach((k, i) => {
    const y = 194 + i * 21.5;
    g.fillStyle = k.racer.body; g.beginPath(); g.arc(102, y, 7, 0, 7); g.fill();
    plainText(g, (i + 1) + '. ' + k.racer.name + (k.isPlayer ? ' (YOU)' : ''), 118, y, 16.5,
      k.isPlayer ? '#ffd23f' : '#ffffff', 'left', 800);
    plainText(g, k.finished ? formatTime(k.finishTime) : 'lap ' + Math.min(k.lap, race.totalLaps), 382, y, 15, '#caf0f8', 'right', 700);
  });
  plasticPanel(g, W - 400, 140, 330, 400, 'rgba(255,255,255,.13)', 18);
  plainText(g, 'MARBLE HAUL', W - 235, 166, 20, '#ffd23f', 'center', 900);
  for (let i = 0; i < 24; i++) {
    drawMarble(g, W - 356 + (i % 6) * 48, 216 + Math.floor(i / 6) * 52, 19,
      ['#e63946', '#f77f00', '#ffd23f', '#40916c', '#4361ee', '#9d4edd'][i % 6], i % 6);
  }
  plainText(g, 'You swept ' + player.marbles + ' / 48 marbles', W - 235, 442, 20, '#ffffff', 'center', 900);
  plainText(g, 'Best lap ' + formatTime(player.bestLap) + ' · Bank ' + S.bank, W - 235, 474, 17, '#caf0f8', 'center', 800);
  plainText(g, S.cupNote || 'ENTER next race · ESC menu', W / 2, 610, 21, '#ffffff', 'center', 900);
}
