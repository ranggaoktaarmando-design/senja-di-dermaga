// config.js — every balance number for Senja di Dermaga in one place:
// the species table, gear ladder, hotspots, day length and sky palettes.
// Tuning the game means editing this file, never hunting through logic.

export const VIEW = { w: 1280, h: 720, horizon: 302 };
export const DAY_SECONDS = 240; // one dawn-to-dusk session, about four minutes
export const ANGLER = { x: 218, feetY: 548, handX: 258, handY: 438 };

// Species of a Sumatran lake at golden hour. `depth` is the cast distance
// (0 near the jetty, 1 far water) where the species is happiest, `window`
// is the slice of the day it feeds in, `fight` scales surge strength.
export const SPECIES = [
  { id: 'nila',    name: 'Nila',    latin: 'Oreochromis niloticus', stars: 1, kg: [0.3, 1.1],  coins: 9,   depth: 0.25, window: [0.05, 0.85], fight: 0.55, body: '#7fa6a0', belly: '#d9e6dd', fin: '#4d7a72', shape: 'deep' },
  { id: 'gurame',  name: 'Gurame',  latin: 'Osphronemus goramy',    stars: 2, kg: [0.8, 2.6],  coins: 18,  depth: 0.42, window: [0.10, 0.90], fight: 0.75, body: '#a8a06a', belly: '#ece3bd', fin: '#77683c', shape: 'deep' },
  { id: 'patin',   name: 'Patin',   latin: 'Pangasianodon hypophthalmus', stars: 2, kg: [1.2, 4.2], coins: 24, depth: 0.62, window: [0.25, 1.00], fight: 0.9, body: '#8d99ae', belly: '#e8ecf2', fin: '#5b6a82', shape: 'long', whiskers: true },
  { id: 'lele',    name: 'Lele',    latin: 'Clarias batrachus',     stars: 3, kg: [0.9, 3.4],  coins: 34,  depth: 0.5,  window: [0.62, 1.00], fight: 1.05, body: '#4c4a55', belly: '#9a95a3', fin: '#2e2c36', shape: 'long', whiskers: true },
  { id: 'gabus',   name: 'Gabus',   latin: 'Channa striata',        stars: 4, kg: [1.6, 5.8],  coins: 58,  depth: 0.74, window: [0.45, 1.00], fight: 1.35, body: '#5d7052', belly: '#cfd6b8', fin: '#3c4c34', shape: 'snake' },
  { id: 'arwana',  name: 'Arwana Emas', latin: 'Scleropages formosus', stars: 5, kg: [2.4, 6.5], coins: 150, depth: 0.92, window: [0.80, 1.00], fight: 1.6, body: '#d9a441', belly: '#ffe9b0', fin: '#b57e26', shape: 'dragon' },
];

// Visible water that matters: casting onto a hotspot improves bite speed
// and rarity, and the label tells the player why before they cast.
export const HOTSPOTS = [
  { id: 'lilies', label: 'Lily Pads',    x: 560,  y: 468, r: 92,  depth: 0.34, bonus: 1.25 },
  { id: 'log',    label: 'Sunken Log',   x: 828,  y: 512, r: 104, depth: 0.66, bonus: 1.45 },
  { id: 'deep',   label: 'Deep Water',   x: 1078, y: 402, r: 118, depth: 0.92, bonus: 1.7 },
];

// Gear that visibly changes the cast, the fight or the odds — bought with
// the day's catch, so the shop is the score made useful.
export const GEAR = [
  { id: 'rod',     name: 'Long Bamboo Rod', price: 60,  blurb: '+18% cast distance',    icon: 'rod' },
  { id: 'line',    name: 'Braided Line',    price: 55,  blurb: 'Higher tension ceiling', icon: 'line' },
  { id: 'bait',    name: 'River Shrimp Bait', price: 45, blurb: 'Rarer fish bite sooner', icon: 'bait' },
  { id: 'lantern', name: 'Jetty Lantern',   price: 70,  blurb: 'Dusk fish stay active',  icon: 'lantern' },
];

// Sky/water keyframes across the day: t 0 dawn, 0.35 morning, 0.68 golden,
// 0.88 dusk, 1 nightfall. render.js interpolates between neighbours.
export const PALETTES = [
  { t: 0.00, skyTop: '#5d7fa8', skyMid: '#c9b8a6', skyLow: '#f4c99b', sun: '#ffd9a0', waterTop: '#7d97a3', waterLow: '#33505e', hill: '#4a6070', hillFar: '#7d94a0', glow: 0.55 },
  { t: 0.35, skyTop: '#4f8fc4', skyMid: '#a8d0e4', skyLow: '#eef3da', sun: '#fff3c4', waterTop: '#6fa8b4', waterLow: '#2c5a66', hill: '#3f6b5c', hillFar: '#7aa58e', glow: 0.35 },
  { t: 0.68, skyTop: '#5a6fae', skyMid: '#e8a06a', skyLow: '#ffd98a', sun: '#ffb84d', waterTop: '#c98a5a', waterLow: '#3c4a63', hill: '#3d4a5e', hillFar: '#8a6a6e', glow: 0.95 },
  { t: 0.88, skyTop: '#2e3560', skyMid: '#9a5a78', skyLow: '#f08a4b', sun: '#ff8a3d', waterTop: '#8a5a63', waterLow: '#22283f', hill: '#232a3e', hillFar: '#5a4a63', glow: 1.0 },
  { t: 1.00, skyTop: '#141a33', skyMid: '#33355e', skyLow: '#7a4a5e', sun: '#e87a4d', waterTop: '#3c4460', waterLow: '#141a2c', hill: '#141a28', hillFar: '#2c3049', glow: 0.7 },
];

export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['#b8c4c4', '#8fd0a0', '#6ab8e8', '#c49ae8', '#ffd24d'];
