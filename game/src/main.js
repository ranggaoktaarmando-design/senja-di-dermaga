// main.js — game loop and state machine for Senja di Dermaga:
// title → aim → charge → cast → read the bite → fight → catch card →
// shop → end-of-day ledger. ?shot=cover|cast|catch|shop freezes seeded
// showcase states so screenshots are real renders of this same code.
import { HOTSPOTS, VIEW } from './config.js';
import { createCast, depthAt, landingFor, launch, resetCast, startCharge, updateCharge, updateFlight } from './cast.js';
import { createBite, createFight, strike, tensionState, updateBite, updateFight } from './fight.js';
import { pickSpecies, rollCatch, speciesById } from './fish.js';
import { createInput, consumeFrame } from './input.js';
import { makeRng, clamp } from './random.js';
import { drawScene } from './render.js';
import { createWorld, hotspotAt, splash, updateWorld } from './world.js';
import { sfx, toggleMute, unlockAudio } from './audio.js';
import {
  drawBanner, drawCatchCard, drawHint, drawHud, drawLedger, drawLogStrip,
  drawPowerMeter, drawShop, drawTension, drawTitle, panel,
} from './ui.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const rng = makeRng(Number(params.get('seed')) || 7);
const input = createInput(canvas);

const game = {
  state: 'title', // title aim charging flying waiting fight caught shop dayend
  world: createWorld(rng),
  cast: createCast(),
  bite: null,
  fight: null,
  pendingCatch: null,
  lastCatch: null,
  lastCatchBest: false,
  caught: 0,
  totalKg: 0,
  coins: 0,
  earned: 0,
  log: [],
  best: null,
  gear: new Set(),
  banner: '',
  bannerSub: '',
  bannerTimer: 0,
  messageTimer: 0,
  shopRows: [],
  reelClick: 0,
  frozen: false,
  shot: params.get('shot'),
};

const rodBonus = () => (game.gear.has('rod') ? 0.18 : 0);
const say = (str) => { if (statusEl) statusEl.textContent = str; };
function banner(str, sub = '', seconds = 1.6) {
  game.banner = str; game.bannerSub = sub; game.bannerTimer = seconds;
}

function beginCast() {
  resetCast(game.cast);
  game.bite = null;
  game.fight = null;
  game.state = 'aim';
  say('Aim with the mouse. Hold Space to charge your cast, release to throw.');
}

function landBobber() {
  const b = game.cast.bobber;
  splash(game.world, b.x, b.y, 0.8);
  sfx.plip();
  const spot = hotspotAt(b.x, b.y);
  game.bite = createBite(rng, {
    hotspotBonus: spot ? spot.bonus : 1,
    bait: game.gear.has('bait'),
  });
  game.state = 'waiting';
  banner(spot ? spot.label : 'Open water',
    spot ? 'Something is already circling…' : 'Watch the bobber. Small dips lie.', 1.4);
  say('Bobber down. Wait for the plunge, then strike.');
}

function hookFish() {
  const b = game.cast.bobber;
  const spot = hotspotAt(b.x, b.y);
  const species = pickSpecies(rng, {
    depth: depthAt(b.x),
    dayT: game.world.dayT,
    hotspotBonus: spot ? spot.bonus : 1,
    bait: game.gear.has('bait'),
    lantern: game.gear.has('lantern'),
  });
  game.pendingCatch = rollCatch(rng, species);
  game.fight = createFight(rng, game.pendingCatch, b.x, b.y + 18, game.gear.has('line') ? 1 : 0);
  game.state = 'fight';
  splash(game.world, b.x, b.y, 1.5);
  sfx.bite(); sfx.splash();
  banner(`${species.name} on!`, 'Hold to reel — release when it surges', 1.5);
  say(`Hooked a ${species.name}. Hold to reel, release on surges.`);
}

function landFish() {
  const entry = game.pendingCatch;
  game.caught += 1;
  game.totalKg += entry.kg;
  game.coins += entry.coins;
  game.earned += entry.coins;
  game.log.push(entry);
  game.lastCatchBest = !game.best || entry.kg > game.best.kg;
  if (game.lastCatchBest) game.best = entry;
  game.lastCatch = entry;
  game.fight = null;
  game.state = 'caught';
  game.messageTimer = 0.45;
  splash(game.world, 372, 548, 1.3);
  sfx.catch(entry.species.stars); sfx.coin();
  say(`Caught a ${entry.species.name}, ${entry.kg} kilograms, worth ${entry.coins} coins.`);
}

