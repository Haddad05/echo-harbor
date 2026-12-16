// Game state and rules: modes, the foghorn ping and its echoes, marking,
// combo, hull cracks, hints, scoring, stars and feat triggers. Rendering
// lives in render.js; this file never touches the canvas.

import { MODES, SCORE, PING, HINTS_PER_SCENE, SCENE_COUNT, clamp, dist } from './config.js';
import { SCENES } from './scenes.js';
import { makeTwin } from './differences.js';
import { loadRecords, saveRecords, unlockFeat, totalStars } from './feats.js';
import * as audio from './audio.js';

export function createGame() {
  return {
    screen: 'menu', // menu | play | sceneClear | gameOver | tourDone | paused
    mode: MODES[0], sceneIndex: 0, twin: null,
    score: 0, combo: 0, bestCombo: 0, cracks: 0, finds: 0, misses: 0,
    timeLeft: 0, sceneTime: 0, runTime: 0, hintsLeft: HINTS_PER_SCENE,
    pingCharges: PING.startCharges, ping: null, echoBlips: [],
    toast: null, featToast: null, particles: [], shake: 0, flash: 0,
    lastFindAt: -99, sceneMisses: 0, sceneHints: 0, scenePings: 0,
    hintRing: null, missMarks: [], gullTimer: 7, frozen: false,
  };
}

export function startRun(game, modeId) {
  game.mode = MODES.find((m) => m.id === modeId) || MODES[0];
  game.score = 0; game.combo = 0; game.bestCombo = 0; game.cracks = 0;
  game.finds = 0; game.misses = 0; game.runTime = 0;
  game.pingCharges = PING.startCharges;
  loadRecords().runs++; saveRecords();
  startScene(game, 0);
  if (game.mode.id === 'blitz') game.timeLeft = game.mode.clock;
}

export function startScene(game, index) {
  game.sceneIndex = ((index % SCENE_COUNT) + SCENE_COUNT) % SCENE_COUNT;
  game.twin = makeTwin(SCENES[game.sceneIndex]);
  game.sceneTime = 0; game.sceneMisses = 0; game.sceneHints = 0; game.scenePings = 0;
  game.hintsLeft = HINTS_PER_SCENE; game.ping = null; game.echoBlips = [];
  game.hintRing = null; game.missMarks = []; game.combo = 0;
  if (game.mode.id === 'tour') game.timeLeft = Math.max(80, game.mode.timePerScene - game.sceneIndex * 5);
  game.screen = 'play';
  if (game.mode.id === 'tour' && game.sceneIndex >= 7) award(game, 'tour-7');
}

export function remaining(game) {
  return game.twin ? game.twin.diffs.filter((d) => !d.found).length : 0;
}

function award(game, featId) {
  const feat = unlockFeat(featId);
  if (feat) game.featToast = { text: 'FEAT — ' + feat.name, until: game.runTime + 3.4 };
}

// The signature move: sound the foghorn. A ring rolls out from the landmark
// in both panels at once; every unfound difference it crosses answers with
// a glint and a compass blip. You hear where things are — then you still
// have to see them. Charges are scarce and refill as you find.
export function soundFoghorn(game) {
  if (game.screen !== 'play' || game.ping || game.pingCharges <= 0) return false;
  game.pingCharges--; game.scenePings++;
  game.score = Math.max(0, game.score + SCORE.ping);
  const lm = game.twin.left.landmark;
  game.ping = { x: lm.x, y: lm.base - 150, r: 0, crossed: new Set(), glinted: 0 };
  game.echoBlips = [];
  audio.foghorn();
  return true;
}

export function useHint(game) {
  if (game.screen !== 'play' || game.hintsLeft <= 0) return false;
  const open = game.twin.diffs.filter((d) => !d.found);
  if (!open.length) return false;
  game.hintsLeft--; game.sceneHints++;
  game.score = Math.max(0, game.score + SCORE.hint);
  const target = open[Math.floor(Math.random() * open.length)];
  game.hintRing = { x: target.x, y: target.y, until: game.runTime + 2.6 };
  audio.hintChime();
  return true;
}

// Mark a point in panel coordinates. Returns 'found' | 'miss' | 'again'.
export function markAt(game, px, py) {
  if (game.screen !== 'play') return 'again';
  const diff = game.twin.diffs.find((d) => dist(px, py, d.x, d.y) <= d.r + 8);
  if (diff && diff.found) return 'again';
  if (diff) {
    diff.found = true; diff.foundAt = game.runTime;
    game.finds++; game.combo++; game.bestCombo = Math.max(game.bestCombo, game.combo);
    const gained = SCORE.find + (game.combo - 1) * SCORE.comboStep;
    game.score += gained;
    if (game.mode.id === 'blitz') game.timeLeft += game.mode.findBonus;
    if (game.finds % PING.rechargeEvery === 0) game.pingCharges = Math.min(PING.maxCharges, game.pingCharges + 1);
    burst(game, diff.x, diff.y);
    game.toast = { text: diff.label + '  +' + gained, until: game.runTime + 2.4 };
    audio.foundBell(game.combo);
    if (game.finds === 1) award(game, 'first-find');
    if (diff.kind === 'cat') award(game, 'cat-friend');
    if (diff.kind === 'moon') award(game, 'moon-watcher');
    if (game.combo >= 4) award(game, 'combo-4');
    if (game.combo >= 8) award(game, 'combo-8');
    if (diff.glintAt && game.runTime - diff.glintAt <= 5) award(game, 'triangulate');
    if (game.mode.id === 'blitz' && game.finds >= 16) award(game, 'blitz-16');
    if (game.mode.id === 'blitz' && game.finds >= 32) award(game, 'blitz-32');
    if (game.score >= 5000) award(game, 'score-5k');
    if (game.score >= 12000) award(game, 'score-12k');
    if (remaining(game) === 0) clearScene(game);
    else if (remaining(game) === 1 && game.mode.timed && game.timeLeft < 10) award(game, 'patient');
    return 'found';
  }
  game.misses++; game.sceneMisses++; game.combo = 0;
  game.score = Math.max(0, game.score + SCORE.miss);
  game.missMarks.push({ x: px, y: py, until: game.runTime + 0.9 });
  game.shake = 0.32; game.flash = 0.25;
  audio.missThud();
  if (game.mode.cracks < 90) {
    game.cracks++;
    game.toast = { text: 'Hull crack! ' + (game.mode.cracks - game.cracks) + ' left', until: game.runTime + 2.2 };
    if (game.cracks >= game.mode.cracks) endRun(game, false);
  } else {
    game.toast = { text: 'Not there — keep drifting', until: game.runTime + 1.8 };
  }
  return 'miss';
}

