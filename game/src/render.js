// Drawing the whole frame: header counter, the twin harbor panels with
// their gold markers, the echo compass in the center column, footer
// controls, and the menu / clear / end overlays. Buttons register their
// rectangles here so main.js can route clicks without duplicating layout.

import { VIEW, PANEL, PANEL_X, CENTER_X, MODES, DIFFS_PER_SCENE } from './config.js';
import { SCENES, LANDMARK_NAMES } from './scenes.js';
import { paintHarbor } from './harbor-painter.js';
import { remaining, timeFraction } from './engine.js';
import { loadRecords, totalStars, medalFor, FEATS } from './feats.js';

export const buttons = [];
const INK = '#f4ead2', DIM = '#b8c4dc', GOLD = '#ffc46b', TEAL = '#3ec8a8', RED = '#ff7a6b';
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, str, x, y, font, color, align = 'left') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function button(ctx, id, x, y, w, h, label, sub, enabled = true, accent = GOLD) {
  buttons.push({ id, x, y, w, h, enabled });
  ctx.save(); ctx.globalAlpha = enabled ? 1 : 0.38;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(16,26,48,0.88)'; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 1.8; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), '700 17px ' + SANS, INK, 'center');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 14, '12.5px ' + SANS, DIM, 'center');
  ctx.restore();
}

export function draw(ctx, game, t, mouse) {
  buttons.length = 0;
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  bg.addColorStop(0, '#0a1428'); bg.addColorStop(1, '#060b18');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const shakeX = game.shake > 0 ? Math.sin(t * 70) * game.shake * 14 : 0;
  ctx.save(); ctx.translate(shakeX, 0);
  if (game.twin) drawPanels(ctx, game, t, mouse);
  ctx.restore();
  drawHeader(ctx, game, t);
  drawCenterColumn(ctx, game, t);
  drawFooter(ctx, game, t);
  if (game.flash > 0) { ctx.fillStyle = `rgba(255,80,60,${game.flash * 0.35})`; ctx.fillRect(0, 0, VIEW.w, VIEW.h); }
  if (game.screen === 'menu') drawMenu(ctx, game, t);
  if (game.screen === 'sceneClear') drawSceneClear(ctx, game, t);
  if (game.screen === 'gameOver' || game.screen === 'tourDone') drawEnd(ctx, game, t);
  if (game.screen === 'paused') drawPaused(ctx, game);
  drawToasts(ctx, game);
  if (mouse.inside && game.screen === 'play') drawCursor(ctx, mouse);
}

function drawPanels(ctx, game, t, mouse) {
  const graphs = [game.twin.left, game.twin.right];
  graphs.forEach((graph, side) => {
    const x = PANEL_X[side];
    ctx.save();
    rr(ctx, x - 3, PANEL.y - 3, PANEL.w + 6, PANEL.h + 6, 16);
    ctx.fillStyle = '#1a2a4a'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,196,107,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); rr(ctx, x, PANEL.y, PANEL.w, PANEL.h, 13); ctx.clip();
    ctx.translate(x, PANEL.y);
    paintHarbor(ctx, graph, t);
    drawPanelOverlays(ctx, game, t, side);
    ctx.restore();
    text(ctx, side === 0 ? 'THE HARBOR' : 'THE ECHO', x + 16, PANEL.y + 20, '700 13px ' + SANS, 'rgba(244,234,210,0.92)');
  });
}

