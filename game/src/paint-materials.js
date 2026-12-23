// paint-materials.js — baked light and honest materials, all procedural canvas:
// wood grain with plank seams, felt rug pile, kitchen tile grout, porcelain
// sheen, cardboard fluting, foam puzzle mats and garden stone. This is the fix
// for flat colour: every surface gets grain, a soft shadow side and a rim light.
// Also the shared drawing helpers (panels, badges, outlined text) every screen uses.
import { makeRng } from './track-geometry.js';

const patternCache = new Map();

function tileCanvas(w, h, painter) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  painter(c.getContext('2d'), w, h); return c;
}

// One repeatable material tile per surface kind, tinted by the track palette.
export function materialPattern(ctx, surface, base, shade) {
  const key = surface + base + shade;
  if (!patternCache.has(key)) {
    const rng = makeRng(surface.length * 977 + base.length * 131);
    const tile = tileCanvas(256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      if (surface === 'wood') {
        for (let p = 0; p < 4; p++) {                       // planks + grain streaks
          g.fillStyle = p % 2 ? shade : base; g.fillRect(0, p * 64, w, 64);
          g.fillStyle = 'rgba(60,32,8,.55)'; g.fillRect(0, p * 64, w, 3);
          g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(0, p * 64 + 3, w, 2);
          for (let i = 0; i < 26; i++) {
            g.strokeStyle = `rgba(90,50,16,${0.10 + rng() * 0.16})`; g.lineWidth = 1 + rng() * 2;
            const y = p * 64 + 6 + rng() * 54; g.beginPath(); g.moveTo(0, y);
            g.bezierCurveTo(70, y + rng() * 6 - 3, 180, y + rng() * 6 - 3, w, y); g.stroke();
          }
          const kx = rng() * w, ky = p * 64 + 14 + rng() * 36;   // a knot per plank
          g.strokeStyle = 'rgba(70,38,10,.5)';
          for (let r = 3; r < 12; r += 3) { g.beginPath(); g.ellipse(kx, ky, r * 1.6, r, 0, 0, 7); g.stroke(); }
        }
      } else if (surface === 'felt') {
        for (let i = 0; i < 5200; i++) {                    // rug pile speckle
          g.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.13)';
          g.fillRect(rng() * w, rng() * h, 2, 3);
        }
        g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 5;  // woven diamond
        g.beginPath(); g.moveTo(128, 18); g.lineTo(238, 128); g.lineTo(128, 238); g.lineTo(18, 128); g.closePath(); g.stroke();
      } else if (surface === 'tile' || surface === 'porcelain') {
        for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
          const x = tx * 128, y = ty * 128;
          const grad = g.createLinearGradient(x, y, x + 128, y + 128);
          grad.addColorStop(0, 'rgba(255,255,255,.75)'); grad.addColorStop(0.45, 'rgba(255,255,255,0)');
          grad.addColorStop(1, 'rgba(40,70,110,.20)');
          g.fillStyle = grad; g.fillRect(x, y, 128, 128);
          g.strokeStyle = shade; g.lineWidth = 6; g.strokeRect(x + 3, y + 3, 122, 122);
          g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 12, y + 10, 52, 10);  // gloss streak
        }
      } else if (surface === 'cardboard') {
        for (let i = 0; i < 3000; i++) { g.fillStyle = rng() > 0.5 ? 'rgba(255,240,210,.12)' : 'rgba(90,60,25,.12)'; g.fillRect(rng() * w, rng() * h, 3, 2); }
        g.fillStyle = 'rgba(120,82,40,.35)';
        for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 2, h);       // fluting
        g.strokeStyle = 'rgba(90,60,25,.5)'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
      } else if (surface === 'foam') {
        const cols = [base, shade, '#ffd60a', '#f72585'];
        for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
          g.fillStyle = cols[(tx + ty * 2) % 4]; g.fillRect(tx * 128, ty * 128, 128, 128);
          g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 4; g.setLineDash([10, 7]);
          g.strokeRect(tx * 128 + 8, ty * 128 + 8, 112, 112); g.setLineDash([]);
          g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath();
          g.arc(tx * 128 + 64, ty * 128 + 64, 26, 0, 7); g.fill();
        }
      } else { // stone / garden
        for (let i = 0; i < 46; i++) {
          const x = rng() * w, y = rng() * h, r = 12 + rng() * 30;
          g.fillStyle = rng() > 0.5 ? shade : 'rgba(255,255,255,.14)';
          g.beginPath(); g.ellipse(x, y, r, r * 0.72, rng() * 3, 0, 7); g.fill();
          g.fillStyle = 'rgba(255,255,255,.20)';
          g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.3, 0, 0, 7); g.fill();
        }
        for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(20,70,25,.25)'; g.fillRect(rng() * w, rng() * h, 2, 5); }
      }
    });
    patternCache.set(key, ctx.createPattern(tile, 'repeat'));
  }
  return patternCache.get(key);
}

// ---- shared chrome: chunky toy-plastic panels with a lit top edge ----------
export function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
export function plasticPanel(g, x, y, w, h, fill, r = 18) {
  g.save();
  g.shadowColor = 'rgba(20,8,40,.45)'; g.shadowBlur = 14; g.shadowOffsetY = 6;
  roundRect(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
  g.restore();
  const grad = g.createLinearGradient(0, y, 0, y + h);
  grad.addColorStop(0, 'rgba(255,255,255,.38)'); grad.addColorStop(0.35, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,.16)');
  roundRect(g, x, y, w, h, r); g.fillStyle = grad; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 2; g.stroke();
}
export function toyText(g, text, x, y, size, fill = '#ffffff', align = 'center', weight = 900) {
  g.save();
  g.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle';
  g.lineJoin = 'round'; g.strokeStyle = 'rgba(43,20,80,.85)'; g.lineWidth = Math.max(3, size / 7);
  g.strokeText(text, x, y); g.fillStyle = fill; g.fillText(text, x, y);
  g.restore();
}
export function plainText(g, text, x, y, size, fill, align = 'left', weight = 700) {
  g.save();
  g.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = fill;
  g.fillText(text, x, y); g.restore();
}
// A glossy marble with a cat-eye swirl and a hard specular dot.
export function drawMarble(g, x, y, r, colour, finish = 0) {
  const grad = g.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.15, x, y, r);
  grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, colour); grad.addColorStop(1, 'rgba(10,10,40,.55)');
  g.fillStyle = grad; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(x, y, r * 0.92, 0, 7); g.clip();
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = r * 0.34;
  g.beginPath();
  if (finish % 3 === 0) { g.moveTo(x - r, y + r * 0.5); g.quadraticCurveTo(x, y - r * 0.9, x + r, y + r * 0.4); }
  else if (finish % 3 === 1) { g.moveTo(x - r * 0.7, y - r); g.quadraticCurveTo(x + r * 0.8, y, x - r * 0.6, y + r); }
  else { g.arc(x, y, r * 0.52, 0.4, 4.6); }
  g.stroke(); g.restore();
  g.fillStyle = 'rgba(255,255,255,.95)';
  g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.48, r * 0.22, r * 0.13, -0.6, 0, 7); g.fill();
}
