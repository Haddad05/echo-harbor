// Painting one harbor panel from its scene graph. Everything is procedural
// canvas: gradient sky, twinkling stars, a phased moon, layered hills, the
// landmark, a lit skyline, market stalls, boats on reflective water, string
// lights, dock clutter and one cat. The same graph always paints the same
// harbor, so the only differences on screen are the eight that count.

import { PANEL, rng } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function glow(ctx, x, y, r, color, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); ctx.restore();
}

export function paintHarbor(ctx, graph, t) {
  const s = graph.scene;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, PANEL.w, PANEL.h); ctx.clip();

  // Sky, stars, moon, clouds.
  const sky = ctx.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, s.sky[0]); sky.addColorStop(0.55, s.sky[1]); sky.addColorStop(1, s.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, PANEL.w, PANEL.h);
  for (const st of graph.stars) {
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 0.9 + st.tw));
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const m = graph.moon;
  glow(ctx, m.x, m.y, m.r * 3.2, '#ffeec2', 0.35);
  ctx.fillStyle = '#fdf3d0';
  if (m.phase > 0) {
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, Math.PI * 0.5, Math.PI * 1.5);
    ctx.quadraticCurveTo(m.x + m.r * (0.7 - m.phase * 1.6), m.y, m.x, m.y + m.r);
    ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(214,190,140,0.5)';
    ctx.beginPath(); ctx.arc(m.x - 7, m.y - 4, 4.6, 0, 6.29); ctx.arc(m.x + 6, m.y + 8, 3.4, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.055)';
  for (const c of graph.clouds) {
    const cx = ((c.x + t * c.drift) % (PANEL.w + 220)) - 110;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(cx + i * c.w * 0.22, c.y + (i % 2) * 6, c.w * 0.3, 13, 0, 0, 6.29); ctx.fill(); }
  }
  // Gulls.
  ctx.strokeStyle = 'rgba(20,26,44,0.75)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const gl of graph.gulls) {
    const flap = Math.sin(t * 5 + gl.ph) * 3.4, gx = gl.x + Math.sin(t * 0.4 + gl.ph) * 8;
    ctx.beginPath();
    ctx.moveTo(gx - gl.s, gl.y + flap); ctx.quadraticCurveTo(gx - gl.s * 0.4, gl.y - 3, gx, gl.y);
    ctx.quadraticCurveTo(gx + gl.s * 0.4, gl.y - 3, gx + gl.s, gl.y + flap); ctx.stroke();
  }

  // Hills and landmark silhouette.
  ctx.fillStyle = s.hill; ctx.globalAlpha = 0.75;
  ctx.beginPath(); ctx.moveTo(0, 392);
  const hr = rng(s.seed + 5);
  for (let x = 0; x <= PANEL.w; x += 58) ctx.lineTo(x, 300 + hr() * 74);
  ctx.lineTo(PANEL.w, 392); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  // Skyline of buildings with lit windows.
  for (const it of graph.items) if (it.kind === 'building') paintBuilding(ctx, it, t);

  paintLandmark(ctx, graph, t);

  // Quay plaza: cobbled ground the stalls and lamps stand on.
  const plaza = ctx.createLinearGradient(0, 388, 0, 494);
  plaza.addColorStop(0, '#4a3428'); plaza.addColorStop(1, '#2c1f1c');
  ctx.fillStyle = plaza; ctx.fillRect(0, 388, PANEL.w, 106);
  ctx.strokeStyle = 'rgba(255,220,170,0.13)'; ctx.lineWidth = 1.4;
  for (let row = 0; row < 4; row++) {
    for (let x = (row % 2) * 22; x < PANEL.w; x += 44) {
      ctx.beginPath(); ctx.ellipse(x + 22, 402 + row * 24, 21, 7.5, 0, 0, 6.29); ctx.stroke();
    }
  }
  // Puddles catching the lantern light.
  for (const [px, pw] of [[120, 74], [330, 92], [492, 66]]) {
    const pg = ctx.createRadialGradient(px, 462, 0, px, 462, pw / 2);
    pg.addColorStop(0, 'rgba(255,205,130,0.20)'); pg.addColorStop(1, 'rgba(255,205,130,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(px, 462, pw / 2, 9, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = '#3a2c22'; ctx.fillRect(0, 388, PANEL.w, 12);
  ctx.fillStyle = '#57402c'; ctx.fillRect(0, 388, PANEL.w, 3);
  const sea = ctx.createLinearGradient(0, 492, 0, PANEL.h);
  sea.addColorStop(0, s.sea); sea.addColorStop(1, '#060d1e');
  ctx.fillStyle = sea; ctx.fillRect(0, 492, PANEL.w, PANEL.h - 492);
  ctx.fillStyle = '#4a3626'; ctx.fillRect(0, 470, PANEL.w, 24);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1;
  for (let x = 6; x < PANEL.w; x += 34) { ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x - 4, 494); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(0, 470, PANEL.w, 2);

  for (const it of graph.items) {
    if (it.kind === 'stall') paintStall(ctx, it);
    if (it.kind === 'lamp') paintLamp(ctx, it, t);
    if (it.kind === 'crates') paintCrates(ctx, it);
    if (it.kind === 'barrels') paintBarrels(ctx, it);
    if (it.kind === 'pots') paintPots(ctx, it);
    if (it.kind === 'cat' && it.present) paintCat(ctx, it, t);
  }
  paintStrings(ctx, graph, t);
  for (const it of graph.items) {
    if (it.kind === 'boat') paintBoat(ctx, it, t);
    if (it.kind === 'buoy') paintBuoy(ctx, it, t);
  }
  paintReflections(ctx, graph, t);

  // Fog drifting low over the water: the harbor's signature weather.
  for (let i = 0; i < 3; i++) {
    const fy = 500 + i * 16, fx = ((t * (7 + i * 4) + i * 260) % (PANEL.w + 360)) - 180;
    const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 190);
    fg.addColorStop(0, 'rgba(220,235,255,0.13)'); fg.addColorStop(1, 'rgba(220,235,255,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(fx, fy, 190, 22, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function paintBuilding(ctx, b, t) {
  ctx.fillStyle = b.wall; ctx.fillRect(b.x, b.top, b.w, 388 - b.top);
  ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(b.x + b.w - 9, b.top, 9, 388 - b.top);
  ctx.fillStyle = b.roof;
  ctx.beginPath(); ctx.moveTo(b.x - 5, b.top + 2); ctx.lineTo(b.x + b.w / 2, b.top - 26);
  ctx.lineTo(b.x + b.w + 5, b.top + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.20)';
  ctx.beginPath(); ctx.moveTo(b.x - 5, b.top + 2); ctx.lineTo(b.x + b.w / 2, b.top - 26);
  ctx.lineTo(b.x + b.w / 2, b.top + 2); ctx.closePath(); ctx.fill();
  if (b.chimney) {
    ctx.fillStyle = '#6e4a3a'; ctx.fillRect(b.x + b.w - 20, b.top - 22, 9, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 3; i++) {
      const pu = (t * 0.35 + i / 3) % 1;
      ctx.globalAlpha = 0.30 * (1 - pu);
      ctx.beginPath(); ctx.arc(b.x + b.w - 15 + pu * 12, b.top - 28 - pu * 26, 4 + pu * 7, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  for (const w of b.windows) {
    if (w.lit) glow(ctx, w.x, w.y, 15, w.hue, 0.30);
    ctx.fillStyle = w.lit ? w.hue : 'rgba(16,24,44,0.85)';
    rr(ctx, w.x - 6, w.y - 8, 12, 16, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(40,26,18,0.55)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(w.x, w.y - 8); ctx.lineTo(w.x, w.y + 8); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(40,26,18,0.85)';
  rr(ctx, b.x + b.w / 2 - 8, 362, 16, 26, 6); ctx.fill();
}

function paintStall(ctx, st) {
  ctx.fillStyle = '#5a3d26'; ctx.fillRect(st.x, st.y + 6, st.w, 30);
  ctx.fillStyle = '#6e4a2e'; ctx.fillRect(st.x - 3, st.y + 2, st.w + 6, 7);
  for (let i = 0; i < 3; i++) { // goods piles
    ctx.fillStyle = st.goods[i];
    for (let j = 0; j < 6; j++) {
      const gx = st.x + 16 + i * 34 + (j % 3) * 9, gy = st.y - 2 - Math.floor(j / 3) * 8;
      ctx.beginPath(); ctx.arc(gx, gy, 5.4, 0, 6.29); ctx.fill();
    }
  }
  ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(st.x + 4, st.y + 4); ctx.lineTo(st.x + 9, st.y - 44);
  ctx.moveTo(st.x + st.w - 4, st.y + 4); ctx.lineTo(st.x + st.w + 1, st.y - 44); ctx.stroke();
  for (let i = 0; i < 6; i++) { // slanted striped canopy
    ctx.fillStyle = i % 2 ? st.awning : st.awning2;
    const ax = st.x - 6 + i * ((st.w + 12) / 6), aw = (st.w + 12) / 6;
    ctx.beginPath();
    ctx.moveTo(ax + 5, st.y - 46); ctx.lineTo(ax + aw + 5, st.y - 46);
    ctx.lineTo(ax + aw, st.y - 24); ctx.lineTo(ax, st.y - 24);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(ax + aw / 2, st.y - 24, aw / 2, 0, Math.PI); ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.16)'; ctx.fillRect(st.x - 6, st.y - 27, st.w + 12, 3);
  // Hanging sign with its glyph.
  ctx.fillStyle = '#2e2015'; rr(ctx, st.x + st.w / 2 - 15, st.y - 62, 30, 30, 5); ctx.fill();
  ctx.strokeStyle = '#c8a05c'; ctx.lineWidth = 1.6; rr(ctx, st.x + st.w / 2 - 15, st.y - 62, 30, 30, 5); ctx.stroke();
  paintGlyph(ctx, st.sign, st.x + st.w / 2, st.y - 47, '#ffd98a');
}

function paintGlyph(ctx, glyph, x, y, color) {
  ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineCap = 'round';
  if (glyph === 'fish') {
    ctx.beginPath(); ctx.ellipse(x - 2, y, 9, 5, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 6, y); ctx.lineTo(x + 12, y - 6); ctx.lineTo(x + 12, y + 6); ctx.closePath(); ctx.fill();
  } else if (glyph === 'star') {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.4 : 10;
      ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
  } else if (glyph === 'shell') {
    ctx.beginPath(); ctx.arc(x, y + 4, 10, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(46,32,21,0.7)';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.lineTo(x + i * 4.4, y - 5); ctx.stroke(); }
  } else if (glyph === 'moon') {
    ctx.beginPath(); ctx.arc(x, y, 9, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#2e2015'; ctx.beginPath(); ctx.arc(x + 4.6, y - 2.4, 7.6, 0, 6.29); ctx.fill();
  } else if (glyph === 'anchor') {
    ctx.beginPath(); ctx.arc(x, y - 7, 3.4, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x, y + 9);
    ctx.moveTo(x - 7, y - 1); ctx.lineTo(x + 7, y - 1);
    ctx.moveTo(x - 9, y + 3); ctx.quadraticCurveTo(x - 8, y + 10, x, y + 10);
    ctx.quadraticCurveTo(x + 8, y + 10, x + 9, y + 3); ctx.stroke();
  } else { // bell
    ctx.beginPath(); ctx.moveTo(x - 8, y + 7); ctx.quadraticCurveTo(x - 7, y - 7, x, y - 8);
    ctx.quadraticCurveTo(x + 7, y - 7, x + 8, y + 7); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x, y + 10, 2.6, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function paintBoat(ctx, boat, t) {
  const bob = Math.sin(t * 1.3 + boat.bob) * 2.2, dir = boat.flip ? -1 : 1;
  ctx.save(); ctx.translate(boat.x, boat.y + bob); ctx.scale(dir, 1);
  ctx.strokeStyle = '#2e2015'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, -112); ctx.stroke();
  // Sail with its stripe.
  ctx.fillStyle = boat.sail;
  ctx.beginPath(); ctx.moveTo(3, -108); ctx.quadraticCurveTo(40, -66, 34, -22); ctx.lineTo(3, -22); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = boat.stripe; ctx.fillRect(0, -72, 44, 15); ctx.restore();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.beginPath(); ctx.moveTo(-3, -100); ctx.quadraticCurveTo(-30, -64, -26, -24); ctx.lineTo(-3, -24); ctx.closePath(); ctx.fill();
  // Flag.
  const wave = Math.sin(t * 6 + boat.bob) * 2.4;
  ctx.fillStyle = boat.flag;
  ctx.beginPath(); ctx.moveTo(0, -112); ctx.quadraticCurveTo(13, -110 + wave, 24, -106 + wave);
  ctx.quadraticCurveTo(12, -102 + wave, 0, -100); ctx.closePath(); ctx.fill();
  // Hull.
  ctx.fillStyle = boat.hull;
  ctx.beginPath(); ctx.moveTo(-46, -14); ctx.lineTo(46, -14); ctx.lineTo(32, 8); ctx.lineTo(-30, 8); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-46, -14, 92, 4);
  ctx.fillStyle = '#f6ecd8';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-27 + i * 18, -3, 3.6, 0, 6.29); ctx.fill(); }
  // Stern lantern.
  if (boat.lanternOn) glow(ctx, -34, -26, 26, boat.lantern, 0.5);
  ctx.strokeStyle = '#2e2015'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-40, -14); ctx.lineTo(-34, -34); ctx.stroke();
  ctx.fillStyle = boat.lanternOn ? boat.lantern : '#3a4258';
  rr(ctx, -39, -34, 10, 13, 3); ctx.fill();
  ctx.restore();
}

function paintLamp(ctx, lamp, t) {
  ctx.strokeStyle = '#1e2436'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lamp.x, lamp.y + 20); ctx.lineTo(lamp.x, lamp.y - 84);
  ctx.quadraticCurveTo(lamp.x, lamp.y - 96, lamp.x + 12, lamp.y - 96); ctx.stroke();
  glow(ctx, lamp.x + 14, lamp.y - 88, 40, lamp.color, 0.42 + 0.06 * Math.sin(t * 3 + lamp.x));
  ctx.fillStyle = lamp.color; rr(ctx, lamp.x + 7, lamp.y - 97, 14, 18, 4); ctx.fill();
  ctx.fillStyle = '#1e2436'; ctx.beginPath();
  ctx.moveTo(lamp.x + 4, lamp.y - 97); ctx.lineTo(lamp.x + 14, lamp.y - 106); ctx.lineTo(lamp.x + 24, lamp.y - 97);
  ctx.closePath(); ctx.fill();
}

function paintStrings(ctx, graph, t) {
  for (const s of graph.strings) {
    ctx.strokeStyle = 'rgba(14,18,32,0.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    s.bulbs.forEach((b, i) => { if (i === 0) ctx.moveTo(b.x, b.y - 7); else ctx.lineTo(b.x, b.y - 7); });
    ctx.stroke();
    for (const b of s.bulbs) {
      glow(ctx, b.x, b.y, 15, b.color, 0.4);
      ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, 4.4, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.arc(b.x - 1.4, b.y - 1.4, 1.4, 0, 6.29); ctx.fill();
    }
  }
}

function paintCrates(ctx, c) {
  const spots = [[0, 0], [30, 0], [15, -27]];
  for (let i = 0; i < Math.min(c.count, 3); i++) {
    const [dx, dy] = spots[i];
    ctx.fillStyle = c.tint; ctx.fillRect(c.x + dx, c.y + dy, 28, 26);
    ctx.strokeStyle = 'rgba(46,32,21,0.7)'; ctx.lineWidth = 2;
    ctx.strokeRect(c.x + dx, c.y + dy, 28, 26);
    ctx.beginPath(); ctx.moveTo(c.x + dx, c.y + dy); ctx.lineTo(c.x + dx + 28, c.y + dy + 26);
    ctx.moveTo(c.x + dx + 28, c.y + dy); ctx.lineTo(c.x + dx, c.y + dy + 26); ctx.stroke();
  }
}
function paintBarrels(ctx, b) {
  for (let i = 0; i < b.count; i++) {
    const x = b.x + i * 27;
    ctx.fillStyle = '#7a5230'; rr(ctx, x, b.y - 26, 24, 28, 6); ctx.fill();
    ctx.fillStyle = b.lid; ctx.beginPath(); ctx.ellipse(x + 12, b.y - 26, 12, 4.6, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(30,20,12,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 1, b.y - 16); ctx.lineTo(x + 23, b.y - 16);
    ctx.moveTo(x + 1, b.y - 6); ctx.lineTo(x + 23, b.y - 6); ctx.stroke();
  }
}
function paintPots(ctx, p) {
  for (let i = 0; i < p.count; i++) {
    const x = p.x + i * 22;
    ctx.fillStyle = '#a34a34';
    ctx.beginPath(); ctx.moveTo(x, p.y - 12); ctx.lineTo(x + 16, p.y - 12); ctx.lineTo(x + 13, p.y + 4); ctx.lineTo(x + 3, p.y + 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2e6e4e'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x + 8, p.y - 12); ctx.lineTo(x + 8, p.y - 20); ctx.stroke();
    ctx.fillStyle = p.flower;
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257;
      ctx.beginPath(); ctx.arc(x + 8 + Math.cos(a) * 4.6, p.y - 23 + Math.sin(a) * 4.6, 3.6, 0, 6.29); ctx.fill();
    }
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + 8, p.y - 23, 2.8, 0, 6.29); ctx.fill();
  }
}
function paintCat(ctx, cat, t) {
  const flick = Math.sin(t * 2.2) * 4;
  ctx.save(); ctx.translate(cat.x, cat.y); ctx.fillStyle = cat.tint;
  ctx.beginPath(); ctx.ellipse(0, -6, 13, 8, 0, 0, 6.29); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(11, -14, 7, 0, 6.29); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(6, -19); ctx.lineTo(7, -27); ctx.lineTo(11, -20); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(12, -20); ctx.lineTo(16, -27); ctx.lineTo(17, -19); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = cat.tint; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-12, -8); ctx.quadraticCurveTo(-24, -12, -22 + flick, -26); ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath(); ctx.arc(13.4, -15, 1.3, 0, 6.29); ctx.arc(8.6, -15, 1.3, 0, 6.29); ctx.fill();
  ctx.restore();
}
function paintBuoy(ctx, buoy, t) {
  const bob = Math.sin(t * 1.8 + buoy.x) * 2;
  ctx.save(); ctx.translate(buoy.x, buoy.y + bob);
  ctx.fillStyle = buoy.color;
  ctx.beginPath(); ctx.moveTo(-13, 8); ctx.lineTo(13, 8); ctx.lineTo(7, -12); ctx.lineTo(-7, -12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f6ecd8'; ctx.fillRect(-10, -3, 20, 5);
  ctx.strokeStyle = '#2e2015'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -24); ctx.stroke();
  glow(ctx, 0, -28, 18, '#ffd98a', 0.5);
  ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(0, -28, 4.6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function paintReflections(ctx, graph, t) {
  ctx.save(); ctx.globalAlpha = 0.5;
  const lights = [];
  for (const it of graph.items) {
    if (it.kind === 'lamp') lights.push([it.x + 14, it.color]);
    if (it.kind === 'boat' && it.lanternOn) lights.push([it.x + (it.flip ? 34 : -34), it.lantern]);
  }
  lights.push([graph.moon.x, '#fdf3d0']);
  for (const [lx, color] of lights) {
    ctx.fillStyle = color;
    for (let i = 0; i < 7; i++) {
      const w = 16 - i * 1.6, wob = Math.sin(t * 2.4 + i * 1.7 + lx) * 3;
      ctx.globalAlpha = 0.30 - i * 0.035;
      ctx.fillRect(lx - w / 2 + wob, 498 + i * 7, w, 2.6);
    }
  }
  ctx.restore();
}

function paintLandmark(ctx, graph, t) {
  const lm = graph.landmark, s = graph.scene;
  ctx.save(); ctx.translate(lm.x, lm.base);
  ctx.fillStyle = 'rgba(10,16,34,0.88)'; ctx.strokeStyle = 'rgba(10,16,34,0.88)';
  if (lm.kind === 'lighthouse') {
    ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-10, -150); ctx.lineTo(10, -150); ctx.lineTo(17, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8e2d4';
    ctx.beginPath(); ctx.moveTo(-14.4, -42); ctx.lineTo(14.4, -42); ctx.lineTo(12.8, -78); ctx.lineTo(-12.8, -78); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-11.4, -112); ctx.lineTo(11.4, -112); ctx.lineTo(10.4, -140); ctx.lineTo(-10.4, -140); ctx.closePath(); ctx.fill();
    // Rotating beam.
    const a = Math.sin(t * 0.45) * 0.5;
    const beam = ctx.createLinearGradient(0, -160, Math.cos(a) * 260, -160 + Math.sin(a) * 60);
    beam.addColorStop(0, 'rgba(255,240,190,0.34)'); beam.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(0, -160);
    ctx.lineTo(Math.cos(a - 0.09) * 280, -160 + Math.sin(a - 0.09) * 280);
    ctx.lineTo(Math.cos(a + 0.09) * 280, -160 + Math.sin(a + 0.09) * 280);
    ctx.closePath(); ctx.fill();
    glow(ctx, 0, -160, 34, '#fff0be', 0.65);
    ctx.fillStyle = '#fff0be'; rr(ctx, -9, -170, 18, 20, 3); ctx.fill();
    ctx.fillStyle = 'rgba(10,16,34,0.95)';
    ctx.beginPath(); ctx.moveTo(-13, -170); ctx.lineTo(0, -186); ctx.lineTo(13, -170); ctx.closePath(); ctx.fill();
    paintFlag(ctx, 0, -186, lm.flag, t);
  } else if (lm.kind === 'clocktower') {
    ctx.fillRect(-20, -168, 40, 168);
    ctx.beginPath(); ctx.moveTo(-27, -168); ctx.lineTo(0, -208); ctx.lineTo(27, -168); ctx.closePath(); ctx.fill();
    glow(ctx, 0, -140, 40, '#ffeec2', 0.35);
    ctx.fillStyle = '#fdf3d0'; ctx.beginPath(); ctx.arc(0, -140, 21, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#2a2438'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    const ha = (lm.hand / 12) * 6.283 - 1.571, ma = ((lm.hand * 5) % 60) / 60 * 6.283 - 1.571;
    ctx.beginPath(); ctx.moveTo(0, -140); ctx.lineTo(Math.cos(ha) * 11, -140 + Math.sin(ha) * 11);
    ctx.moveTo(0, -140); ctx.lineTo(Math.cos(ma) * 16, -140 + Math.sin(ma) * 16); ctx.stroke();
    ctx.fillStyle = s.lantern;
    for (let i = 0; i < 3; i++) { rr(ctx, -6, -104 + i * 34, 12, 17, 5); ctx.fill(); }
    paintFlag(ctx, 0, -208, lm.flag, t);
  } else if (lm.kind === 'crane') {
    ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -176); ctx.lineTo(96, -176); ctx.moveTo(0, -176); ctx.lineTo(-34, -140);
    ctx.moveTo(0, -120); ctx.lineTo(56, -176); ctx.stroke();
    const sway = Math.sin(t * 0.8) * 5;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(78, -176); ctx.lineTo(78 + sway, -104); ctx.stroke();
    ctx.fillStyle = '#a8763e'; ctx.fillRect(78 + sway - 17, -104, 34, 30);
    ctx.strokeStyle = 'rgba(46,32,21,0.8)'; ctx.lineWidth = 2; ctx.strokeRect(78 + sway - 17, -104, 34, 30);
    glow(ctx, 96, -182, 20, lm.flag, 0.55);
    ctx.fillStyle = lm.flag; ctx.beginPath(); ctx.arc(96, -182, 5, 0, 6.29); ctx.fill();
    paintFlag(ctx, 0, -176, lm.flag, t);
  } else if (lm.kind === 'pagoda') {
    let w = 74;
    for (let i = 0; i < 4; i++) {
      const y = -i * 44;
      ctx.fillRect(-w / 2 + 8, y - 38, w - 16, 38);
      ctx.fillStyle = s.lantern;
      rr(ctx, -7, y - 30, 14, 18, 4); ctx.fill();
      ctx.fillStyle = 'rgba(10,16,34,0.92)';
      ctx.beginPath(); ctx.moveTo(-w / 2 - 8, y - 38);
      ctx.quadraticCurveTo(0, y - 62, w / 2 + 8, y - 38);
      ctx.quadraticCurveTo(0, y - 46, -w / 2 - 8, y - 38); ctx.closePath(); ctx.fill();
      w -= 15;
    }
    paintFlag(ctx, 0, -196, lm.flag, t);
  } else if (lm.kind === 'ferris') {
    ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, 0); ctx.lineTo(0, -96); ctx.lineTo(34, 0); ctx.stroke();
    const rot = t * 0.12;
    ctx.lineWidth = 3.4; ctx.beginPath(); ctx.arc(0, -96, 74, 0, 6.29); ctx.stroke();
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const a = rot + i * Math.PI / 4, cx = Math.cos(a) * 74, cy = -96 + Math.sin(a) * 74;
      ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(cx, cy); ctx.stroke();
      ctx.fillStyle = i === 0 ? lm.flag : ['#ff9ecf', '#ffd166', '#7fe8c8', '#9ecbff'][i % 4];
      glow(ctx, cx, cy + 9, 15, ctx.fillStyle, 0.4);
      rr(ctx, cx - 9, cy + 2, 18, 15, 4); ctx.fill();
      ctx.fillStyle = 'rgba(10,16,34,0.88)';
    }
    glow(ctx, 0, -96, 26, '#ffeec2', 0.6);
    ctx.fillStyle = '#ffeec2'; ctx.beginPath(); ctx.arc(0, -96, 7, 0, 6.29); ctx.fill();
  } else if (lm.kind === 'windmill') {
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(-13, -128); ctx.lineTo(13, -128); ctx.lineTo(24, 0); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-19, -128); ctx.lineTo(0, -152); ctx.lineTo(19, -128); ctx.closePath(); ctx.fill();
    ctx.fillStyle = s.lantern; rr(ctx, -6, -86, 12, 17, 5); ctx.fill(); rr(ctx, -6, -44, 12, 17, 5); ctx.fill();
    ctx.save(); ctx.translate(0, -138); ctx.rotate(t * 0.35);
    ctx.fillStyle = 'rgba(240,230,210,0.92)';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -58); ctx.lineTo(20, -58); ctx.lineTo(7, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    paintFlag(ctx, 0, -152, lm.flag, t);
  } else if (lm.kind === 'observatory') {
    ctx.fillRect(-34, -84, 68, 84);
    ctx.beginPath(); ctx.arc(0, -84, 38, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.translate(0, -104); ctx.rotate(-0.62);
    ctx.fillStyle = '#d8e2f2'; rr(ctx, -7, -74, 14, 76, 6); ctx.fill();
    ctx.fillStyle = lm.flag; ctx.fillRect(-7, -74, 14, 10);
    ctx.restore();
    ctx.fillStyle = s.lantern;
    rr(ctx, -22, -58, 13, 18, 4); ctx.fill(); rr(ctx, 9, -58, 13, 18, 4); ctx.fill();
    paintFlag(ctx, 0, -126, lm.flag, t);
  } else { // bridge of bells
    ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-86, -52); ctx.quadraticCurveTo(0, -108, 86, -52); ctx.stroke();
    ctx.lineWidth = 2.4;
    for (let i = -3; i <= 3; i++) {
      const bx = i * 24, by = -52 - (1 - (i / 3.6) ** 2) * 44;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 16); ctx.stroke();
      ctx.fillStyle = i === 0 ? lm.flag : '#ffd98a';
      glow(ctx, bx, by + 24, 14, ctx.fillStyle, 0.4);
      ctx.beginPath(); ctx.moveTo(bx - 7, by + 30); ctx.quadraticCurveTo(bx - 6, by + 16, bx, by + 15);
      ctx.quadraticCurveTo(bx + 6, by + 16, bx + 7, by + 30); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(10,16,34,0.88)';
    }
    ctx.fillRect(-92, -58, 12, 58); ctx.fillRect(80, -58, 12, 58);
  }
  ctx.restore();
}
function paintFlag(ctx, x, y, color, t) {
  const wave = Math.sin(t * 5 + x) * 2;
  ctx.strokeStyle = 'rgba(10,16,34,0.9)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 22); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(x, y - 22);
  ctx.quadraticCurveTo(x + 12, y - 20 + wave, x + 23, y - 16 + wave);
  ctx.quadraticCurveTo(x + 11, y - 13 + wave, x, y - 11); ctx.closePath(); ctx.fill();
}