function burst(game, x, y) {
  for (let i = 0; i < 26; i++) {
    const a = Math.random() * 6.283, sp = 40 + Math.random() * 130;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 34,
      life: 0, max: 0.55 + Math.random() * 0.5, r: 1.6 + Math.random() * 2.6 });
  }
}

export function starsFor(game) {
  let stars = 1;
  if (game.sceneMisses === 0) stars++;
  if (game.sceneHints === 0 && game.sceneTime < 95) stars++;
  return stars;
}

function clearScene(game) {
  const bonus = SCORE.sceneBonus
    + (game.mode.timed ? Math.floor(Math.max(0, game.timeLeft)) * SCORE.secondLeft : 0)
    + (game.sceneMisses === 0 ? SCORE.flawless : 0);
  game.score += bonus;
  game.lastBonus = bonus;
  game.lastStars = starsFor(game);
  const rec = loadRecords();
  rec.stars[game.sceneIndex] = Math.max(rec.stars[game.sceneIndex] || 0, game.lastStars);
  saveRecords();
  award(game, 'first-scene');
  if (game.sceneMisses === 0) award(game, 'flawless');
  if (game.sceneHints === 0) award(game, 'no-hint');
  if (game.scenePings === 0) award(game, 'no-ping');
  if (game.sceneTime < 45) award(game, 'speed-45');
  if (game.sceneTime < 30) award(game, 'speed-30');
  if (game.mode.cracks < 90 && game.cracks === game.mode.cracks - 1) award(game, 'comeback');
  if (totalStars() >= 21) award(game, 'stars-21');
  if (totalStars() >= 42) award(game, 'stars-42');
  audio.sceneClear();
  game.screen = 'sceneClear';
}

export function nextScene(game) {
  if (game.mode.endless) { startScene(game, game.sceneIndex + 1); return; }
  if (game.sceneIndex >= SCENE_COUNT - 1) { endRun(game, true); return; }
  startScene(game, game.sceneIndex + 1);
}

function endRun(game, won) {
  game.screen = won ? 'tourDone' : 'gameOver';
  game.won = won;
  const rec = loadRecords();
  rec.best[game.mode.id] = Math.max(rec.best[game.mode.id] || 0, game.score);
  saveRecords();
  if (won && game.mode.id === 'tour') award(game, 'tour-done');
  if (won && game.mode.id === 'zen') award(game, 'zen-done');
  if (won) audio.tourFanfare();
}

export function update(game, dt) {
  if (game.frozen) return;
  game.runTime += dt;
  game.shake = Math.max(0, game.shake - dt);
  game.flash = Math.max(0, game.flash - dt);
  game.particles = game.particles.filter((p) => {
    p.life += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt;
    return p.life < p.max;
  });
  game.missMarks = game.missMarks.filter((m) => m.until > game.runTime);
  if (game.hintRing && game.hintRing.until < game.runTime) game.hintRing = null;
  game.gullTimer -= dt;
  if (game.gullTimer < 0) { game.gullTimer = 9 + Math.random() * 14; if (game.screen === 'play') audio.gullCry(); }
  if (game.screen !== 'play') return;
  game.sceneTime += dt;
  if (game.mode.timed) {
    game.timeLeft -= dt;
    if (game.timeLeft <= 0) { game.timeLeft = 0; endRun(game, false); return; }
  }
  if (game.ping) {
    const ping = game.ping;
    ping.r += PING.speed * dt;
    for (const d of game.twin.diffs) {
      if (d.found || ping.crossed.has(d.id)) continue;
      if (dist(ping.x, ping.y, d.x, d.y) <= ping.r) {
        ping.crossed.add(d.id); ping.glinted++;
        d.glint = 1; d.glintAt = game.runTime;
        game.echoBlips.push({ angle: Math.atan2(d.y - ping.y, d.x - ping.x), at: game.runTime, id: d.id });
        audio.echoTick(ping.glinted);
      }
    }
    if (ping.glinted >= 5) award(game, 'echo-all');
    if (ping.r > 760) game.ping = null;
  }
  for (const d of game.twin.diffs) d.glint = Math.max(0, (d.glint || 0) - dt * 0.45);
}

export function timeFraction(game) {
  if (!game.mode.timed) return 1;
  const total = game.mode.id === 'blitz' ? game.mode.clock : Math.max(80, game.mode.timePerScene - game.sceneIndex * 5);
  return clamp(game.timeLeft / total, 0, 1);
}
