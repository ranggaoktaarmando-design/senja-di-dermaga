// fight.js — reading the bite and fighting the fish. Small nibbles are
// lies; a committed bite plunges the bobber. In the fight, holding reels
// and raises tension, releasing gives line — surges must be read, not
// mashed through, and red tension held too long snaps the line.
import { fightStrength } from './fish.js';
import { clamp } from './random.js';

export function createBite(rng, { hotspotBonus = 1, bait = false }) {
  const wait = rng.range(2.2, 5.2) / (hotspotBonus * (bait ? 1.35 : 1));
  return {
    phase: 'waiting', // waiting | nibble | bite | missed
    timer: wait,
    nibbles: rng.int(0, 2),
    nibbleAt: rng.range(0.8, Math.max(1, wait - 0.7)),
    window: 0.85, // seconds to strike on the real bite
    dip: 0,       // bobber dip depth for the renderer
  };
}

export function updateBite(bite, dt, rng) {
  bite.dip = Math.max(0, bite.dip - dt * 3.2);
  if (bite.phase === 'waiting') {
    bite.timer -= dt;
    if (bite.nibbles > 0 && bite.timer < bite.nibbleAt) {
      bite.phase = 'nibble';
      bite.timer = 0.42;
      bite.dip = 0.45;
      return 'nibble';
    }
    if (bite.timer <= 0) {
      bite.phase = 'bite';
      bite.timer = bite.window;
      bite.dip = 1;
      return 'bite';
    }
  } else if (bite.phase === 'nibble') {
    bite.timer -= dt;
    if (bite.timer <= 0) {
      bite.nibbles -= 1;
      bite.phase = 'waiting';
      bite.timer = rng.range(0.9, 2.4);
      bite.nibbleAt = rng.range(0.4, Math.max(0.5, bite.timer - 0.5));
    }
  } else if (bite.phase === 'bite') {
    bite.timer -= dt;
    bite.dip = 1;
    if (bite.timer <= 0) {
      bite.phase = 'missed';
      return 'missed';
    }
  }
  return null;
}

// Striking during a nibble spooks the fish; striking the plunge hooks it.
export function strike(bite) {
  if (bite.phase === 'bite') return 'hooked';
  if (bite.phase === 'nibble' || bite.phase === 'waiting') return 'spooked';
  return 'nothing';
}

export function createFight(rng, catchRoll, startX, startY, lineBonus = 0) {
  return {
    catchRoll,
    strength: fightStrength(catchRoll.species, catchRoll.kg),
    distance: clamp((startX - 330) / 760, 0.25, 1), // 1 far, 0 landed
    tension: 34,
    ceiling: 100 + lineBonus * 26,
    fishX: startX, fishY: startY,
    surge: 0, surgeTimer: rng.range(0.7, 1.6),
    leap: 0, leapTimer: rng.range(1.2, 2.6),
    redTime: 0,
    outcome: null, // landed | snapped | escaped
  };
}

export function updateFight(fight, dt, reeling, rng) {
  const s = fight.strength;
  fight.surgeTimer -= dt;
  if (fight.surgeTimer <= 0) {
    fight.surge = rng.chance(0.72) ? rng.range(0.55, 1) * s : 0;
    fight.surgeTimer = rng.range(0.65, 1.5) / Math.max(0.6, s);
  }
  fight.surge = Math.max(0, fight.surge - dt * 0.85);
  fight.leapTimer -= dt;
  if (fight.leapTimer <= 0 && fight.surge > 0.35) {
    fight.leap = 1;
    fight.leapTimer = rng.range(1.6, 3.2);
  }
  fight.leap = Math.max(0, fight.leap - dt * 1.5);

  if (reeling) {
    // Reeling into a surge is how lines snap; reeling a tired fish gains.
    fight.tension += (32 + fight.surge * 74 * s) * dt;
    fight.distance -= (0.135 - fight.surge * 0.05) * dt * (fight.tension > 88 ? 0.35 : 1);
  } else {
    fight.tension -= 46 * dt;
    fight.distance += fight.surge * 0.045 * dt; // giving line costs ground
  }
  fight.tension = clamp(fight.tension, 4, fight.ceiling + 18);
  fight.distance = clamp(fight.distance, 0, 1.12);

  // The fish is drawn where the line says it is: distance maps to water.
  const targetX = 356 + fight.distance * 800;
  fight.fishX += (targetX - fight.fishX) * Math.min(1, dt * 3.2);
  fight.fishY += Math.sin(performance.now() / 380) * 9 * dt;

  if (fight.tension >= fight.ceiling) {
    fight.redTime += dt;
    if (fight.redTime > 0.55) fight.outcome = 'snapped';
  } else {
    fight.redTime = Math.max(0, fight.redTime - dt * 2);
  }
  if (fight.distance <= 0.015) fight.outcome = 'landed';
  if (fight.distance >= 1.1) fight.outcome = 'escaped';
  return fight.outcome;
}

export function tensionState(fight) {
  const r = fight.tension / fight.ceiling;
  if (r < 0.55) return { label: 'Steady', color: '#7fd08a', ratio: r };
  if (r < 0.82) return { label: 'Straining', color: '#ffb84d', ratio: r };
  return { label: 'LINE SCREAMING', color: '#ff5a4d', ratio: r };
}