function drawPanelOverlays(ctx, game, t, side) {
  // Foghorn ring rolling out from the landmark.
  if (game.ping) {
    const p = game.ping;
    for (const [r, a, w] of [[p.r, 0.85, 3.4], [p.r - 26, 0.4, 2.2], [p.r - 52, 0.2, 1.6]]) {
      if (r <= 0) continue;
      ctx.strokeStyle = `rgba(140,230,255,${a})`; ctx.lineWidth = w;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(190,240,255,0.95)';
    ctx.beginPath(); ctx.arc(p.x, p.y, 4.4, 0, 6.29); ctx.fill();
  }
  // Echo glints where the ring crossed a difference.
  for (const d of game.twin.diffs) {
    if (d.found || !d.glint) continue;
    const a = Math.min(1, d.glint) * (0.55 + 0.45 * Math.sin(t * 9));
    ctx.save(); ctx.globalAlpha = a;
    ctx.strokeStyle = '#8ce6ff'; ctx.lineWidth = 3.2;
    ctx.shadowColor = 'rgba(120,220,255,0.95)'; ctx.shadowBlur = 10;
    const r = 17 + (1 - d.glint) * 14;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.29); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const ang = i * Math.PI / 2 + t * 2;
      ctx.beginPath();
      ctx.moveTo(d.x + Math.cos(ang) * (r + 3), d.y + Math.sin(ang) * (r + 3));
      ctx.lineTo(d.x + Math.cos(ang) * (r + 10), d.y + Math.sin(ang) * (r + 10));
      ctx.stroke();
    }
    ctx.restore();
  }
  // Hint ring.
  if (game.hintRing) {
    const pulse = 30 + Math.sin(t * 7) * 7;
    ctx.strokeStyle = 'rgba(255,158,207,0.95)'; ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 26;
    ctx.beginPath(); ctx.arc(game.hintRing.x, game.hintRing.y, pulse, 0, 6.29); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Found markers: gold rings with a check, on BOTH panels.
  for (const d of game.twin.diffs) {
    if (!d.found) continue;
    const pop = Math.min(1, (game.runTime - (d.foundAt || 0)) * 4);
    const r = 24 * (0.6 + 0.4 * pop) + Math.sin(t * 3 + d.id) * 1.2;
    ctx.save();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3.6;
    ctx.shadowColor = 'rgba(255,180,60,0.9)'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.29); ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(d.x + r * 0.72, d.y - r * 0.72, 9, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x + r * 0.72 - 4.4, d.y - r * 0.72);
    ctx.lineTo(d.x + r * 0.72 - 1, d.y - r * 0.72 + 3.6);
    ctx.lineTo(d.x + r * 0.72 + 4.8, d.y - r * 0.72 - 3.8);
    ctx.stroke();
    ctx.restore();
  }
  // Miss marks.
  for (const m of game.missMarks) {
    ctx.strokeStyle = 'rgba(255,110,90,0.95)'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(m.x - 9, m.y - 9); ctx.lineTo(m.x + 9, m.y + 9);
    ctx.moveTo(m.x + 9, m.y - 9); ctx.lineTo(m.x - 9, m.y + 9);
    ctx.stroke();
  }
  // Particles (drawn on the panel where the find happened is unknowable
  // after the fact, so they bloom on both — a shared celebration).
  for (const p of game.particles) {
    ctx.globalAlpha = 1 - p.life / p.max;
    ctx.fillStyle = GOLD;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  void side;
}

