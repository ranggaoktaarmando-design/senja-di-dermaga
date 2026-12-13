// cast.js — aim, power sweep and projectile physics for the cast.
// Holding charges a sweeping meter; releasing launches the bobber on a
// real arc whose landing spot decides depth, hotspot and species odds.
import { ANGLER, VIEW } from './config.js';
import { clamp } from './random.js';

export function createCast() {
  return {
    phase: 'aim', // aim | charging | flying | resting
    aimX: 760, aimY: 470,
    power: 0, powerDir: 1,
    bobber: null, // {x, y, vx, vy, landed}
    trail: [],
  };
}

// Where a given power lands, so the aim guide can promise honestly.
export function landingFor(power, rodBonus = 0) {
  const reach = (330 + power * 700) * (1 + rodBonus);
  return {
    x: clamp(ANGLER.handX + reach, 380, VIEW.w - 46),
    y: clamp(VIEW.horizon + 66 + power * 238, VIEW.horizon + 58, VIEW.h - 74),
  };
}

export function depthAt(x) {
  return clamp((x - 360) / (VIEW.w - 420), 0, 1);
}

export function startCharge(cast) {
  cast.phase = 'charging';
  cast.power = 0;
  cast.powerDir = 1;
}

export function updateCharge(cast, dt) {
  cast.power += cast.powerDir * dt * 0.95;
  if (cast.power >= 1) { cast.power = 1; cast.powerDir = -1; }
  if (cast.power <= 0) { cast.power = 0; cast.powerDir = 1; }
}

export function rodTip(bend = 0, aimLift = 0) {
  // Bamboo rod from the angler's hands; bend pulls the tip down and back.
  return {
    x: ANGLER.handX + 268 - bend * 92,
    y: ANGLER.handY - 196 + bend * 128 - aimLift,
  };
}

export function launch(cast, rodBonus = 0) {
  const tip = rodTip(0.15);
  const land = landingFor(cast.power, rodBonus);
  const flight = 0.95 + cast.power * 0.45;
  cast.bobber = {
    x: tip.x, y: tip.y,
    vx: (land.x - tip.x) / flight,
    vy: (land.y - tip.y) / flight - 0.5 * 900 * flight,
    landed: false, landX: land.x, landY: land.y,
  };
  cast.trail = [];
  cast.phase = 'flying';
  return cast.bobber;
}

export function updateFlight(cast, dt) {
  const b = cast.bobber;
  if (!b || b.landed) return false;
  b.vy += 900 * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  cast.trail.push({ x: b.x, y: b.y });
  if (cast.trail.length > 26) cast.trail.shift();
  if (b.y >= b.landY && b.vy > 0) {
    b.x = b.landX; b.y = b.landY; b.landed = true;
    cast.phase = 'resting';
    return true; // splash moment
  }
  return false;
}

export function resetCast(cast) {
  cast.phase = 'aim';
  cast.power = 0;
  cast.bobber = null;
  cast.trail = [];
}