function loseFish(reason) {
  game.fight = null;
  game.pendingCatch = null;
  banner(reason === 'snapped' ? 'The line snaps!' : 'It shakes free…',
    reason === 'snapped' ? 'Ease off when the tension screams' : 'Keep gentle pressure on', 1.8);
  sfx.snap();
  say(reason === 'snapped' ? 'The line snapped.' : 'The fish escaped.');
  game.state = 'aim';
  resetCast(game.cast);
}

function endDay() {
  game.state = 'dayend';
  game.fight = null;
  say(`Day over. ${game.caught} fish, ${game.earned} coins earned.`);
}

function newDay() {
  game.world.dayT = 0.04;
  game.caught = 0; game.totalKg = 0; game.earned = 0;
  game.log = []; game.best = null; game.lastCatch = null;
  beginCast();
  banner('A new dawn', 'The lake is glass. Cast well.', 1.8);
}

function update(dt, frame) {
  if (frame.pressedKeys.has('KeyM')) banner(toggleMute() ? 'Sound off' : 'Sound on', '', 0.9);
  if (input.justPressed || frame.pressedKeys.size) unlockAudio();
  game.bannerTimer = Math.max(0, game.bannerTimer - dt);
  game.messageTimer = Math.max(0, game.messageTimer - dt);

  const bobber = game.cast.bobber?.landed ? game.cast.bobber : null;
  updateWorld(game.world, game.state === 'title' ? dt * 0.25 : dt, bobber);
  if (game.world.dayT >= 1 && ['aim', 'waiting', 'caught'].includes(game.state)) endDay();

  switch (game.state) {
    case 'title':
      if (frame.justPressed) { beginCast(); }
      break;
    case 'aim':
      game.cast.aimX = input.pointer.x;
      if (frame.pressedKeys.has('KeyB')) { game.state = 'shop'; break; }
      if (frame.justPressed) { startCharge(game.cast); game.state = 'charging'; }
      break;
    case 'charging':
      updateCharge(game.cast, dt);
      if (!input.held) {
        launch(game.cast, rodBonus());
        game.state = 'flying';
        sfx.cast();
      }
      break;
    case 'flying':
      if (updateFlight(game.cast, dt)) landBobber();
      break;
    case 'waiting': {
      const event = updateBite(game.bite, dt, rng);
      if (event === 'nibble') { sfx.nibble(); splash(game.world, bobber.x, bobber.y, 0.35); }
      if (event === 'bite') { splash(game.world, bobber.x, bobber.y, 0.9); }
      if (event === 'missed') {
        banner('Too slow — bait gone', 'Strike the moment it plunges', 1.6);
        beginCast();
        break;
      }
      if (frame.justPressed) {
        const result = strike(game.bite);
        if (result === 'hooked') hookFish();
        else if (result === 'spooked') {
          banner('Spooked!', 'That dip was only a nibble — wait for the plunge', 1.7);
          splash(game.world, bobber.x, bobber.y, 0.7);
          beginCast();
        }
      }
      break;
    }
    case 'fight': {
      const before = game.fight.leap;
      const outcome = updateFight(game.fight, dt, input.held, rng);
      if (input.held) {
        game.reelClick -= dt;
        if (game.reelClick <= 0) { sfx.reel(); game.reelClick = 0.09; }
      }
      if (game.fight.leap > 0.9 && before <= 0.9) {
        splash(game.world, game.fight.fishX, game.fight.fishY + 10, 1.6);
        sfx.splash();
      }
      if (outcome === 'landed') landFish();
      else if (outcome) loseFish(outcome);
      break;
    }
    case 'caught':
      if (frame.justPressed && game.messageTimer <= 0) {
        if (game.world.dayT >= 1) endDay(); else beginCast();
      }
      break;
    case 'shop':
      if (frame.pressedKeys.has('KeyB') || frame.pressedKeys.has('Escape')) { game.state = 'aim'; break; }
      if (frame.justPressed) {
        const row = game.shopRows.find((r) =>
          input.pointer.x >= r.x && input.pointer.x <= r.x + r.w &&
          input.pointer.y >= r.y && input.pointer.y <= r.y + r.h);
        if (row && !game.gear.has(row.gear.id)) {
          if (game.coins >= row.gear.price) {
            game.coins -= row.gear.price;
            game.gear.add(row.gear.id);
            sfx.buy();
            banner(row.gear.name, row.gear.blurb, 1.4);
          } else {
            banner('Not enough coins', 'The lake provides — cast again', 1.3);
          }
        }
      }
      break;
    case 'dayend':
      if (frame.justPressed && game.messageTimer <= 0) newDay();
      break;
  }
}

