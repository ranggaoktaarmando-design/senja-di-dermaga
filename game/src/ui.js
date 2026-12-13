// ui.js — wood-and-parchment panels that stay at the screen edges and out
// of the water: HUD, catch card, catch log, shop and the end-of-day ledger.
import { GEAR, RARITY, RARITY_COLORS, VIEW } from './config.js';
import { drawFish } from './fish.js';
import { clockLabel, dayPhaseLabel } from './world.js';
import { clamp } from './random.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Trebuchet MS", Verdana, sans-serif';

export function panel(ctx, x, y, w, h, alpha = 0.94) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(10,8,20,0.45)';
  ctx.shadowBlur = 18; ctx.shadowOffsetY = 5;
  ctx.fillStyle = '#f6ead2';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(138,98,56,0.4)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.roundRect(x + 6, y + 6, w - 12, h - 12, 10); ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#3a2c1c', font = SANS, align = 'left', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function coinIcon(ctx, x, y, r = 10) {
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#b57e26'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#8a5a14';
  ctx.font = `bold ${r * 1.25}px ${SERIF}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('◉', x, y + 1);
}

export function stars(ctx, x, y, count, size = 17, align = 'left') {
  ctx.font = `${size}px ${SANS}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i++) {
    const sx = align === 'center' ? x + (i - 2) * (size + 3) : x + i * (size + 3);
    ctx.fillStyle = i < count ? RARITY_COLORS[count - 1] : 'rgba(90,70,50,0.28)';
    ctx.strokeStyle = 'rgba(90,60,20,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let p = 0; p < 10; p++) {
      const r = p % 2 === 0 ? size * 0.55 : size * 0.24;
      const a = -Math.PI / 2 + (p / 10) * Math.PI * 2;
      const px = sx + Math.cos(a) * r, py = y + Math.sin(a) * r;
      if (p === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
}

// Top-left day HUD: clock, phase, counted catch, weight and coin purse.
export function drawHud(ctx, game) {
  panel(ctx, 18, 16, 318, 104);
  text(ctx, 'SENJA DI DERMAGA', 38, 40, 19, '#6e4420', SERIF);
  text(ctx, `${clockLabel(game.world.dayT)} · ${dayPhaseLabel(game.world.dayT)}`, 38, 68, 17, '#8a6238');
  // Day progress as a sun track.
  ctx.strokeStyle = 'rgba(138,98,56,0.45)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, 96); ctx.lineTo(316, 96); ctx.stroke();
  ctx.strokeStyle = '#e8933d';
  ctx.beginPath(); ctx.moveTo(38, 96); ctx.lineTo(38 + game.world.dayT * 278, 96); ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  ctx.beginPath(); ctx.arc(38 + game.world.dayT * 278, 96, 7, 0, Math.PI * 2); ctx.fill();
  // Counted catch + purse, top-right.
  panel(ctx, VIEW.w - 336, 16, 318, 104);
  text(ctx, `🐟 ${game.caught} caught`, VIEW.w - 312, 42, 21, '#3a2c1c');
  text(ctx, `${game.totalKg.toFixed(1)} kg today`, VIEW.w - 312, 74, 17, '#8a6238');
  coinIcon(ctx, VIEW.w - 176, 56, 13);
  text(ctx, `${game.coins}`, VIEW.w - 154, 57, 27, '#8a5a14', SERIF);
  if (game.best) {
    text(ctx, `Best: ${game.best.species.name} ${game.best.kg} kg`, VIEW.w - 312, 98, 14.5, '#6e4420');
  }
}

// Right-edge catch log strip: the day's worth, always in frame.
export function drawLogStrip(ctx, game, maxRows = 5, x = VIEW.w - 280) {
  const rows = game.log.slice(-maxRows).reverse();
  if (!rows.length) return;
  const h = 44 + rows.length * 30;
  panel(ctx, x, 136, 262, h, 0.9);
  text(ctx, "TODAY'S CATCH LOG", x + 131, 158, 14.5, '#6e4420', SANS, 'center');
  rows.forEach((entry, i) => {
    const y = 188 + i * 30;
    ctx.fillStyle = RARITY_COLORS[entry.species.stars - 1];
    ctx.beginPath(); ctx.arc(x + 24, y, 6, 0, Math.PI * 2); ctx.fill();
    text(ctx, entry.species.name, x + 38, y, 16);
    text(ctx, `${entry.kg} kg`, x + 164, y, 15, '#8a6238', SANS, 'right');
    coinIcon(ctx, x + 192, y, 7.5);
    text(ctx, `${entry.coins}`, x + 246, y, 15, '#8a5a14', SANS, 'right');
  });
}

export function drawPowerMeter(ctx, power, label = 'CAST POWER') {
  const x = 440, y = VIEW.h - 76, w = 400, h = 24;
  panel(ctx, x - 16, y - 34, w + 32, 92, 0.92);
  text(ctx, label, 640, y - 16, 15, '#6e4420', SANS, 'center');
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#7fd08a'); g.addColorStop(0.62, '#ffd24d'); g.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = 'rgba(90,70,50,0.22)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.fill();
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(12, power * w), h, 9); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 9); ctx.stroke();
  text(ctx, power > 0.82 ? 'DEEP WATER!' : power > 0.52 ? 'Sunken Log range' : power > 0.25 ? 'Lily Pads range' : 'Near the jetty',
    640, y + h + 15, 14.5, '#8a6238', SANS, 'center');
}