function drawHeader(ctx, game, t) {
  const scene = SCENES[game.sceneIndex];
  text(ctx, 'ECHO HARBOR', 24, 30, '700 27px ' + SERIF, GOLD);
  text(ctx, `${scene.name} · harbor ${game.sceneIndex + 1} of 14 · ping from ${LANDMARK_NAMES[scene.landmark]}`,
    24, 60, '14.5px ' + SANS, DIM);
  const found = DIFFS_PER_SCENE - remaining(game);
  const label = game.twin ? `FOUND ${found}/${DIFFS_PER_SCENE} · ${remaining(game)} TO FIND` : '';
  rr(ctx, CENTER_X - 196, 12, 392, 52, 14);
  ctx.fillStyle = 'rgba(16,26,48,0.92)'; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, label, CENTER_X, 39, '800 27px ' + SANS, INK, 'center');
  // Difference pips under the counter.
  for (let i = 0; i < DIFFS_PER_SCENE; i++) {
    ctx.fillStyle = i < found ? GOLD : 'rgba(184,196,220,0.35)';
    ctx.beginPath(); ctx.arc(CENTER_X - 70 + i * 20, 78, 6, 0, 6.29); ctx.fill();
  }
  text(ctx, 'SCORE ' + game.score.toLocaleString('en-US'), VIEW.w - 24, 28, '800 24px ' + SANS, INK, 'right');
  const combo = game.combo > 1 ? `COMBO x${game.combo}` : game.mode.name;
  text(ctx, combo, VIEW.w - 24, 58, '700 15px ' + SANS, game.combo > 1 ? TEAL : DIM, 'right');
  // Timer bar.
  if (game.mode.timed && game.screen !== 'menu') {
    const frac = timeFraction(game), w = 392;
    rr(ctx, CENTER_X - w / 2, 86, w, 7, 3.5);
    ctx.fillStyle = 'rgba(184,196,220,0.25)'; ctx.fill();
    rr(ctx, CENTER_X - w / 2, 86, w * frac, 7, 3.5);
    ctx.fillStyle = frac < 0.22 ? (Math.sin(t * 8) > 0 ? RED : '#ffb36b') : TEAL; ctx.fill();
    text(ctx, 'TIME ' + Math.ceil(Math.max(0, game.timeLeft)) + 's', VIEW.w - 190, 28, '800 24px ' + SANS, frac < 0.22 ? RED : INK, 'right');
  }
}

