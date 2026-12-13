# Senja di Dermaga — Dusk at the Jetty

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/ranggaoktaarmando-design/senja-di-dermaga/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/ranggaoktaarmando-design/senja-di-dermaga/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200) on make.fun.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Plays offline](https://img.shields.io/badge/plays-offline%20in%20Chrome-2e7d6b)](#play)
[![No assets](https://img.shields.io/badge/assets-none%2C%20all%20code--drawn-e8933d)](#how-it-is-built)

One golden day on a Sumatran lake. You are a young angler with a bamboo rod
on a wooden jetty: cast far, read the water, fight gently, and land the
golden **arwana** before dark. The day runs dawn → dusk in about four
minutes; the sky, the light on the water and which species are feeding all
change as it goes.

![Golden-hour fight with a leaping gabus](screenshots/1-cover.jpg)

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome — it plays fully offline, with
no network requests and no build step.

## How to play

1. **Aim & cast** — hold **Space** (or mouse / touch) to charge the sweeping
   power meter, release to throw. Cast distance matters: the **Lily Pads**
   nibble fast, the **Sunken Log** hides big fish, and **Deep Water** is
   where the arwana cruises at dusk.
2. **Read the water** — fish shadows circle the bobber. Small dips are
   nibbles (lies); when the bobber *plunges* and "!" flashes, strike.
   Too early spooks the fish, too late loses the bait.
3. **Fight** — hold to reel, release to give line. Watch the tension bar
   and the rod bend: reeling into a surge screams the line red, and red
   held too long snaps it. Bigger fish surge harder and leap clear.
4. **Land & log** — every catch gets a card (species, weight, length,
   rarity stars, coin value) and a line in the day's catch log.
5. **Shop** — press **B** between casts. A longer rod casts farther,
   braided line raises the tension ceiling, river-shrimp bait draws rarer
   fish, and a jetty lantern keeps dusk species feeding.
6. **The day's worth** — at nightfall the ledger totals the catch: fish,
   weight, coins earned and best catch. Click to fish a new dawn, keeping
   your gear and purse.

Species of home waters, in rarity order: **nila, gurame, patin, lele**
(dusk feeder), **gabus** (the leaping fighter) and the legendary
**arwana emas**, only in the last golden minutes over deep water.

Controls: **Space / mouse / touch** hold-and-release · **B** shop ·
**M** mute · **Esc** close shop. Sound is a tiny WebAudio synth — cast
whoosh, bobber plip, reel clicks, catch chime — generated in code.

## How it is built

Plain static files, no library, no image or audio assets: every scene is
canvas gradients and vector shapes, every sound is synthesized.

| File | Job |
| --- | --- |
| `main.ts` | Hand-in: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Local static server for play-testing |
| `game/index.html`, `game/style.css` | Shell and stage |
| `game/src/config.js` | Balance: species, gear, hotspots, palettes |
| `game/src/random.js` | Seeded RNG for deterministic showcase states |
| `game/src/world.js` | Lake state: time of day, shadows, ripples, particles |
| `game/src/fish.js` | Species behaviour and species-accurate drawing |
| `game/src/cast.js` | Aim, power sweep, projectile and bobber physics |
| `game/src/fight.js` | Bite reading, tension/reel model, surges |
| `game/src/render.js` | Scene painter: sky, water, jetty, angler, line |
| `game/src/ui.js` | HUD, catch card, log, shop, ledger panels |
| `game/src/audio.js` | WebAudio synth effects |
| `game/src/input.js` | Keyboard, mouse and touch |
| `game/src/main.js` | Game loop, state machine, `?shot=` showcase states |
| `vendor/makefun-game.ts` | make.fun dossier library, copied unchanged from the kit |

Screenshots are real renders of the game's own code via seeded states:
`?shot=cover|cast|catch|shop&seed=7` (see `shots.json`).

## Hand-in check

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

writes `out/dossier.json` and copies `game/` and `screenshots/` beside it.