export function drawTension(ctx, fight, state) {
  const x = 415, y = VIEW.h - 82, w = 450, h = 26;
  panel(ctx, x - 16, y - 38, w + 32, 104, 0.94);
  text(ctx, `TENSION — ${state.label}`, 640, y - 19, 16.5, state.color === '#7fd08a' ? '#4a7a3a' : '#a03a24', SANS, 'center');
  ctx.fillStyle = 'rgba(90,70,50,0.22)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  // Sweet zone shading: reel hard here, ease off past it.
  ctx.fillStyle = 'rgba(127,208,138,0.4)';
  ctx.fillRect(x + w * 0.18, y, w * 0.4, h);
  ctx.fillStyle = state.color;
  ctx.beginPath(); ctx.roundRect(x, y, clamp(state.ratio, 0, 1) * w, h, 10); ctx.fill();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.stroke();
  text(ctx, fight.surge > 0.35 ? 'IT SURGES — RELEASE!' : 'HOLD to reel · RELEASE to give line',
    640, y + h + 16, 15, fight.surge > 0.35 ? '#c0392b' : '#8a6238', SANS, 'center');
}

export function drawBanner(ctx, str, sub = '', y = 168, color = '#fff6e8') {
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,30,0.65)';
  ctx.shadowBlur = 14; ctx.shadowOffsetY = 3;
  text(ctx, str, 640, y, 46, color, SERIF, 'center');
  if (sub) text(ctx, sub, 640, y + 40, 20, '#ffe9c4', SANS, 'center');
  ctx.restore();
}

export function drawHint(ctx, str) {
  ctx.save();
  ctx.fillStyle = 'rgba(24,20,34,0.62)';
  ctx.beginPath(); ctx.roundRect(640 - 330, VIEW.h - 46, 660, 34, 17); ctx.fill();
  text(ctx, str, 640, VIEW.h - 29, 16.5, '#fff2dc', SANS, 'center');
  ctx.restore();
}