function drawCenterColumn(ctx, game, t) {
  const x = CENTER_X;
  // Echo compass: blips point from the landmark toward each glinted diff.
  const cy = 252;
  ctx.save();
  ctx.beginPath(); ctx.arc(x, cy, 33, 0, 6.29);
  ctx.fillStyle = 'rgba(10,20,40,0.92)'; ctx.fill();
  ctx.strokeStyle = 'rgba(140,230,255,0.7)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(140,230,255,0.25)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, cy, 21, 0, 6.29); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 33, cy); ctx.lineTo(x + 33, cy);
  ctx.moveTo(x, cy - 33); ctx.lineTo(x, cy + 33); ctx.stroke();
  text(ctx, 'N', x, cy - 42, '700 12px ' + SANS, DIM, 'center');
  if (game.ping) { // sweep hand while the ring rolls
    const a = (game.ping.r / 760) * 6.283 - 1.571;
    ctx.strokeStyle = 'rgba(140,230,255,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + Math.cos(a) * 31, cy + Math.sin(a) * 31); ctx.stroke();
  }
  for (const blip of game.echoBlips) {
    const age = game.runTime - blip.at;
    ctx.globalAlpha = Math.max(0.25, 1 - age * 0.12);
    ctx.fillStyle = '#8ce6ff';
    ctx.beginPath(); ctx.arc(x + Math.cos(blip.angle) * 26, cy + Math.sin(blip.angle) * 26, 4.4, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(x, cy, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();
  text(ctx, 'ECHO', x, cy + 52, '700 12px ' + SANS, DIM, 'center');
  text(ctx, 'COMPASS', x, cy + 68, '700 12px ' + SANS, DIM, 'center');

  if (game.screen === 'play') {
    button(ctx, 'ping', x - 34, 356, 68, 86, 'PING', 'SPACE', game.pingCharges > 0 && !game.ping, '#8ce6ff');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < game.pingCharges ? '#8ce6ff' : 'rgba(184,196,220,0.3)';
      ctx.beginPath(); ctx.arc(x - 24 + i * 12, 458, 4.4, 0, 6.29); ctx.fill();
    }
    button(ctx, 'hint', x - 34, 478, 68, 64, 'HINT', game.hintsLeft + ' left · H', game.hintsLeft > 0, '#ff9ecf');
  }
  void t;
}

function drawFooter(ctx, game) {
  const y = 662;
  if (game.screen === 'play' || game.screen === 'paused') {
    // Hull cracks.
    text(ctx, 'HULL', 24, y + 16, '700 13px ' + SANS, DIM);
    const maxCracks = game.mode.cracks < 90 ? game.mode.cracks : 0;
    for (let i = 0; i < maxCracks; i++) {
      ctx.save(); ctx.translate(78 + i * 34, y + 16);
      ctx.fillStyle = i < game.cracks ? RED : TEAL;
      ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(13, -6); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
      if (i < game.cracks) {
        ctx.strokeStyle = '#2a0f0c'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(1, 0); ctx.lineTo(-3, 8); ctx.stroke();
      }
      ctx.restore();
    }
    text(ctx, 'Click either panel to mark. SPACE sounds the foghorn.',
      24, y + 52, '15px ' + SANS, DIM);
    text(ctx, 'H hint · P pause · M mute · R restart harbor · ESC menu', 24, y + 80, '13.5px ' + SANS, 'rgba(184,196,220,0.75)');
    button(ctx, 'pause', VIEW.w - 300, y, 88, 52, 'PAUSE', 'P');
    button(ctx, 'restart', VIEW.w - 200, y, 88, 52, 'RESTART', 'R');
    button(ctx, 'menu', VIEW.w - 100, y, 76, 52, 'MENU', 'ESC');
    const rec = loadRecords();
    text(ctx, `Best ${game.mode.name}: ${(rec.best[game.mode.id] || 0).toLocaleString('en-US')} · Stars ${totalStars()}/42`,
      VIEW.w - 24, y + 78, '13.5px ' + SANS, DIM, 'right');
  }
}

function drawToasts(ctx, game) {
  if (game.toast && game.toast.until > game.runTime && game.screen === 'play') {
    ctx.font = '700 19px ' + SANS;
    const w = ctx.measureText(game.toast.text).width + 44;
    rr(ctx, CENTER_X - w / 2, 690, w, 40, 12);
    ctx.fillStyle = 'rgba(10,20,40,0.9)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke();
    text(ctx, game.toast.text, CENTER_X, 711, '700 19px ' + SANS, INK, 'center');
  }
  if (game.featToast && game.featToast.until > game.runTime) {
    rr(ctx, VIEW.w - 330, 96, 306, 40, 12);
    ctx.fillStyle = 'rgba(46,32,10,0.92)'; ctx.fill();
    ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, '★ ' + game.featToast.text, VIEW.w - 177, 117, '700 16px ' + SANS, GOLD, 'center');
  }
}

function drawCursor(ctx, mouse) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,150,0.95)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 15, 0, 6.29); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(mouse.x - 22, mouse.y); ctx.lineTo(mouse.x - 8, mouse.y);
  ctx.moveTo(mouse.x + 8, mouse.y); ctx.lineTo(mouse.x + 22, mouse.y);
  ctx.moveTo(mouse.x, mouse.y - 22); ctx.lineTo(mouse.x, mouse.y - 8);
  ctx.moveTo(mouse.x, mouse.y + 8); ctx.lineTo(mouse.x, mouse.y + 22);
  ctx.stroke();
  ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 2.2, 0, 6.29); ctx.fill();
  ctx.restore();
}

function overlay(ctx, w, h) {
  ctx.fillStyle = 'rgba(5,9,20,0.62)'; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const x = CENTER_X - w / 2, y = VIEW.h / 2 - h / 2;
  rr(ctx, x, y, w, h, 22);
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(20,34,64,0.97)'); g.addColorStop(1, 'rgba(10,18,38,0.97)');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2.2; ctx.stroke();
  return { x, y, w, h };
}

