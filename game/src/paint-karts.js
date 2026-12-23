// paint-karts.js — glossy plastic toy karts seen from above, each with its
// wind-up driver (hat, ears, goggles…) so 16 racers read apart at a glance,
// plus the 16 item icons and the giant household props that dress every room.
import { roundRect } from './paint-materials.js';

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r|0},${g|0},${b|0})`;
}

// One kart, drawn facing +x. scale ~1 => about 54x34 world units.
export function drawKart(g, kart, racer, time) {
  const bob = Math.sin(time * 14 + kart.seed * 9) * Math.min(1.6, Math.abs(kart.speed) / 220);
  g.save(); g.translate(kart.x, kart.y); g.rotate(kart.a);
  if (kart.hopT > 0) { const s = 1 + Math.sin((0.55 - kart.hopT) / 0.55 * Math.PI) * 0.35; g.scale(s, s); }
  // soft contact shadow, offset like a desk lamp from the top-left
  g.fillStyle = 'rgba(25,10,45,.35)';
  g.beginPath(); g.ellipse(5, 8, 30, 19, 0, 0, 7); g.fill();
  // wheels with white hubcaps; front pair turns with steering
  for (const [wx, wy, front] of [[16, -17, 1], [16, 17, 1], [-17, -18, 0], [-17, 18, 0]]) {
    g.save(); g.translate(wx, wy); if (front) g.rotate(kart.steerVis * 0.45);
    g.fillStyle = '#23232e'; roundRect(g, -9, -5.5, 18, 11, 5); g.fill();
    g.fillStyle = '#f8f9fa'; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill();
    g.restore();
  }
  // glossy body: dark skirt, lit shell, centre stripe, nose highlight
  g.fillStyle = shade(racer.body, 0.55); roundRect(g, -27, -16 + bob * 0.3, 56, 33, 13); g.fill();
  const shell = g.createLinearGradient(0, -17, 0, 17);
  shell.addColorStop(0, shade(racer.body, 1.35)); shell.addColorStop(0.45, racer.body); shell.addColorStop(1, shade(racer.body, 0.7));
  g.fillStyle = shell; roundRect(g, -27, -17 + bob * 0.3, 56, 32, 13); g.fill();
  g.fillStyle = racer.trim; roundRect(g, -24, -4.5 + bob * 0.3, 50, 9, 4); g.fill();
  g.fillStyle = 'rgba(255,255,255,.55)'; roundRect(g, 12, -13 + bob * 0.3, 15, 7, 3.5); g.fill();
  g.fillStyle = shade(racer.body, 0.8); roundRect(g, -30, -15, 8, 30, 3); g.fill();      // rear wing
  g.fillStyle = '#fff8d6';                                                              // headlights
  g.beginPath(); g.arc(27, -10, 3.6, 0, 7); g.arc(27, 10, 3.6, 0, 7); g.fill();
  // seat + driver: head, hat, tiny steering wheel, wind-up key spinning behind
  g.fillStyle = 'rgba(20,16,40,.85)'; g.beginPath(); g.ellipse(-6, bob * 0.3, 13, 11.5, 0, 0, 7); g.fill();
  g.strokeStyle = '#343a40'; g.lineWidth = 3.4;
  g.beginPath(); g.arc(7, bob * 0.3, 6.5, 0, 7); g.stroke();
  g.save(); g.translate(-30, 0); g.rotate(time * (2 + Math.abs(kart.speed) / 60) + kart.seed);
  g.strokeStyle = '#c9a227'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, 0); g.stroke();
  g.beginPath(); g.ellipse(-11, -5, 4.6, 6, 0, 0, 7); g.ellipse(-11, 5, 4.6, 6, 0, 0, 7); g.stroke();
  g.restore();
  drawDriverHead(g, racer, -6, bob * 0.3 - 1, 10.5);
  if (kart.shieldT > 0) {
    g.strokeStyle = 'rgba(140,230,255,.9)'; g.lineWidth = 3;
    g.fillStyle = 'rgba(140,230,255,.16)';
    g.beginPath(); g.arc(0, 0, 37 + Math.sin(time * 6) * 2, 0, 7); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.ellipse(-16, -22, 9, 4.5, -0.7, 0, 7); g.fill();
  }
  if (kart.starT > 0) {
    g.fillStyle = `hsla(${(time * 320 + kart.seed * 60) % 360},95%,65%,.35)`;
    g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fill();
  }
  g.restore();
}

export function drawDriverHead(g, racer, x, y, r) {
  g.save(); g.translate(x, y);
  g.fillStyle = racer.skin; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-r * .35, -r * .45, r * .4, r * .24, -0.6, 0, 7); g.fill();
  const hat = racer.hat, c = racer.trim;
  g.fillStyle = c;
  if (hat === 'cap' || hat === 'hardhat') { g.beginPath(); g.arc(0, 0, r, Math.PI * .95, Math.PI * 2.05); g.fill(); roundRect(g, r * .3, -r * .28, r * 1.05, r * .5, r * .24); g.fill(); }
  else if (hat === 'ears') { for (const s of [-1, 1]) { g.beginPath(); g.arc(-r * .55, s * r * .85, r * .48, 0, 7); g.fill(); g.fillStyle = '#f4e3c1'; g.beginPath(); g.arc(-r * .55, s * r * .85, r * .26, 0, 7); g.fill(); g.fillStyle = c; } }
  else if (hat === 'bun' || hat === 'bow') { g.beginPath(); g.arc(-r * .8, 0, r * .5, 0, 7); g.fill(); }
  else if (hat === 'bolt') { g.beginPath(); g.moveTo(r * .2, -r * 1.5); g.lineTo(-r * .55, r * .1); g.lineTo(0, r * .1); g.lineTo(-r * .3, r * 1.1); g.lineTo(r * .75, -r * .25); g.lineTo(r * .15, -r * .25); g.closePath(); g.fill(); }
  else if (hat === 'goggles' || hat === 'dome' || hat === 'helmet') {
    g.strokeStyle = c; g.lineWidth = r * .34; g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.stroke();
    g.fillStyle = 'rgba(180,240,255,.5)'; g.beginPath(); g.arc(r * .15, 0, r * .72, 0, 7); g.fill();
  }
  else if (hat === 'flower' || hat === 'leaf' || hat === 'star') {
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * .62, Math.sin(a) * r * .62, r * .42, r * .26, a, 0, 7); g.fill(); }
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, r * .34, 0, 7); g.fill();
  }
  else if (hat === 'spikes' || hat === 'antenna') {
    for (const s of [-0.6, 0, 0.6]) { g.beginPath(); g.moveTo(-r * .4, s * r); g.lineTo(-r * 1.35, s * r * 1.25); g.lineTo(-r * .1, s * r + r * .35); g.closePath(); g.fill(); }
  }
  else if (hat === 'chef') { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(-r * .2, 0, r * .95, 0, 7); g.fill(); g.beginPath(); g.arc(-r * .75, -r * .5, r * .55, 0, 7); g.arc(-r * .75, r * .5, r * .55, 0, 7); g.fill(); }
  else { g.beginPath(); g.arc(0, 0, r * .98, Math.PI * .8, Math.PI * 2.2); g.fill(); }  // scarf band
  g.restore();
}

// 16 item icons, drawn in a box of half-size r centred on (x,y).
export function drawItemIcon(g, icon, x, y, r) {
  g.save(); g.translate(x, y); g.lineJoin = 'round'; g.lineCap = 'round';
  const key = (ox, oy, s, col) => {
    g.save(); g.translate(ox, oy); g.scale(s, s); g.strokeStyle = col; g.lineWidth = 4;
    g.beginPath(); g.ellipse(-7, -6, 5, 7, 0, 0, 7); g.ellipse(-7, 6, 5, 7, 0, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(-2, 0); g.lineTo(13, 0); g.stroke(); g.restore();
  };
  if (icon === 'key') key(0, 0, r / 15, '#c9a227');
  else if (icon === 'keys3') { key(-r * .35, -r * .4, r / 22, '#c9a227'); key(r * .3, 0, r / 22, '#e63946'); key(-r * .3, r * .45, r / 22, '#4361ee'); }
  else if (icon === 'bubble') {
    const gr = g.createRadialGradient(-r * .35, -r * .4, r * .1, 0, 0, r);
    gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.6, 'rgba(140,220,255,.35)'); gr.addColorStop(1, 'rgba(90,160,255,.65)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r * .92, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-r * .38, -r * .48, r * .26, r * .13, -0.7, 0, 7); g.fill();
  }
  else if (icon === 'peel') {
    g.fillStyle = '#ffd23f';
    for (const a of [-0.9, 0, 0.9]) { g.save(); g.rotate(a); g.beginPath(); g.ellipse(0, -r * .55, r * .24, r * .62, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = '#8a6d1f'; g.fillRect(-r * .12, -r * .2, r * .24, r * .5);
  }
  else if (icon === 'duck') {
    g.fillStyle = '#ffd60a'; g.beginPath(); g.ellipse(0, r * .25, r * .85, r * .58, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(r * .45, -r * .45, r * .48, 0, 7); g.fill();
    g.fillStyle = '#f77f00'; g.beginPath(); g.ellipse(r * .95, -r * .38, r * .34, r * .18, 0, 0, 7); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(r * .58, -r * .58, r * .1, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-r * .25, r * .1, r * .4, r * .22, -0.4, 0, 7); g.fill();
  }
  else if (icon === 'magnet') {
    g.lineWidth = r * .52; g.strokeStyle = '#e63946';
    g.beginPath(); g.arc(0, -r * .1, r * .58, Math.PI, 0); g.stroke();
    g.beginPath(); g.moveTo(-r * .58, -r * .1); g.lineTo(-r * .58, r * .55); g.moveTo(r * .58, -r * .1); g.lineTo(r * .58, r * .55); g.stroke();
    g.fillStyle = '#e9ecef'; g.fillRect(-r * .84, r * .45, r * .52, r * .42); g.fillRect(r * .32, r * .45, r * .52, r * .42);
  }
  else if (icon === 'star' || icon === 'crown') {
    if (icon === 'star') {
      g.fillStyle = '#ffd60a'; g.strokeStyle = '#e08e00'; g.lineWidth = 2.5; g.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .48 : r; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.closePath(); g.fill(); g.stroke();
    } else {
      g.fillStyle = '#ffc300'; g.strokeStyle = '#c47f00'; g.lineWidth = 2.5; g.beginPath();
      g.moveTo(-r, r * .65); g.lineTo(-r, -r * .45); g.lineTo(-r * .45, r * .05); g.lineTo(0, -r * .85);
      g.lineTo(r * .45, r * .05); g.lineTo(r, -r * .45); g.lineTo(r, r * .65); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#e63946'; g.beginPath(); g.arc(0, r * .3, r * .2, 0, 7); g.fill();
    }
  }
  else if (icon === 'ink') {
    g.fillStyle = '#22223b'; g.beginPath(); g.arc(0, 0, r * .62, 0, 7); g.fill();
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; g.beginPath(); g.arc(Math.cos(a) * r * .82, Math.sin(a) * r * .82, r * (0.14 + (i % 3) * 0.07), 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.65)'; g.beginPath(); g.ellipse(-r * .25, -r * .3, r * .2, r * .11, -0.6, 0, 7); g.fill();
  }
  else if (icon === 'spring') {
    g.strokeStyle = '#6c757d'; g.lineWidth = r * .2; g.beginPath();
    for (let i = 0; i <= 24; i++) { const t = i / 24; const px = Math.sin(t * Math.PI * 6) * r * .55, py = r * .8 - t * r * 1.25; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.stroke(); g.fillStyle = '#e63946'; roundRect(g, -r * .8, -r * .95, r * 1.6, r * .42, r * .2); g.fill();
  }
  else if (icon === 'ghost') {
    g.fillStyle = 'rgba(248,249,250,.95)'; g.beginPath();
    g.arc(0, -r * .25, r * .72, Math.PI, 0); g.lineTo(r * .72, r * .85);
    for (let i = 0; i < 4; i++) g.quadraticCurveTo(r * (.55 - i * .36), r * .45, r * (.36 - i * .36), r * .85);
    g.closePath(); g.fill();
    g.fillStyle = '#22223b'; g.beginPath(); g.arc(-r * .28, -r * .3, r * .13, 0, 7); g.arc(r * .28, -r * .3, r * .13, 0, 7); g.fill();
  }
  else if (icon === 'rocket') {
    g.save(); g.rotate(-0.7);
    g.fillStyle = '#f8f9fa'; g.beginPath(); g.ellipse(0, 0, r * .48, r * .95, 0, 0, 7); g.fill();
    g.fillStyle = '#e63946'; g.beginPath(); g.ellipse(0, -r * .72, r * .34, r * .42, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(-r * .45, r * .45); g.lineTo(-r * .95, r * .95); g.lineTo(-r * .3, r * .9); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(r * .45, r * .45); g.lineTo(r * .95, r * .95); g.lineTo(r * .3, r * .9); g.closePath(); g.fill();
    g.fillStyle = '#4cc9f0'; g.beginPath(); g.arc(0, -r * .15, r * .26, 0, 7); g.fill();
    g.fillStyle = '#ff9f1c'; g.beginPath(); g.moveTo(-r * .28, r * .9); g.lineTo(0, r * 1.35); g.lineTo(r * .28, r * .9); g.closePath(); g.fill();
    g.restore();
  }
  else if (icon === 'alarm') {
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(0, r * .12, r * .78, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(0, r * .12, r * .62, 0, 7); g.fill();
    g.strokeStyle = '#22223b'; g.lineWidth = r * .13;
    g.beginPath(); g.moveTo(0, r * .12); g.lineTo(0, -r * .32); g.moveTo(0, r * .12); g.lineTo(r * .34, r * .3); g.stroke();
    g.fillStyle = '#c9a227'; g.beginPath(); g.arc(-r * .72, -r * .72, r * .3, 0, 7); g.arc(r * .72, -r * .72, r * .3, 0, 7); g.fill();
  }
  else if (icon === 'glue') {
    g.fillStyle = '#f1faee'; roundRect(g, -r * .62, -r * .35, r * 1.24, r * 1.25, r * .22); g.fill();
    g.fillStyle = '#ff8c42'; g.beginPath(); g.moveTo(-r * .3, -r * .35); g.lineTo(0, -r * 1.05); g.lineTo(r * .3, -r * .35); g.closePath(); g.fill();
    g.fillStyle = '#457b9d'; roundRect(g, -r * .62, r * .18, r * 1.24, r * .5, r * .1); g.fill();
  }
  else if (icon === 'swap') {
    for (const [ox, col, rot] of [[-r * .38, '#4361ee', -0.22], [r * .38, '#f72585', 0.22]]) {
      g.save(); g.translate(ox, 0); g.rotate(rot); g.fillStyle = col;
      roundRect(g, -r * .52, -r * .78, r * 1.04, r * 1.56, r * .16); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, r * .3, 0, 7); g.fill(); g.restore();
    }
  }
  else if (icon === 'rainbow') {
    const cols = ['#e63946', '#f77f00', '#ffd23f', '#40916c', '#4361ee'];
    cols.forEach((c, i) => { g.strokeStyle = c; g.lineWidth = r * .17; g.beginPath(); g.arc(0, r * .55, r * (0.95 - i * 0.17), Math.PI, 0); g.stroke(); });
    g.fillStyle = '#fff'; g.beginPath(); g.arc(-r * .85, r * .6, r * .34, 0, 7); g.arc(r * .85, r * .6, r * .34, 0, 7); g.fill();
  }
  g.restore();
}

// Giant household props, drawn at world scale with a lamp shadow.
export function drawProp(g, kind, x, y, s, rot, seed) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  g.fillStyle = 'rgba(25,10,45,.28)'; g.beginPath(); g.ellipse(10, 14, 62, 40, 0, 0, 7); g.fill();
  if (kind === 'blocks') {
    const cols = ['#e63946', '#ffd23f', '#4361ee'], letters = 'TOYBOXGP'[seed % 8];
    cols.forEach((c, i) => {
      g.save(); g.translate((i - 1) * 44, (i % 2) * -26); g.rotate((i - 1) * 0.14);
      g.fillStyle = shade(c, 0.62); roundRect(g, -26, -20, 54, 54, 7); g.fill();
      g.fillStyle = c; roundRect(g, -28, -28, 54, 54, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; roundRect(g, -19, -19, 36, 36, 5); g.stroke();
      g.fillStyle = '#fff'; g.font = '900 30px "Trebuchet MS",sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letters, -1, 1);
      g.restore();
    });
  } else if (kind === 'pencil') {
    g.rotate(0.5); g.fillStyle = '#ffd23f'; roundRect(g, -110, -13, 190, 26, 6); g.fill();
    g.fillStyle = '#f4e3c1'; g.beginPath(); g.moveTo(80, -13); g.lineTo(122, 0); g.lineTo(80, 13); g.closePath(); g.fill();
    g.fillStyle = '#343a40'; g.beginPath(); g.moveTo(106, -5); g.lineTo(122, 0); g.lineTo(106, 5); g.closePath(); g.fill();
    g.fillStyle = '#ff8fab'; roundRect(g, -128, -13, 20, 26, 5); g.fill();
    g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(-108, -11, 186, 7);
  } else if (kind === 'book') {
    const cols = ['#6a4c93', '#bc4749', '#386641', '#457b9d'];
    g.fillStyle = shade(cols[seed % 4], 0.6); roundRect(g, -62, -42, 132, 96, 8); g.fill();
    g.fillStyle = cols[seed % 4]; roundRect(g, -68, -50, 132, 96, 8); g.fill();
    g.fillStyle = '#fdf6e3'; roundRect(g, -56, -40, 112, 76, 4); g.fill();
    g.strokeStyle = 'rgba(90,70,40,.55)'; g.lineWidth = 3;
    for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-44, -24 + i * 14); g.lineTo(42 - (i % 3) * 14, -24 + i * 14); g.stroke(); }
  } else if (kind === 'mug') {
    g.strokeStyle = '#e63946'; g.lineWidth = 17; g.beginPath(); g.arc(52, 0, 34, -1.2, 1.2); g.stroke();
    g.fillStyle = '#e63946'; g.beginPath(); g.arc(0, 0, 56, 0, 7); g.fill();
    g.fillStyle = '#6f4e37'; g.beginPath(); g.arc(0, 0, 44, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,240,220,.55)'; g.beginPath(); g.ellipse(-14, -12, 22, 12, -0.5, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-34, -34, 18, 8, -0.7, 0, 7); g.fill();
  } else if (kind === 'sock') {
    g.fillStyle = seed % 2 ? '#4cc9f0' : '#ff8fab';
    g.beginPath(); g.moveTo(-24, -66); g.lineTo(22, -66); g.lineTo(22, 6);
    g.quadraticCurveTo(66, 26, 58, 56); g.quadraticCurveTo(50, 82, 14, 76);
    g.lineTo(-24, 66); g.closePath(); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(-24, -66, 46, 15); g.fillRect(-24, -44, 46, 9);
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(38, 58, 24, 17, 0.4, 0, 7); g.fill();
  } else if (kind === 'teddy') {
    g.fillStyle = '#b07a45';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(s * 40, -48, 21, 0, 7); g.fill(); g.fillStyle = '#e6ccb2'; g.beginPath(); g.arc(s * 40, -48, 11, 0, 7); g.fill(); g.fillStyle = '#b07a45'; }
    g.beginPath(); g.ellipse(0, 34, 52, 58, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(0, -30, 44, 0, 7); g.fill();
    g.fillStyle = '#e6ccb2'; g.beginPath(); g.ellipse(0, 42, 30, 38, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(0, -14, 22, 16, 0, 0, 7); g.fill();
    g.fillStyle = '#3b2a1a'; g.beginPath(); g.arc(-16, -38, 5, 0, 7); g.arc(16, -38, 5, 0, 7); g.arc(0, -20, 6, 0, 7); g.fill();
    g.fillStyle = '#e63946'; g.beginPath(); g.moveTo(0, 2); g.lineTo(-24, -12); g.lineTo(-24, 16); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, 2); g.lineTo(24, -12); g.lineTo(24, 16); g.closePath(); g.fill();
  } else if (kind === 'duck') { drawItemIcon(g, 'duck', 0, 0, 58); }
  else if (kind === 'bubbles') {
    for (let i = 0; i < 9; i++) {
      const bx = Math.sin(i * 2.4 + seed) * 58, by = Math.cos(i * 1.9) * 42, br = 15 + (i % 4) * 8;
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(bx - br * .35, by - br * .4, br * .3, br * .16, -0.6, 0, 7); g.fill();
    }
  } else if (kind === 'flower') {
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.fillStyle = seed % 2 ? '#ff8fab' : '#ffd23f'; g.beginPath(); g.ellipse(Math.cos(a) * 34, Math.sin(a) * 34, 30, 17, a, 0, 7); g.fill(); }
    g.fillStyle = '#bc6c25'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.ellipse(-8, -9, 10, 5, -0.6, 0, 7); g.fill();
  } else if (kind === 'box') {
    g.fillStyle = '#c9a06c'; roundRect(g, -66, -48, 132, 100, 6); g.fill();
    g.fillStyle = '#b78d55'; roundRect(g, -66, -48, 132, 30, 6); g.fill();
    g.strokeStyle = 'rgba(90,60,25,.6)'; g.lineWidth = 4; g.strokeRect(-66, -48, 132, 100);
    g.beginPath(); g.moveTo(0, -48); g.lineTo(0, 52); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; roundRect(g, -44, 2, 58, 34, 4); g.fill();
  } else if (kind === 'globe') {
    g.fillStyle = '#457b9d'; g.beginPath(); g.arc(0, -8, 56, 0, 7); g.fill();
    g.fillStyle = '#69b578';
    g.beginPath(); g.ellipse(-20, -26, 26, 16, 0.5, 0, 7); g.ellipse(24, 8, 20, 26, -0.4, 0, 7); g.ellipse(-8, 30, 16, 10, 0.2, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(-22, -34, 20, 9, -0.6, 0, 7); g.fill();
    g.fillStyle = '#8a5a33'; roundRect(g, -34, 46, 68, 14, 6); g.fill();
  } else { // plate / spoon / soap / towel / stone / shoe / umbrella / eraser / ruler / watering
    g.fillStyle = '#f8f9fa'; g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill();
    g.strokeStyle = '#adb5bd'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 40, 0, 7); g.stroke();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-24, -30, 20, 9, -0.6, 0, 7); g.fill();
  }
  g.restore();
}
