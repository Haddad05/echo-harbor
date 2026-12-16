# ECHO HARBOR

[![make.fun competition](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Haddad05/echo-harbor/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/Haddad05/echo-harbor/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

**Two harbors. Eight lies. One foghorn.**

ECHO HARBOR is a spot-the-difference game set on a lantern-lit coast. The
harbor on the left is real; the echo on the right hides **8 differences** —
a window gone dark, a cat slipped away, a sail stripe repainted, the moon
in the wrong phase. Click either panel to mark one. Gold rings seal every
find on both panels, and the counter up top always says how many remain:
`FOUND 3/8 · 5 TO FIND`.

## The signature move: the foghorn ping

Press **SPACE** (or the PING button) and the landmark sounds its foghorn.
A ring rolls out across both panels at once, and every hidden difference
it crosses answers with a **glint** — while the **echo compass** in the
center column remembers the bearing of each answer. You hear where things
are; you still have to see them yourself. Ping charges are scarce (start
with 3, earn one back every two finds) and each ping costs score, so the
horn is a decision, not a crutch.

## Content

- **14 harbors** — Lantern Quay to The Last Lighthouse — each with its own
  palette and landmark: lighthouse, clock tower, harbor crane, pagoda,
  ferris wheel, windmill, observatory, bell bridge.
- **112 differences** across **17 kinds of lie**: windows, roofs, awnings,
  stall signs, market goods, sails, flags, boat lanterns, harbor lamps,
  crates, barrels, the dock cat, buoys, flower pots, string bulbs, the
  landmark, the moon. Every set is spread across the panel and fair.
- **3 modes**: Harbor Tour (14 harbors, three hull cracks end the run),
  Foghorn Blitz (one 120-second clock, +6s per find), Zen Drift (no clock,
  no cracks).
- **24 feats**, 42 harbor stars, keeper medals, best scores per mode —
  records persist in localStorage.
- Combo scoring, hint rings (H), miss cracks with screen shake, pause,
  restart, mute — full keyboard + mouse play.
- **Procedural everything**: canvas-painted harbors (sky, phased moon,
  skyline, stalls, boats on reflective water, drifting fog), WebAudio
  foghorn, echo ticks, find bells, gull cries and water. No assets, no
  network, no build step.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome. Controls: click to mark,
**SPACE** foghorn ping, **H** hint, **P** pause, **M** mute, **R** restart
harbor, **ESC** menu, **1/2/3** pick a mode.

Self-test (plays the real rules headlessly, reports in the page title):
open `game/index.html?test=1`. Screenshot poses: `?shot=cover|menu|ping|win`.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/src/config.js` — board geometry, modes, scoring, seeded RNG
- `game/src/scenes.js` — the 14 harbors: palettes, landmarks, seeds
- `game/src/differences.js` — scene graph growth + the 8 fair mutations
- `game/src/harbor-painter.js` — procedural painting of one harbor panel
- `game/src/engine.js` — rules: ping echoes, marking, combo, stars, feats
- `game/src/render.js` — frame, HUD, compass, overlays, buttons
- `game/src/audio.js` — procedural foghorn, bells, gulls, water
- `game/src/feats.js` — 24 feats and persistent records
- `game/src/main.js` — boot, input, screenshot poses, self-test

Built for the make.fun bounty
[Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400).
MIT licensed — see [LICENSE](LICENSE).
