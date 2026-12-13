// world.js — the living lake: time of day, cruising fish shadows, ripples,
// splash particles, dragonflies and fireflies. Pure state + update; all
// painting lives in render.js.
import { DAY_SECONDS, HOTSPOTS, SPECIES, VIEW } from './config.js';
import { clamp, lerp } from './random.js';

export function createWorld(rng) {
  const shadows = [];
  for (let i = 0; i < 9; i++) {
    const spot = HOTSPOTS[i % HOTSPOTS.length];
    shadows.push({
      species: SPECIES[i % SPECIES.length],
      x: spot.x + rng.range(-150, 150),
      y: spot.y + rng.range(-46, 60),
      homeX: spot.x, homeY: spot.y,
      dir: rng.chance(0.5) ? 1 : -1,
      speed: rng.range(9, 22),
      size: rng.range(26, 52),
      phase: rng.range(0, Math.PI * 2),
      interest: 0, // 0 cruising, 1 circling the bobber
    });
  }
  return {
    dayT: 0.04, // dawn
    time: 0,
    shadows,
    ripples: [],   // {x, y, r, maxR, alpha}
    droplets: [],  // splash particles {x, y, vx, vy, life}
    bubbles: [],
    dragonflies: Array.from({ length: 4 }, (_, i) => ({
      x: 420 + i * 190, y: 300 + (i % 2) * 60, phase: i * 1.7,
    })),
    fireflies: Array.from({ length: 26 }, () => ({
      x: rng.range(60, 1240), y: rng.range(330, 660), phase: rng.range(0, 9),
    })),
    reeds: Array.from({ length: 46 }, (_, i) => ({
      x: 8 + i * 28 + rng.range(-7, 7), h: rng.range(46, 118), lean: rng.range(-9, 9),
      foreground: i % 3 === 0,
    })),
    lilies: Array.from({ length: 14 }, () => ({
      x: HOTSPOTS[0].x + rng.range(-130, 130), y: HOTSPOTS[0].y + rng.range(-52, 66),
      r: rng.range(15, 34), notch: rng.range(0, Math.PI * 2), flower: rng.chance(0.22),
    })),
  };
}

export function clockLabel(dayT) {
  const minutes = 5 * 60 + 40 + dayT * (19 * 60 + 5 - (5 * 60 + 40)); // 05:40 → 19:05
  const h = Math.floor(minutes / 60), m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function dayPhaseLabel(dayT) {
  if (dayT < 0.16) return 'Dawn';
  if (dayT < 0.45) return 'Morning';
  if (dayT < 0.7) return 'Afternoon';
  if (dayT < 0.9) return 'Golden Hour';
  return 'Dusk';
}

export function splash(world, x, y, strength = 1) {
  world.ripples.push({ x, y, r: 6, maxR: 46 * strength + 26, alpha: 0.75 });
  world.ripples.push({ x, y, r: 2, maxR: 26 * strength + 14, alpha: 0.9 });
  const n = Math.round(16 * strength) + 6;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7;
    const v = (60 + Math.random() * 190) * strength;
    world.droplets.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.55 + Math.random() * 0.4, r: 1.4 + Math.random() * 2.6,
    });
  }
}

export function updateWorld(world, dt, bobber) {
  world.time += dt;
  world.dayT = clamp(world.dayT + dt / DAY_SECONDS, 0, 1);
  for (const f of world.shadows) {
    // A shadow near a resting bobber turns curious and circles it — the
    // telegraph the player reads before the bite.
    const curious = bobber && Math.hypot(f.x - bobber.x, f.y - bobber.y) < 190;
    f.interest = clamp(f.interest + (curious ? dt * 0.7 : -dt * 0.4), 0, 1);
    if (f.interest > 0.45 && bobber) {
      const ang = world.time * 0.55 + f.phase;
      const tx = bobber.x + Math.cos(ang) * 74, ty = bobber.y + 16 + Math.sin(ang) * 20;
      f.dir = tx >= f.x ? 1 : -1;
      f.x = lerp(f.x, tx, dt * 0.9);
      f.y = lerp(f.y, ty, dt * 0.9);
    } else {
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(world.time * 0.7 + f.phase) * 4 * dt;
      if (Math.abs(f.x - f.homeX) > 210) f.dir *= -1;
      f.y = lerp(f.y, f.homeY + Math.sin(f.phase) * 30, dt * 0.15);
    }
    f.x = clamp(f.x, 330, VIEW.w - 40);
    f.y = clamp(f.y, VIEW.horizon + 34, VIEW.h - 46);
  }
  world.ripples = world.ripples.filter((r) => {
    r.r += dt * 62; r.alpha -= dt * 0.75;
    return r.r < r.maxR && r.alpha > 0;
  });
  world.droplets = world.droplets.filter((d) => {
    d.life -= dt; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    return d.life > 0;
  });
  if (Math.random() < dt * 1.6) { // idle fish rise rings
    const f = world.shadows[Math.floor(Math.random() * world.shadows.length)];
    world.ripples.push({ x: f.x, y: f.y - 6, r: 3, maxR: 30, alpha: 0.4 });
  }
  for (const d of world.dragonflies) {
    d.x += Math.sin(world.time * 0.9 + d.phase) * 46 * dt;
    d.y += Math.cos(world.time * 1.7 + d.phase * 2) * 26 * dt;
  }
}

export function hotspotAt(x, y) {
  let best = null;
  for (const h of HOTSPOTS) {
    const d = Math.hypot(x - h.x, (y - h.y) * 1.7);
    if (d < h.r && (!best || d < best.d)) best = { ...h, d };
  }
  return best;
}
