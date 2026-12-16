// Boot, input routing, the animation loop, deterministic screenshot poses
// (?shot=cover|menu|ping|win) and a headless self-test (?test=1) that plays
// the real marking/ping code paths and reports into the page title.

import { VIEW, PANEL, PANEL_X } from './config.js';
import { SCENES } from './scenes.js';
import { makeTwin, DIFF_KINDS } from './differences.js';
import { createGame, startRun, startScene, markAt, soundFoghorn, useHint, nextScene, update, remaining } from './engine.js';
import { draw, buttons } from './render.js';
import { FEATS } from './feats.js';
import * as audio from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const game = createGame();
const mouse = { x: -99, y: -99, inside: false };
const params = new URLSearchParams(location.search);

// A menu backdrop harbor so the first frame is already a postcard.
startScene(game, 0);
game.screen = 'menu';

function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (VIEW.w / rect.width),
    y: (event.clientY - rect.top) * (VIEW.h / rect.height),
  };
}
canvas.addEventListener('pointermove', (event) => {
  const p = toCanvas(event); mouse.x = p.x; mouse.y = p.y; mouse.inside = true;
});
canvas.addEventListener('pointerleave', () => { mouse.inside = false; });
canvas.addEventListener('pointerdown', (event) => {
  audio.ensureAudio();
  const p = toCanvas(event);
  const hit = [...buttons].reverse().find((b) => b.enabled
    && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { pressButton(hit.id); return; }
  if (game.screen !== 'play') return;
  for (const x of PANEL_X) {
    if (p.x >= x && p.x <= x + PANEL.w && p.y >= PANEL.y && p.y <= PANEL.y + PANEL.h) {
      markAt(game, p.x - x, p.y - PANEL.y);
      return;
    }
  }
});

function pressButton(id) {
  audio.uiClick();
  if (id.startsWith('mode:')) startRun(game, id.slice(5));
  else if (id === 'ping') soundFoghorn(game);
  else if (id === 'hint') useHint(game);
  else if (id === 'pause') { if (game.screen === 'play') game.screen = 'paused'; }
  else if (id === 'resume') game.screen = 'play';
  else if (id === 'restart') startScene(game, game.sceneIndex);
  else if (id === 'next') nextScene(game);
  else if (id === 'again') startRun(game, game.mode.id);
  else if (id === 'menu') { startScene(game, game.sceneIndex); game.screen = 'menu'; }
}

window.addEventListener('keydown', (event) => {
  audio.ensureAudio();
  const key = event.key.toLowerCase();
  if (key === ' ') { event.preventDefault(); if (game.screen === 'play') soundFoghorn(game); }
  else if (key === 'h') useHint(game);
  else if (key === 'm') audio.setMuted(!audio.isMuted());
  else if (key === 'p') {
    if (game.screen === 'play') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'play';
  } else if (key === 'r' && (game.screen === 'play' || game.screen === 'paused')) startScene(game, game.sceneIndex);
  else if (key === 'escape') { startScene(game, game.sceneIndex); game.screen = 'menu'; }
  else if (key === 'enter') {
    if (game.screen === 'sceneClear') nextScene(game);
    else if (game.screen === 'gameOver' || game.screen === 'tourDone') startRun(game, game.mode.id);
    else if (game.screen === 'menu') startRun(game, 'tour');
  } else if (game.screen === 'menu' && ['1', '2', '3'].includes(key)) {
    startRun(game, ['tour', 'blitz', 'zen'][Number(key) - 1]);
  }
});

// --- Deterministic poses for the dossier screenshots -----------------------
function poseForShot(name) {
  game.frozen = true;
  if (name === 'menu') {
    startScene(game, 0); game.screen = 'menu'; game.runTime = 40;
  } else if (name === 'cover') {
    startRun(game, 'tour'); startScene(game, 0);
    game.score = 1450; game.combo = 3; game.timeLeft = 96; game.runTime = 64;
    game.twin.diffs.slice(0, 3).forEach((d, i) => { d.found = true; d.foundAt = 60 + i; });
    game.finds = 3; game.pingCharges = 2;
    soundFoghorn(game); game.ping.r = 318;
    game.twin.diffs.forEach((d) => {
      if (!d.found && Math.hypot(d.x - game.ping.x, d.y - game.ping.y) <= game.ping.r) {
        d.glint = 0.95; game.echoBlips.push({ angle: Math.atan2(d.y - game.ping.y, d.x - game.ping.x), at: 63.6, id: d.id });
      }
    });
    game.toast = { text: 'Echo glinting — 5 still hidden', until: 999 };
  } else if (name === 'ping') {
    startRun(game, 'blitz'); startScene(game, 4);
    game.score = 2380; game.combo = 5; game.timeLeft = 71; game.runTime = 88;
    game.twin.diffs.slice(0, 5).forEach((d, i) => { d.found = true; d.foundAt = 80 + i; });
    game.finds = 5; game.pingCharges = 3;
    soundFoghorn(game); game.ping.r = 430;
    game.twin.diffs.forEach((d) => {
      if (!d.found) {
        d.glint = 0.9;
        game.echoBlips.push({ angle: Math.atan2(d.y - game.ping.y, d.x - game.ping.x), at: 87.4, id: d.id });
      }
    });
    game.hintRing = null;
    game.toast = { text: 'Triangulate the glints — 3 to find', until: 999 };
  } else if (name === 'win') {
    startRun(game, 'tour'); startScene(game, 0);
    game.runTime = 52; game.sceneTime = 47; game.timeLeft = 103; game.score = 2210; game.bestCombo = 8;
    game.twin.diffs.forEach((d, i) => { d.found = true; d.foundAt = 44 + i; });
    game.finds = 8; game.lastStars = 3; game.lastBonus = 556;
    game.screen = 'sceneClear';
  }
  draw(ctx, game, 12.5, mouse);
}

// --- Self-test: play the real rules headlessly ------------------------------
function runSelfTest() {
  const results = [];
  const check = (name, ok) => results.push((ok ? 'PASS ' : 'FAIL ') + name);
  check('14 scenes', SCENES.length === 14);
  check('24 feats', FEATS.length === 24);
  check('17 diff kinds', DIFF_KINDS.length === 17);
  let totalDiffs = 0;
  for (const scene of SCENES) {
    const twin = makeTwin(scene);
    totalDiffs += twin.diffs.length;
    if (twin.diffs.length !== 8) check('8 diffs in ' + scene.name, false);
    const spread = twin.diffs.every((a) => twin.diffs.every((b) => a === b || Math.hypot(a.x - b.x, a.y - b.y) >= 60));
    if (!spread) check('spread in ' + scene.name, false);
    if (JSON.stringify(twin.left.items) === JSON.stringify(twin.right.items)
      && twin.left.moon.phase === twin.right.moon.phase
      && twin.left.landmark.flag === twin.right.landmark.flag) check('twin differs in ' + scene.name, false);
  }
  check('112 differences total', totalDiffs === 112);
  const g = createGame();
  startRun(g, 'tour');
  check('tour starts in play', g.screen === 'play' && remaining(g) === 8);
  check('foghorn sounds', soundFoghorn(g) === true && g.pingCharges === 2);
  for (let i = 0; i < 200 && g.ping; i++) update(g, 0.05);
  check('ping ring finishes', g.ping === null);
  check('echo blips recorded', g.echoBlips.length >= 5);
  const first = g.twin.diffs[0];
  check('mark finds', markAt(g, first.x, first.y) === 'found' && remaining(g) === 7);
  check('re-mark is harmless', markAt(g, first.x, first.y) === 'again');
  const scoreBefore = g.score;
  check('miss costs', markAt(g, 4, 540) === 'miss' && g.score < scoreBefore && g.cracks === 1);
  check('hint works', useHint(g) === true && g.hintsLeft === 2);
  for (const d of g.twin.diffs) if (!d.found) markAt(g, d.x, d.y);
  check('scene clears', g.screen === 'sceneClear' && g.lastStars >= 1);
  nextScene(g);
  check('next harbor loads', g.screen === 'play' && g.sceneIndex === 1 && remaining(g) === 8);
  const blitz = createGame(); startRun(blitz, 'blitz');
  const d0 = blitz.twin.diffs[0]; const t0 = blitz.timeLeft;
  markAt(blitz, d0.x, d0.y);
  check('blitz find buys time', blitz.timeLeft > t0);
  const zen = createGame(); startRun(zen, 'zen');
  markAt(zen, 4, 540); markAt(zen, 4, 540); markAt(zen, 4, 540); markAt(zen, 4, 540);
  check('zen never cracks out', zen.screen === 'play');
  const failed = results.filter((r) => r.startsWith('FAIL'));
  document.title = failed.length ? 'TEST FAIL ' + failed.join('; ') : 'TEST PASS ' + results.length + ' checks';
  window.__echoHarborTest = results;
  return results;
}

if (params.has('test')) runSelfTest();
if (params.has('shot')) {
  poseForShot(params.get('shot'));
} else {
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(game, dt);
    draw(ctx, game, now / 1000, mouse);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
window.__echoHarbor = { game, startRun, markAt, soundFoghorn };
