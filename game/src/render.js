// render.js — the painter: layered sky, sun path on animated water,
// parallax treeline, jetty, angler, line and particles. Everything is
// code-drawn gradients and shapes; there are no image assets at all.
import { ANGLER, HOTSPOTS, PALETTES, VIEW } from './config.js';
import { drawFish } from './fish.js';
import { rodTip } from './cast.js';
import { clamp, lerp, noise1 } from './random.js';

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
export function paletteAt(dayT) {
  let i = 0;
  while (i < PALETTES.length - 2 && dayT > PALETTES[i + 1].t) i++;
  const a = PALETTES[i], b = PALETTES[i + 1];
  const t = clamp((dayT - a.t) / (b.t - a.t), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, t) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterLow', 'hill', 'hillFar']) {
    out[k] = mix(a[k], b[k], t);
  }
  return out;
}
export function sunPos(dayT) {
  return {
    x: lerp(300, 930, dayT),
    y: VIEW.horizon - Math.sin(Math.PI * clamp(dayT, 0.02, 0.98)) * 196 - 12,
  };
}

function drawSky(ctx, pal, dayT, time) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 4);
  g.addColorStop(0, pal.skyTop); g.addColorStop(0.58, pal.skyMid); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 4);
  const sun = sunPos(dayT);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 330);
  glow.addColorStop(0, 'rgba(255,214,140,0.85)');
  glow.addColorStop(0.25, 'rgba(255,170,90,0.38)');
  glow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.globalAlpha = pal.glow;
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, VIEW.w, VIEW.horizon + 60);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,248,230,0.55)';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 25, 0, Math.PI * 2); ctx.fill();
  // Drifting cloud bands, warm underneath.
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + time * (4 + i)) % 1500) - 110;
    const cy = 42 + i * 31 + Math.sin(i * 2.4) * 10;
    ctx.fillStyle = 'rgba(255,235,220,0.30)';
    for (let p = 0; p < 4; p++) {
      ctx.beginPath();
      ctx.ellipse(cx + p * 44 - 60, cy + Math.sin(p * 1.8 + i) * 6, 58 - p * 7, 13 - p, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Birds heading home as light fades.
  if (dayT > 0.55) {
    ctx.strokeStyle = 'rgba(30,32,52,0.75)';
    ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const bx = 240 + i * 74 + Math.sin(time * 0.4 + i) * 14;
      const by = 92 + (i % 3) * 26 + Math.cos(time * 0.7 + i * 2) * 5;
      const flap = Math.sin(time * 7 + i * 1.6) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

function hillPath(ctx, baseY, amp, seed, time) {
  ctx.beginPath();
  ctx.moveTo(0, VIEW.horizon + 6);
  for (let x = 0; x <= VIEW.w; x += 32) {
    ctx.lineTo(x, baseY - noise1(x / 190 + seed, seed) * amp - Math.sin(x / 300 + seed) * 8);
  }
  ctx.lineTo(VIEW.w, VIEW.horizon + 6);
  ctx.closePath();
}

function drawHills(ctx, pal, dayT) {
  ctx.fillStyle = pal.hillFar;
  ctx.globalAlpha = 0.75;
  hillPath(ctx, VIEW.horizon - 34, 74, 3); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = pal.hill;
  hillPath(ctx, VIEW.horizon - 4, 46, 9); ctx.fill();
  // Treeline teeth along the near hill.
  ctx.fillStyle = pal.hill;
  for (let x = 6; x < VIEW.w; x += 17) {
    const y = VIEW.horizon - 4 - noise1(x / 190 + 9, 9) * 46 - Math.sin(x / 300 + 9) * 8;
    const h = 15 + noise1(x / 60, 4) * 22;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4); ctx.lineTo(x, y - h); ctx.lineTo(x + 8, y + 4);
    ctx.closePath(); ctx.fill();
  }
  // A distant stilt hut with one lit window at dusk.
  const hx = 1128, hy = VIEW.horizon - 40;
  ctx.fillStyle = pal.hill;
  ctx.fillRect(hx, hy, 52, 30);
  ctx.beginPath();
  ctx.moveTo(hx - 8, hy); ctx.lineTo(hx + 26, hy - 22); ctx.lineTo(hx + 60, hy);
  ctx.closePath(); ctx.fill();
  if (dayT > 0.6) {
    ctx.fillStyle = 'rgba(255,196,96,0.95)';
    ctx.fillRect(hx + 19, hy + 10, 12, 12);
  }
}

function drawWater(ctx, pal, dayT, time, world) {
  const g = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.h);
  g.addColorStop(0, pal.waterTop); g.addColorStop(1, pal.waterLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, VIEW.horizon, VIEW.w, VIEW.h - VIEW.horizon);
  // Sun reflection column: broken glitter dashes under the sun.
  const sun = sunPos(dayT);
  for (let i = 0; i < 120; i++) {
    const yy = VIEW.horizon + 8 + i * 3.6;
    const spread = 26 + i * 1.55;
    const wob = Math.sin(time * 2.1 + i * 1.37) * spread * 0.42;
    const len = 14 + noise1(i * 0.7, 7) * (30 + i * 0.55);
    const a = pal.glow * (0.5 - i / 300) * (0.55 + noise1(i + time * 0.6, 2) * 0.7);
    ctx.fillStyle = `rgba(255,196,110,${clamp(a, 0, 0.62)})`;
    ctx.fillRect(sun.x + wob - len / 2, yy, len, 2.4);
  }
  // Gentle horizontal ripple strokes across the whole lake.
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 17; row++) {
    const y = VIEW.horizon + 20 + row * 24;
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + row * 0.006})`;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 26) {
      const yy = y + Math.sin(x / 90 + time * 1.3 + row) * 2.2;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Hotspot water: darker, calmer patches the eye can learn.
  for (const h of HOTSPOTS) {
    const rg = ctx.createRadialGradient(h.x, h.y, 8, h.x, h.y, h.r);
    rg.addColorStop(0, 'rgba(10,30,40,0.30)');
    rg.addColorStop(1, 'rgba(10,30,40,0)');
    ctx.fillStyle = rg;
    ctx.save();
    ctx.translate(h.x, h.y); ctx.scale(1, 0.42); ctx.translate(-h.x, -h.y);
    ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Lily pads with the odd flower.
  for (const l of world.lilies) {
    const bob = Math.sin(time * 1.2 + l.x * 0.02) * 1.6;
    ctx.fillStyle = dayT > 0.75 ? '#2e4a3a' : '#3f7a52';
    ctx.beginPath();
    ctx.moveTo(l.x, l.y + bob);
    ctx.ellipse(l.x, l.y + bob, l.r, l.r * 0.36, 0, l.notch + 0.32, l.notch + Math.PI * 2 - 0.32);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.2; ctx.stroke();
    if (l.flower) {
      ctx.fillStyle = '#f2a7c3';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(l.x + Math.cos(a) * 5, l.y + bob - 3 + Math.sin(a) * 2.4, 5.5, 3.4, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd24d';
      ctx.beginPath(); ctx.arc(l.x, l.y + bob - 3, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  // The sunken log, half awash.
  const log = HOTSPOTS[1];
  ctx.save();
  ctx.translate(log.x + 26, log.y + 24); ctx.rotate(-0.06);
  ctx.fillStyle = dayT > 0.75 ? '#2c241c' : '#4a3826';
  ctx.beginPath(); ctx.ellipse(0, 0, 118, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,0.20)';
  ctx.beginPath(); ctx.ellipse(-8, -8, 102, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath(); ctx.moveTo(i * 30, -12); ctx.quadraticCurveTo(i * 30 + 8, 0, i * 30, 12); ctx.stroke();
  }
  ctx.restore();
  // Mist lying on the water at dawn.
  if (dayT < 0.22) {
    for (let i = 0; i < 6; i++) {
      const mx = ((i * 240 + time * 9) % 1500) - 120;
      ctx.fillStyle = `rgba(240,244,246,${0.16 * (1 - dayT / 0.22)})`;
      ctx.beginPath();
      ctx.ellipse(mx, VIEW.horizon + 26 + i * 22, 190, 15, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawJetty(ctx, dayT, lanternOn, time) {
  // Foreground planks running from bottom-left out to the angler.
  const dark = dayT > 0.72;
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const x = lerp(-40, 330, t), y = lerp(726, 552, t);
    const w = lerp(190, 96, t), h = lerp(30, 15, t);
    ctx.fillStyle = dark ? (i % 2 ? '#33261a' : '#3d2d1f') : (i % 2 ? '#6e4f30' : '#7d5a36');
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w, y - h * 0.55);
    ctx.lineTo(x + w + 14, y + h * 0.5); ctx.lineTo(x + 10, y + h);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  // Posts going into the water, with ripple collars.
  for (const [px, py] of [[92, 648], [218, 596], [322, 562]]) {
    ctx.fillStyle = dark ? '#241a12' : '#4a3520';
    ctx.fillRect(px, py - 66, 15, 92);
    ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(px + 7, py + 26, 26 + Math.sin(time * 1.6 + px) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // Bucket and spare rod resting on the planks.
  ctx.fillStyle = dark ? '#3a3f4a' : '#5d6a78';
  ctx.beginPath();
  ctx.moveTo(118, 612); ctx.lineTo(158, 612); ctx.lineTo(152, 646); ctx.lineTo(124, 646);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(138, 612, 19, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(150,205,230,0.8)';
  ctx.beginPath(); ctx.ellipse(138, 613, 19, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  if (lanternOn) {
    const lx = 330, ly = 496;
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 150);
    glow.addColorStop(0, 'rgba(255,196,96,0.55)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 150, ly - 150, 300, 300);
    ctx.strokeStyle = '#241a12'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(lx, 560); ctx.lineTo(lx, ly - 20); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.ellipse(lx, ly, 13, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.4;
    ctx.strokeRect(lx - 14, ly - 20, 28, 40);
  }
}

function drawAngler(ctx, bend, time, dayT) {
  const { x, feetY, handX, handY } = ANGLER;
  const ink = dayT > 0.6 ? '#1d1a26' : '#2c2a33';
  const sway = Math.sin(time * 1.1) * 1.6;
  ctx.strokeStyle = ink; ctx.lineCap = 'round';
  // Legs in a braced stance, one foot forward against a big fish.
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x - 4, feetY - 74); ctx.lineTo(x - 24, feetY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, feetY - 74); ctx.lineTo(x + 30 + bend * 10, feetY - 4); ctx.stroke();
  // Torso leaning back as the rod bends.
  const lean = bend * 16;
  ctx.lineWidth = 21;
  ctx.beginPath();
  ctx.moveTo(x, feetY - 72);
  ctx.quadraticCurveTo(x - 4 - lean * 0.4, feetY - 116, x - 2 - lean + sway, feetY - 148);
  ctx.stroke();
  // Shirt colour over the silhouette torso.
  ctx.strokeStyle = dayT > 0.72 ? '#6e3a3a' : '#b8523f';
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(x, feetY - 76);
  ctx.quadraticCurveTo(x - 4 - lean * 0.4, feetY - 114, x - 2 - lean + sway, feetY - 144);
  ctx.stroke();
  // Head and wide straw hat.
  const hx = x - 2 - lean + sway, hy = feetY - 166;
  ctx.fillStyle = '#8a5a3c';
  ctx.beginPath(); ctx.arc(hx, hy, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dayT > 0.72 ? '#8a6a34' : '#d9b45e';
  ctx.beginPath(); ctx.ellipse(hx + 2, hy - 8, 34, 8.5, -0.07, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 2, hy - 13, 17, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#8a3a2e';
  ctx.fillRect(hx - 15, hy - 14, 34, 4.5);
  // Arms reaching to the rod grip; the far arm works the reel.
  ctx.strokeStyle = '#8a5a3c'; ctx.lineWidth = 9.5;
  ctx.beginPath();
  ctx.moveTo(hx + 4, hy + 26);
  ctx.quadraticCurveTo(handX - 34, handY - 26, handX - 6, handY - 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx + 2, hy + 30);
  ctx.quadraticCurveTo(handX - 40, handY + 16, handX - 20, handY + 14 + Math.sin(time * 9) * bend * 4);
  ctx.stroke();
  // Rod: a tapered bamboo curve, bent by the fight.
  const tip = rodTip(bend);
  const midX = lerp(handX, tip.x, 0.52) - bend * 14, midY = lerp(handY, tip.y, 0.52) - 30 - bend * 38;
  ctx.strokeStyle = dayT > 0.72 ? '#4a3520' : '#8a6238';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(handX - 30, handY + 16);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,226,170,0.5)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(handX - 28, handY + 13);
  ctx.quadraticCurveTo(midX, midY - 3, tip.x, tip.y - 2); ctx.stroke();
  // Reel drum under the grip.
  ctx.fillStyle = '#333a44';
  ctx.beginPath(); ctx.arc(handX - 16, handY + 18, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c8d2da';
  ctx.beginPath(); ctx.arc(handX - 16, handY + 18, 4.5, 0, Math.PI * 2); ctx.fill();
  return tip;
}

export function drawLine(ctx, tip, target, sag, color = 'rgba(255,250,235,0.92)', width = 1.8) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  ctx.quadraticCurveTo(
    lerp(tip.x, target.x, 0.5),
    lerp(tip.y, target.y, 0.5) + sag,
    target.x, target.y,
  );
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip = 0, time = 0) {
  const by = y + Math.sin(time * 2.4 + x * 0.01) * 2 + dip * 13;
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath(); ctx.arc(x, by, 8.5, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff6e8';
  ctx.beginPath(); ctx.arc(x, by, 8.5, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(x, by, 8.5, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#333a44'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(x, by - 8); ctx.lineTo(x, by - 19); ctx.stroke();
  ctx.fillStyle = '#ffd24d';
  ctx.beginPath(); ctx.arc(x, by - 20, 3.4, 0, Math.PI * 2); ctx.fill();
  return { x, y: by - 20 };
}

function drawReeds(ctx, world, dayT, time, foreground) {
  for (const r of world.reeds) {
    if (r.foreground !== foreground) continue;
    if (r.x > 360 && r.x < 1180 && !foreground) continue; // keep the cast lane open
    const sway = Math.sin(time * 1.3 + r.x * 0.05) * 5;
    ctx.strokeStyle = dayT > 0.72 ? 'rgba(24,38,34,0.92)' : 'rgba(46,92,64,0.9)';
    ctx.lineWidth = foreground ? 4.4 : 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(r.x, VIEW.h + 6);
    ctx.quadraticCurveTo(r.x + r.lean * 0.4, VIEW.h - r.h * 0.6, r.x + r.lean + sway, VIEW.h - r.h);
    ctx.stroke();
    if (r.h > 92) { // cattail head
      ctx.fillStyle = dayT > 0.72 ? '#2c1e14' : '#5d3d22';
      ctx.beginPath();
      ctx.ellipse(r.x + r.lean + sway, VIEW.h - r.h + 12, 4.6, 15, 0.12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// The full scene behind every state. `scene` carries the live game facts
// the painter needs: bend, line target, fight fish, bobber, lantern.
export function drawScene(ctx, world, scene) {
  const { dayT, time } = world;
  const pal = paletteAt(dayT);
  drawSky(ctx, pal, dayT, time);
  drawHills(ctx, pal, dayT);
  drawWater(ctx, pal, dayT, time, world);
  // Cruising shadows under the surface.
  for (const f of world.shadows) {
    drawFish(ctx, f.species, f.x, f.y, f.size, time + f.phase, {
      flip: f.dir < 0, silhouette: true, alpha: 0.62,
    });
  }
  drawReeds(ctx, world, dayT, time, false);
  // Ripples and splash droplets.
  for (const r of world.ripples) {
    ctx.strokeStyle = `rgba(255,252,240,${clamp(r.alpha, 0, 0.85)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.92)';
  for (const d of world.droplets) {
    ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  drawJetty(ctx, dayT, scene.lantern, time);
  const tip = drawAngler(ctx, scene.bend, time, dayT);
  // The fighting fish, leaping clear when it surges.
  if (scene.fightFish) {
    const f = scene.fightFish;
    const leapY = Math.sin(clamp(f.leap, 0, 1) * Math.PI) * 118;
    const fy = f.y - leapY;
    if (f.leap > 0.04) {
      ctx.strokeStyle = 'rgba(255,252,240,0.8)'; ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.ellipse(f.x, f.y + 8, 34 + i * 26 + (1 - f.leap) * 40, 10 + i * 7, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    drawFish(ctx, f.species, f.x, fy, f.size, time, {
      flip: f.flip, angle: f.leap > 0.04 ? -0.5 + f.leap * 0.9 : 0,
      silhouette: f.leap <= 0.04, alpha: f.leap > 0.04 ? 1 : 0.9, wagAmp: 1.7,
    });
    scene.lineTarget = { x: f.x + (f.flip ? -f.size * 0.9 : f.size * 0.9), y: fy };
  }
  if (scene.lineTarget) {
    drawLine(ctx, tip, scene.lineTarget, scene.sag ?? 26, scene.lineColor, scene.lineWidth);
  }
  if (scene.bobber) {
    drawBobber(ctx, scene.bobber.x, scene.bobber.y, scene.bobberDip ?? 0, time);
  }
  if (scene.trail) {
    ctx.strokeStyle = 'rgba(255,250,235,0.75)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    scene.trail.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
  // Dragonflies by day, fireflies at dusk.
  if (dayT < 0.78) {
    for (const d of world.dragonflies) {
      const flap = Math.sin(time * 42 + d.phase) * 0.5;
      ctx.strokeStyle = 'rgba(40,60,70,0.85)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(d.x - 9, d.y + 3); ctx.lineTo(d.x + 10, d.y - 3); ctx.stroke();
      ctx.fillStyle = 'rgba(210,240,250,0.55)';
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(d.x, d.y - 4, 13, 3.6, s * (0.5 + flap * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    for (const f of world.fireflies) {
      const a = Math.max(0, Math.sin(time * 1.8 + f.phase)) ** 3;
      if (a < 0.04) continue;
      ctx.fillStyle = `rgba(255,226,130,${a * 0.95})`;
      ctx.beginPath();
      ctx.arc(f.x + Math.sin(time + f.phase) * 16, f.y + Math.cos(time * 0.8 + f.phase) * 10, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  drawReeds(ctx, world, dayT, time, true);
  // Vignette to hold the golden hour together.
  const v = ctx.createRadialGradient(640, 350, 380, 640, 380, 860);
  v.addColorStop(0, 'rgba(20,14,30,0)');
  v.addColorStop(1, 'rgba(20,14,30,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  return tip;
}
