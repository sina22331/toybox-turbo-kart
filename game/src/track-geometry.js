// track-geometry.js — turns a track's normalised control points into a smooth
// closed centreline (Catmull-Rom), and answers the two questions the whole game
// asks every frame: "how far along the lap am I?" and "am I still on the road?".
import { WORLD_W, WORLD_H } from './data-catalog.js';

export const SAMPLES = 720;          // centreline points per lap
export const ROAD_HALF = 118;        // half the road width, world units

// Deterministic little RNG so staged screenshots and AI wander repeat exactly.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

// Sample the closed loop; each sample carries position, heading and curvature
// (curvature is what the AI brakes for and what makes corners worth learning).
export function sampleTrack(track) {
  const pts = track.pts.map(([x, y]) => [x * WORLD_W, y * WORLD_H]);
  const n = pts.length, out = [];
  for (let i = 0; i < SAMPLES; i++) {
    const f = (i / SAMPLES) * n, k = Math.floor(f), t = f - k;
    const p0 = pts[(k - 1 + n) % n], p1 = pts[k % n], p2 = pts[(k + 1) % n], p3 = pts[(k + 2) % n];
    out.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t), a: 0, curve: 0 });
  }
  for (let i = 0; i < SAMPLES; i++) {
    const prev = out[(i - 1 + SAMPLES) % SAMPLES], next = out[(i + 1) % SAMPLES];
    out[i].a = Math.atan2(next.y - prev.y, next.x - prev.x);
  }
  for (let i = 0; i < SAMPLES; i++) {
    let d = out[(i + 14) % SAMPLES].a - out[(i - 14 + SAMPLES) % SAMPLES].a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    out[i].curve = Math.abs(d);
  }
  return out;
}

// Nearest centreline sample near a kart's last known index (windowed search,
// so a kart can never teleport its lap progress across the infield).
export function locateOnTrack(samples, x, y, lastIdx) {
  let best = lastIdx, bestD = Infinity;
  for (let o = -46; o <= 70; o++) {
    const i = ((lastIdx + o) % SAMPLES + SAMPLES) % SAMPLES;
    const dx = samples[i].x - x, dy = samples[i].y - y, d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = samples[best];
  const lateral = (x - s.x) * -Math.sin(s.a) + (y - s.y) * Math.cos(s.a);
  return { idx: best, dist: Math.sqrt(bestD), lateral };
}

export function pointAt(samples, idx, lateral = 0) {
  const i = ((Math.round(idx) % SAMPLES) + SAMPLES) % SAMPLES, s = samples[i];
  return { x: s.x - Math.sin(s.a) * lateral, y: s.y + Math.cos(s.a) * lateral, a: s.a, curve: s.curve };
}

export function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export const clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
export const lerp = (a, b, t) => a + (b - a) * t;