// The catch card: species portrait, weight, rarity and coin value — the
// moment the counted catch becomes the day's worth.
export function drawCatchCard(ctx, game, entry, time, isBest) {
  const x = 742, y = 150, w = 470, h = 392;
  panel(ctx, x, y, w, h, 0.97);
  const sp = entry.species;
  text(ctx, isBest ? '★ NEW BEST CATCH ★' : 'CAUGHT!', x + w / 2, y + 38, 25, isBest ? '#b57e26' : '#6e4420', SERIF, 'center');
  // Portrait water.
  const g = ctx.createLinearGradient(0, y + 58, 0, y + 222);
  g.addColorStop(0, '#c98a5a'); g.addColorStop(1, '#33505e');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x + 26, y + 58, w - 52, 164, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(138,98,56,0.6)'; ctx.lineWidth = 2; ctx.stroke();
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = `rgba(255,214,140,${0.25 + (i % 4) * 0.12})`;
    ctx.fillRect(x + 60 + ((i * 83) % 360), y + 72 + (i % 6) * 22, 26, 2.4);
  }
  drawFish(ctx, sp, x + w / 2, y + 142, 128, time, { wagAmp: 0.8 });
  if (sp.stars >= 4) { // sparkle for the rare ones
    for (let i = 0; i < 10; i++) {
      const sx = x + 60 + ((i * 97 + Math.floor(time * 2) * 31) % 360);
      const sy = y + 76 + ((i * 53) % 130);
      ctx.fillStyle = 'rgba(255,226,130,0.95)';
      ctx.beginPath();
      ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 2.4, sy - 2.4); ctx.lineTo(sx + 8, sy);
      ctx.lineTo(sx + 2.4, sy + 2.4); ctx.lineTo(sx, sy + 8); ctx.lineTo(sx - 2.4, sy + 2.4);
      ctx.lineTo(sx - 8, sy); ctx.lineTo(sx - 2.4, sy - 2.4);
      ctx.closePath(); ctx.fill();
    }
  }
  text(ctx, sp.name, x + w / 2, y + 252, 34, '#3a2c1c', SERIF, 'center');
  text(ctx, sp.latin, x + w / 2, y + 280, 16, '#8a6238', SERIF, 'center', 'italic');
  stars(ctx, x + w / 2, y + 308, sp.stars, 19, 'center');
  text(ctx, RARITY[sp.stars - 1].toUpperCase(), x + w / 2, y + 334, 15, RARITY_COLORS[sp.stars - 1], SANS, 'center');
  text(ctx, `${entry.kg} kg · ${entry.cm} cm`, x + 92, y + 362, 20, '#3a2c1c', SANS, 'center');
  coinIcon(ctx, x + w - 148, y + 362, 12);
  text(ctx, `+${entry.coins} coins`, x + w - 76, y + 362, 20, '#8a5a14', SANS, 'center');
}

// Shop + ledger share one panel layout; returns clickable gear rows.
export function drawShop(ctx, game, time) {
  const x = 596, y = 128, w = 640, h = 470;
  panel(ctx, x, y, w, h, 0.97);
  text(ctx, 'JETTY SHOP', x + w / 2, y + 40, 28, '#6e4420', SERIF, 'center');
  text(ctx, 'Gear that changes the cast, the fight and the odds', x + w / 2, y + 70, 16, '#8a6238', SANS, 'center');
  const rows = [];
  GEAR.forEach((gear, i) => {
    const ry = y + 96 + i * 76;
    const owned = game.gear.has(gear.id);
    const afford = game.coins >= gear.price;
    ctx.fillStyle = owned ? 'rgba(127,208,138,0.24)' : 'rgba(138,98,56,0.10)';
    ctx.beginPath(); ctx.roundRect(x + 26, ry, w - 52, 64, 11); ctx.fill();
    ctx.strokeStyle = owned ? '#5d9a68' : 'rgba(138,98,56,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    drawGearIcon(ctx, gear.icon, x + 66, ry + 32);
    text(ctx, gear.name, x + 108, ry + 21, 20);
    text(ctx, gear.blurb, x + 108, ry + 45, 15.5, '#8a6238');
    if (owned) {
      text(ctx, '✓ OWNED', x + w - 104, ry + 32, 19, '#4a7a3a', SANS, 'center');
    } else {
      coinIcon(ctx, x + w - 150, ry + 32, 11);
      text(ctx, `${gear.price}`, x + w - 92, ry + 32, 22, afford ? '#8a5a14' : '#b0a090', SERIF, 'center');
      text(ctx, afford ? 'click to buy' : 'need more coins', x + w - 92, ry + 52, 12.5, '#a08a6a', SANS, 'center');
    }
    rows.push({ gear, x: x + 26, y: ry, w: w - 52, h: 64 });
  });
  coinIcon(ctx, x + 52, y + h - 34, 12);
  text(ctx, `Purse: ${game.coins} coins`, x + 74, y + h - 33, 19, '#8a5a14');
  text(ctx, 'B / Esc to close', x + w - 40, y + h - 33, 15, '#8a6238', SANS, 'right');
  return rows;
}

function drawGearIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#6e4420'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  if (icon === 'rod') {
    ctx.beginPath(); ctx.moveTo(-20, 20); ctx.quadraticCurveTo(2, -8, 24, -24); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,68,32,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(24, -24); ctx.quadraticCurveTo(26, 0, 18, 16); ctx.stroke();
    ctx.fillStyle = '#e84a3a';
    ctx.beginPath(); ctx.arc(18, 18, 4.6, 0, Math.PI * 2); ctx.fill();
  } else if (icon === 'line') {
    ctx.beginPath(); ctx.arc(0, 0, 19, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 11, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -13); ctx.quadraticCurveTo(30, -4, 24, 18); ctx.stroke();
  } else if (icon === 'bait') {
    ctx.strokeStyle = '#c96a4a';
    ctx.beginPath(); ctx.arc(-2, 2, 17, Math.PI * 0.7, Math.PI * 2.15); ctx.stroke();
    ctx.beginPath(); ctx.arc(-2, 2, 10, Math.PI * 0.8, Math.PI * 2.1); ctx.stroke();
    ctx.fillStyle = '#333a44';
    ctx.beginPath(); ctx.arc(15, -12, 3.4, 0, Math.PI * 2); ctx.fill();
  } else { // lantern
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
    g.addColorStop(0, 'rgba(255,196,96,0.85)'); g.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = g; ctx.fillRect(-30, -30, 60, 60);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7a4a22'; ctx.lineWidth = 2.6;
    ctx.strokeRect(-11, -17, 22, 34);
  }
  ctx.restore();
}

// End-of-day ledger: what the day was worth, beside the full catch list.
export function drawLedger(ctx, game, title = 'THE DAY\'S WORTH') {
  const x = 58, y = 128, w = 492, h = 470;
  panel(ctx, x, y, w, h, 0.97);
  text(ctx, title, x + w / 2, y + 42, 27, '#6e4420', SERIF, 'center');
  const lines = [
    ['Fish caught', `${game.caught}`],
    ['Total weight', `${game.totalKg.toFixed(1)} kg`],
    ['Coins earned', `${game.earned}`],
    ['Best catch', game.best ? `${game.best.species.name} · ${game.best.kg} kg` : '—'],
  ];
  lines.forEach(([label, value], i) => {
    const ly = y + 92 + i * 40;
    text(ctx, label, x + 40, ly, 18, '#8a6238');
    text(ctx, value, x + w - 40, ly, 20, '#3a2c1c', SANS, 'right');
    ctx.strokeStyle = 'rgba(138,98,56,0.3)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + 40, ly + 19); ctx.lineTo(x + w - 40, ly + 19); ctx.stroke();
  });
  text(ctx, 'CATCH LOG', x + w / 2, y + 272, 16, '#6e4420', SANS, 'center');
  const rows = game.log.slice(-6).reverse();
  if (!rows.length) text(ctx, 'The lake kept its secrets today.', x + w / 2, y + 306, 16, '#8a6238', SERIF, 'center', 'italic');
  rows.forEach((entry, i) => {
    const ly = y + 300 + i * 27;
    ctx.fillStyle = RARITY_COLORS[entry.species.stars - 1];
    ctx.beginPath(); ctx.arc(x + 48, ly, 5.5, 0, Math.PI * 2); ctx.fill();
    text(ctx, entry.species.name, x + 64, ly, 16.5);
    text(ctx, `${entry.kg} kg`, x + w - 128, ly, 15.5, '#8a6238', SANS, 'right');
    coinIcon(ctx, x + w - 98, ly, 7.5);
    text(ctx, `${entry.coins}`, x + w - 40, ly, 15.5, '#8a5a14', SANS, 'right');
  });
}

export function drawTitle(ctx, game, time) {
  ctx.save();
  ctx.shadowColor = 'rgba(20,14,30,0.7)';
  ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
  text(ctx, 'Senja di Dermaga', 640, 150, 72, '#fff6e8', SERIF, 'center');
  text(ctx, 'D U S K   A T   T H E   J E T T Y', 640, 202, 21, '#ffd98a', SANS, 'center');
  ctx.shadowBlur = 8;
  text(ctx, 'One golden day on a Sumatran lake. Cast far, read the water,', 640, 252, 20, '#fff2dc', SANS, 'center');
  text(ctx, 'fight gently — and land the golden arwana before dark.', 640, 280, 20, '#fff2dc', SANS, 'center');
  const pulse = 0.75 + Math.sin(time * 3.2) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to cast your first line', 640, 640, 23, '#ffffff', SANS, 'center');
  ctx.globalAlpha = 1;
  text(ctx, 'Hold = charge / reel · Release = cast / give line · B = shop · M = mute', 640, 676, 16, '#ffe9c4', SANS, 'center');
  ctx.restore();
}
