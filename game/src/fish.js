// fish.js — species behaviour and species-accurate drawing. Every fish is
// a smooth vector shape (body, fins, tail wag, whiskers, scales) drawn by
// code: a dark silhouette under the surface, full colour on the catch card.
import { SPECIES } from './config.js';
import { clamp, lerp } from './random.js';

// Pick who bites: depth match, time-of-day window, hotspot and bait all
// weight the draw, so where and when you cast is the strategy.
export function pickSpecies(rng, { depth, dayT, hotspotBonus = 1, bait = false, lantern = false }) {
  const weights = SPECIES.map((sp) => {
    const depthFit = Math.exp(-Math.pow(depth - sp.depth, 2) / 0.045);
    let inWindow = dayT >= sp.window[0] && dayT <= sp.window[1] ? 1 : 0.06;
    if (lantern && dayT > 0.8) inWindow = Math.max(inWindow, 0.85);
    let w = depthFit * inWindow * (6 - sp.stars) * Math.pow(0.38, sp.stars - 1);
    if (sp.stars >= 3) w *= hotspotBonus * (bait ? 1.9 : 1);
    if (sp.id === 'arwana' && !(dayT > 0.78 && depth > 0.8)) w *= 0.02;
    return w;
  });
  let total = weights.reduce((a, b) => a + b, 0), roll = rng.next() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const kg = lerp(species.kg[0], species.kg[1], Math.pow(rng.next(), 1.4));
  const cm = Math.round(18 + kg * 11 + rng.range(-2, 2));
  const coins = Math.round(species.coins * (0.7 + (kg / species.kg[1]) * 0.8));
  return { species, kg: Math.round(kg * 10) / 10, cm, coins };
}

// Body outline per shape family, drawn nose-right in a unit box scaled by
// `size` (half-length in px). Tail wag bends the rear third.
function bodyPath(ctx, shape, size, wag) {
  const s = size, bend = wag * s * 0.16;
  const depth = shape === 'deep' ? 0.52 : shape === 'dragon' ? 0.4 : shape === 'snake' ? 0.3 : 0.36;
  ctx.beginPath();
  ctx.moveTo(s, 0);
  ctx.bezierCurveTo(s * 0.55, -s * depth, -s * 0.25, -s * depth * 0.92, -s * 0.78, -s * 0.1 + bend);
  ctx.lineTo(-s * 0.78, s * 0.1 + bend);
  ctx.bezierCurveTo(-s * 0.25, s * depth * 0.92, s * 0.55, s * depth, s, 0);
  ctx.closePath();
}

function tailPath(ctx, shape, size, wag) {
  const s = size, bend = wag * s * 0.16;
  const spread = shape === 'dragon' ? 0.62 : shape === 'snake' ? 0.34 : 0.5;
  ctx.beginPath();
  ctx.moveTo(-s * 0.72, bend);
  ctx.quadraticCurveTo(-s * 1.08, -s * spread + bend, -s * 1.22, -s * spread * 0.92 + bend);
  ctx.quadraticCurveTo(-s * 1.02, bend, -s * 1.22, s * spread * 0.92 + bend);
  ctx.quadraticCurveTo(-s * 1.08, s * spread + bend, -s * 0.72, bend);
  ctx.closePath();
}

// Draw one fish centred at (x, y). opts: flip, angle, wag phase,
// silhouette (underwater shadow), alpha.
export function drawFish(ctx, species, x, y, size, t, opts = {}) {
  const { flip = false, angle = 0, silhouette = false, alpha = 1 } = opts;
  const wag = Math.sin(t * 6 + x * 0.01) * (opts.wagAmp ?? 1);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  const body = silhouette ? 'rgba(18,34,44,0.55)' : species.body;
  const fin = silhouette ? 'rgba(18,34,44,0.5)' : species.fin;
  // Tail and fins first, body over their roots.
  ctx.fillStyle = fin;
  tailPath(ctx, species.shape, size, wag); ctx.fill();
  ctx.beginPath(); // dorsal fin
  ctx.moveTo(size * 0.28, -size * 0.34);
  ctx.quadraticCurveTo(-size * 0.05, -size * 0.6, -size * 0.42, -size * 0.26);
  ctx.quadraticCurveTo(-size * 0.05, -size * 0.42, size * 0.28, -size * 0.34);
  ctx.fill();
  ctx.beginPath(); // pectoral fin, paddling
  const paddle = Math.sin(t * 8) * size * 0.08;
  ctx.moveTo(size * 0.42, size * 0.14);
  ctx.quadraticCurveTo(size * 0.2, size * 0.52 + paddle, size * 0.02, size * 0.44);
  ctx.quadraticCurveTo(size * 0.24, size * 0.3, size * 0.42, size * 0.14);
  ctx.fill();
  // Body with a belly gradient.
  bodyPath(ctx, species.shape, size, wag);
  if (silhouette) {
    ctx.fillStyle = body; ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, -size * 0.55, 0, size * 0.55);
    g.addColorStop(0, species.body);
    g.addColorStop(0.62, species.body);
    g.addColorStop(1, species.belly);
    ctx.fillStyle = g; ctx.fill();
    // Scale arcs, clipped to the body.
    ctx.save(); bodyPath(ctx, species.shape, size, wag); ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = Math.max(1, size * 0.03);
    for (let row = -2; row <= 2; row++) {
      for (let col = 0; col < 6; col++) {
        const sx = size * 0.55 - col * size * 0.24 + (row % 2) * size * 0.1;
        ctx.beginPath();
        ctx.arc(sx, row * size * 0.22, size * 0.15, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    if (species.shape === 'snake') { // gabus flank blotches
      ctx.fillStyle = 'rgba(30,42,28,0.35)';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(size * 0.5 - i * size * 0.28, Math.sin(i * 2.1) * size * 0.12, size * 0.13, size * 0.09, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.beginPath();
    ctx.arc(size * 0.56, 0, size * 0.27, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();
    ctx.fillStyle = '#17202a';
    ctx.beginPath(); ctx.arc(size * 0.76, -size * 0.11, Math.max(1.4, size * 0.048), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(size * 0.775, -size * 0.13, Math.max(0.6, size * 0.02), 0, Math.PI * 2); ctx.fill();
  }
  if (species.whiskers) { // lele and patin barbels
    ctx.strokeStyle = silhouette ? fin : species.fin;
    ctx.lineWidth = Math.max(1, size * 0.035);
    ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(size * 0.92, dir * size * 0.06);
      ctx.quadraticCurveTo(size * 1.25, dir * size * 0.3, size * 1.05, dir * size * 0.62 + wag * size * 0.1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export const speciesById = (id) => SPECIES.find((s) => s.id === id) || SPECIES[0];
export const fightStrength = (species, kg) => clamp(species.fight * (0.7 + kg / 6), 0.4, 2.1);