function drawMenu(ctx, game, t) {
  const rec = loadRecords();
  const { x, y, w } = overlay(ctx, 860, 624);
  text(ctx, 'ECHO HARBOR', CENTER_X, y + 62, '700 64px ' + SERIF, GOLD, 'center');
  text(ctx, 'Two harbors. Eight lies. One foghorn.', CENTER_X, y + 108, 'italic 21px ' + SERIF, INK, 'center');
  text(ctx, 'The echo harbor on the right hides 8 differences. Click either panel to mark one.',
    CENTER_X, y + 142, '15.5px ' + SANS, DIM, 'center');
  text(ctx, 'Sound the foghorn and the ring glints as it crosses each hidden difference —',
    CENTER_X, y + 166, '15.5px ' + SANS, DIM, 'center');
  text(ctx, 'the compass remembers the bearings. You still have to see them yourself.',
    CENTER_X, y + 190, '15.5px ' + SANS, DIM, 'center');
  MODES.forEach((mode, i) => {
    const bx = x + 42 + i * 268;
    buttons.push({ id: 'mode:' + mode.id, x: bx, y: y + 222, w: 244, h: 118, enabled: true });
    rr(ctx, bx, y + 222, 244, 118, 14);
    ctx.fillStyle = 'rgba(16,26,48,0.88)'; ctx.fill();
    ctx.strokeStyle = [GOLD, '#8ce6ff', TEAL][i]; ctx.lineWidth = 1.8; ctx.stroke();
    text(ctx, mode.name, bx + 122, y + 248, '700 19px ' + SANS, INK, 'center');
    const words = mode.blurb.split(' ');
    let line = '', ly = y + 280;
    ctx.font = '13.5px ' + SANS;
    for (const word of words) {
      if (ctx.measureText(line + word).width > 216) {
        text(ctx, line.trim(), bx + 122, ly, '13.5px ' + SANS, DIM, 'center'); ly += 19; line = '';
      }
      line += word + ' ';
    }
    text(ctx, line.trim(), bx + 122, ly, '13.5px ' + SANS, DIM, 'center');
    text(ctx, 'press ' + mode.key, bx + 122, y + 324, '700 12px ' + SANS, 'rgba(184,196,220,0.8)', 'center');
    if (rec.best[mode.id]) text(ctx, 'best ' + rec.best[mode.id].toLocaleString('en-US'), bx + 122, y + 356, '13px ' + SANS, GOLD, 'center');
  });
  text(ctx, '14 harbors · 112 differences · 17 kinds of lie · 3 modes · 24 feats',
    CENTER_X, y + 392, '700 16px ' + SANS, INK, 'center');
  // Harbor strip with stars.
  SCENES.forEach((scene, i) => {
    const sx = x + 52 + i * 55.4;
    ctx.fillStyle = scene.sky[1]; rr(ctx, sx, y + 420, 46, 54, 8); ctx.fill();
    ctx.fillStyle = scene.accent; ctx.beginPath(); ctx.arc(sx + 23, y + 438, 8, 0, 6.29); ctx.fill();
    const stars = rec.stars[i] || 0;
    text(ctx, '★'.repeat(stars) + '☆'.repeat(3 - stars), sx + 23, y + 462, '11px ' + SANS, GOLD, 'center');
    text(ctx, String(i + 1), sx + 23, y + 490, '700 12px ' + SANS, DIM, 'center');
  });
  const featCount = Object.keys(rec.feats).length;
  text(ctx, `Stars ${totalStars()}/42 · Feats ${featCount}/${FEATS.length} · Runs ${rec.runs}`,
    CENTER_X, y + 528, '15px ' + SANS, DIM, 'center');
  text(ctx, 'SPACE foghorn ping · H hint · P pause · M mute — mouse and keyboard, no network, all sound procedural',
    CENTER_X, y + 560, '13.5px ' + SANS, 'rgba(184,196,220,0.8)', 'center');
  void w; void t;
}