function hotspotLabels() {
  ctx.save();
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const notes = { lilies: 'fast nibbles', log: 'big fish hide here', deep: 'arwana at dusk' };
  for (const h of HOTSPOTS) {
    const label = `${h.label} · ${notes[h.id]}`;
    const w = ctx.measureText(label).width + 26;
    ctx.fillStyle = 'rgba(24,20,34,0.58)';
    ctx.beginPath(); ctx.roundRect(h.x - w / 2, h.y - h.r * 0.52 - 17, w, 32, 16); ctx.fill();
    ctx.fillStyle = '#ffe9c4';
    ctx.fillText(label, h.x, h.y - h.r * 0.52);
  }
  ctx.restore();
}

function draw() {
  const { world } = game;
  const scene = {
    bend: 0.08,
    lantern: game.gear.has('lantern') || world.dayT > 0.86,
    lineTarget: null,
    sag: 30,
  };
  if (game.state === 'charging') scene.bend = 0.32 + game.cast.power * 0.2;
  if (game.state === 'flying' && game.cast.bobber) {
    scene.bobber = game.cast.bobber;
    scene.trail = game.cast.trail;
    scene.lineTarget = { x: game.cast.bobber.x, y: game.cast.bobber.y - 16 };
    scene.sag = 12;
  }
  if (['waiting', 'caught', 'shop', 'dayend'].includes(game.state) && game.cast.bobber?.landed) {
    scene.bobber = game.cast.bobber;
    scene.bobberDip = game.bite ? game.bite.dip : 0;
    scene.lineTarget = { x: game.cast.bobber.x, y: game.cast.bobber.y - 18 };
    scene.sag = 44;
    scene.bend = 0.16;
  }
  if (game.state === 'fight' && game.fight) {
    const f = game.fight;
    const state = tensionState(f);
    scene.bend = clamp(0.35 + state.ratio * 0.62, 0, 1);
    scene.sag = clamp(16 - state.ratio * 20, -4, 16);
    scene.lineColor = state.ratio > 0.82 ? 'rgba(255,120,100,0.98)' : 'rgba(255,250,235,0.96)';
    scene.lineWidth = 1.6 + state.ratio * 1.1;
    scene.fightFish = {
      species: f.catchRoll.species,
      x: f.fishX, y: f.fishY,
      size: 42 + f.catchRoll.kg * 9.5,
      leap: f.leap, flip: true,
    };
  }
  drawScene(ctx, world, scene);

  if (game.state === 'title') {
    drawTitle(ctx, game, world.time);
    return;
  }
  drawHud(ctx, game);
  if (game.state !== 'shop' && game.state !== 'dayend' && game.state !== 'caught') {
    drawLogStrip(ctx, game);
  }
  if (['aim', 'charging', 'flying'].includes(game.state)) hotspotLabels();

  if (game.state === 'aim') {
    // Landing preview ring follows the pointer's promise.
    const px = clamp(input.pointer.x, 380, VIEW.w - 46);
    const py = clamp(input.pointer.y, VIEW.horizon + 58, VIEW.h - 74);
    ctx.strokeStyle = 'rgba(255,246,232,0.85)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.ellipse(px, py, 44, 15, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    drawHint(ctx, 'HOLD Space / mouse to charge · release to cast · B = shop');
  }
  if (game.state === 'charging' || (game.shot === 'cast' && game.state === 'flying')) {
    drawPowerMeter(ctx, game.cast.power);
    if (game.state === 'charging') {
      const land = landingFor(game.cast.power, rodBonus());
      ctx.strokeStyle = 'rgba(255,210,77,0.95)';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(land.x, land.y, 40, 14, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
  if (game.state === 'waiting' && game.bite) {
    if (game.bite.phase === 'bite') {
      const b = game.cast.bobber;
      ctx.save();
      ctx.shadowColor = 'rgba(20,14,30,0.7)'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#ffd24d';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', b.x, b.y - 58);
      ctx.restore();
      drawBanner(ctx, 'STRIKE!', '', 150, '#ffd24d');
    } else if (game.bite.phase === 'nibble') {
      drawHint(ctx, 'A nibble… not yet. Wait for the plunge.');
    } else {
      drawHint(ctx, 'Watch the bobber — strike only when it plunges under');
    }
  }
  if (game.state === 'fight' && game.fight) {
    drawTension(ctx, game.fight, tensionState(game.fight));
  }
  if (game.state === 'caught' && game.lastCatch) {
    drawLogStrip(ctx, game, 5, 18);
    drawCatchCard(ctx, game, game.lastCatch, world.time, game.lastCatchBest);
    drawHint(ctx, 'Click or press Space to cast again · the day is still golden');
  }
  if (game.state === 'shop') {
    drawLedger(ctx, game, 'SO FAR TODAY');
    game.shopRows = drawShop(ctx, game, world.time);
  }
  if (game.state === 'dayend') {
    drawLedger(ctx, game);
    game.shopRows = drawShop(ctx, game, world.time);
    drawHint(ctx, 'Night falls on the jetty — click to fish a new dawn (gear & purse kept)');
  }
  if (game.bannerTimer > 0 && game.banner) {
    drawBanner(ctx, game.banner, game.bannerSub, game.state === 'fight' ? 158 : 178);
  }
}

// ---- Seeded showcase states for screenshots (real renders, frozen) ----
function seedLog(entries) {
  game.log = entries.map(([id, kg, coins]) => ({
    species: speciesById(id), kg, cm: Math.round(18 + kg * 11), coins,
  }));
  game.caught = game.log.length;
  game.totalKg = game.log.reduce((a, e) => a + e.kg, 0);
  game.best = game.log.reduce((a, e) => (!a || e.kg > a.kg ? e : a), null);
}
function applyShot(name) {
  game.frozen = true;
  game.world.time = 12.4;
  if (name === 'cover') {
    game.world.dayT = 0.82;
    seedLog([['nila', 0.9, 11], ['gurame', 2.1, 21], ['patin', 3.2, 27], ['lele', 2.6, 39], ['gurame', 1.7, 17], ['patin', 2.8, 24], ['lele', 3.1, 44]]);
    game.coins = 184; game.earned = 183;
    game.gear = new Set(['rod', 'lantern']);
    const entry = { species: speciesById('gabus'), kg: 4.6, cm: 69, coins: 66 };
    game.pendingCatch = entry;
    game.fight = createFight(rng, entry, 848, 496, 1);
    Object.assign(game.fight, { tension: 88, surge: 0.72, leap: 0.58, distance: 0.58, fishX: 848, fishY: 496 });
    game.state = 'fight';
    banner('GABUS ON!', 'Release when it surges!', 99);
  } else if (name === 'cast') {
    game.world.dayT = 0.07;
    seedLog([['nila', 0.8, 10], ['gurame', 1.9, 19]]);
    game.coins = 36; game.earned = 29;
    game.cast.power = 0.68;
    game.cast.phase = 'flying';
    game.cast.bobber = { x: 806, y: 296, vx: 0, vy: 0, landed: false, landX: 980, landY: 512 };
    game.cast.trail = Array.from({ length: 24 }, (_, i) => {
      const t = i / 23;
      return { x: 512 + t * 294, y: 252 - Math.sin(t * Math.PI) * 96 + t * 44 };
    });
    game.state = 'flying';
    banner('Dawn cast', 'Far water holds bigger fish', 99);
  } else if (name === 'catch') {
    game.world.dayT = 0.86;
    seedLog([['nila', 0.9, 11], ['gurame', 2.1, 21], ['patin', 3.4, 29], ['lele', 2.7, 40], ['gabus', 4.2, 61], ['lele', 3.0, 43], ['patin', 2.9, 25]]);
    const entry = { species: speciesById('arwana'), kg: 5.9, cm: 83, coins: 214 };
    game.log.push(entry);
    game.caught = 8;
    game.totalKg += entry.kg;
    game.best = entry;
    game.coins = 398; game.earned = 444;
    game.gear = new Set(['rod', 'line', 'bait', 'lantern']);
    game.lastCatch = entry;
    game.lastCatchBest = true;
    game.cast.bobber = { x: 452, y: 552, landed: true };
    game.cast.phase = 'resting';
    game.state = 'caught';
  } else if (name === 'shop') {
    game.world.dayT = 0.95;
    seedLog([['gurame', 2.2, 22], ['patin', 3.6, 31], ['lele', 2.8, 41], ['gabus', 4.6, 66], ['patin', 3.1, 27], ['arwana', 5.9, 214], ['lele', 3.3, 47], ['gabus', 3.9, 55], ['gurame', 1.8, 18], ['nila', 1.0, 12], ['patin', 2.7, 23]]);
    game.coins = 262; game.earned = 556;
    game.gear = new Set(['rod', 'bait', 'lantern']);
    game.cast.bobber = { x: 560, y: 566, landed: true };
    game.cast.phase = 'resting';
    game.state = 'dayend';
  }
}
if (game.shot) applyShot(game.shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const frameInput = consumeFrame(input);
  frameInput.justPressed = frameInput.justPressed || input.justPressed;
  if (!game.frozen) update(dt, frameInput);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