function drawSceneClear(ctx, game, t) {
  const { y } = overlay(ctx, 560, 420);
  const scene = SCENES[game.sceneIndex];
  text(ctx, 'HARBOR CLEARED', CENTER_X, y + 58, '700 40px ' + SERIF, GOLD, 'center');
  text(ctx, scene.name + ' — all 8 differences found', CENTER_X, y + 98, '16px ' + SANS, DIM, 'center');
  for (let i = 0; i < 3; i++) {
    const filled = i < (game.lastStars || 1);
    const pop = 1 + Math.max(0, Math.sin(Math.min(1, t) * 3 - i)) * 0.06;
    text(ctx, filled ? '★' : '☆', CENTER_X - 64 + i * 64, y + 152, `${Math.round(54 * pop)}px ${SANS}`, filled ? GOLD : 'rgba(184,196,220,0.4)', 'center');
  }
  text(ctx, `Scene bonus +${(game.lastBonus || 0).toLocaleString('en-US')} · Score ${game.score.toLocaleString('en-US')}`,
    CENTER_X, y + 206, '700 18px ' + SANS, INK, 'center');
  text(ctx, `Time ${Math.round(game.sceneTime)}s · Misses ${game.sceneMisses} · Hints ${game.sceneHints} · Pings ${game.scenePings} · Best combo x${game.bestCombo}`,
    CENTER_X, y + 238, '14.5px ' + SANS, DIM, 'center');
  const last = !game.mode.endless && game.sceneIndex >= SCENES.length - 1;
  button(ctx, 'next', CENTER_X - 150, y + 272, 300, 62, last ? 'FINISH THE TOUR' : 'NEXT HARBOR →', 'ENTER');
  button(ctx, 'menu', CENTER_X - 150, y + 346, 300, 48, 'MENU', 'ESC');
}

function drawEnd(ctx, game) {
  const { y } = overlay(ctx, 620, 470);
  const won = game.screen === 'tourDone';
  text(ctx, won ? 'THE COAST IS YOURS' : 'THE FOG WINS', CENTER_X, y + 62, '700 42px ' + SERIF, won ? GOLD : RED, 'center');
  text(ctx, won ? 'Every harbor echoes true again, keeper.' : 'The harbor keeps its secrets — this time.',
    CENTER_X, y + 104, '16px ' + SANS, DIM, 'center');
  text(ctx, game.score.toLocaleString('en-US'), CENTER_X, y + 162, '800 58px ' + SANS, INK, 'center');
  text(ctx, medalFor(game.score, game.mode.id) + ' · ' + game.mode.name, CENTER_X, y + 204, '700 17px ' + SANS, GOLD, 'center');
  text(ctx, `Found ${game.finds} · Misses ${game.misses} · Best combo x${game.bestCombo} · Harbors reached ${game.sceneIndex + 1}/14`,
    CENTER_X, y + 240, '15px ' + SANS, DIM, 'center');
  text(ctx, `Stars ${totalStars()}/42 · Feats ${Object.keys(loadRecords().feats).length}/${FEATS.length}`,
    CENTER_X, y + 268, '15px ' + SANS, DIM, 'center');
  button(ctx, 'again', CENTER_X - 150, y + 300, 300, 60, 'PLAY AGAIN', 'ENTER');
  button(ctx, 'menu', CENTER_X - 150, y + 372, 300, 50, 'MENU', 'ESC');
}

function drawPaused(ctx) {
  const { y } = overlay(ctx, 440, 300);
  text(ctx, 'PAUSED', CENTER_X, y + 66, '700 40px ' + SERIF, GOLD, 'center');
  text(ctx, 'The fog waits for no one. Well — just this once.', CENTER_X, y + 108, '14.5px ' + SANS, DIM, 'center');
  button(ctx, 'resume', CENTER_X - 130, y + 140, 260, 56, 'RESUME', 'P');
  button(ctx, 'menu', CENTER_X - 130, y + 208, 260, 50, 'MENU', 'ESC');
}
