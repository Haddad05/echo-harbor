// Scene graph + the eight differences. A harbor is grown once as data:
// buildings with windows, stalls, boats, lanterns, strings of bulbs, dock
// clutter, a cat. The right-hand panel is a deep copy with exactly eight
// fair mutations applied, each chosen far from the others and of a distinct
// kind where possible, so a careful eye can always find them all.

import { PANEL, DIFFS_PER_SCENE, rng, pick, range, dist } from './config.js';

const LANTERN_COLORS = ['#ffd27a', '#7fe8c8', '#ff9ecf', '#9ecbff', '#ffb36b'];
const FLAG_COLORS = ['#e84e5c', '#3ec8a8', '#ffd166', '#7a6ae8', '#ff8fb3'];
const SIGN_GLYPHS = ['fish', 'star', 'shell', 'moon', 'anchor', 'bell'];
const GOODS = ['#e84e5c', '#f29a3c', '#ffd166', '#7ac74e', '#3ec8a8', '#b4659a'];

export function buildHarbor(scene) {
  const rand = rng(scene.seed);
  const g = { scene, items: [], stars: [], clouds: [], gulls: [] };
  for (let i = 0; i < 90; i++) g.stars.push({ x: rand() * PANEL.w, y: rand() * 190, r: range(rand, 0.6, 1.9), tw: rand() * 6.28 });
  for (let i = 0; i < 5; i++) g.clouds.push({ x: rand() * PANEL.w, y: range(rand, 26, 120), w: range(rand, 90, 190), drift: range(rand, 2, 6) });
  g.moon = { x: range(rand, 430, 520), y: range(rand, 44, 78), r: range(rand, 20, 27), phase: pick(rand, [0, 0.35, 0.6]) };
  g.landmark = { kind: scene.landmark, x: rand() < 0.5 ? 74 : PANEL.w - 74, base: 372, lamp: scene.lantern, flag: pick(rand, FLAG_COLORS), hand: Math.floor(range(rand, 0, 12)) };

  // Buildings along the quay.
  let x = -8;
  let bid = 0;
  while (x < PANEL.w - 30) {
    const w = range(rand, 62, 96), h = range(rand, 96, 158);
    const b = { id: 'b' + bid++, kind: 'building', x, w, h, top: 388 - h,
      wall: pick(rand, scene.walls), roof: pick(rand, scene.roofs), windows: [], chimney: rand() < 0.55 };
    const cols = Math.max(2, Math.floor(w / 24)), rows = Math.max(2, Math.floor(h / 42));
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) {
      b.windows.push({ id: b.id + 'w' + c + '_' + r, x: x + 12 + c * ((w - 24) / Math.max(1, cols - 1 || 1)),
        y: b.top + 30 + r * ((h - 52) / Math.max(1, rows - 1 || 1)), lit: rand() < 0.62, hue: rand() < 0.78 ? pick(rand, ['#ffd27a','#ffedb5','#ffc46b']) : pick(rand, LANTERN_COLORS) });
    }
    g.items.push(b); x += w + range(rand, 2, 10);
  }

  // Market stalls in the foreground.
  const stallX = [range(rand, 26, 70), range(rand, 238, 292), range(rand, 448, 492)];
  stallX.forEach((sx, i) => {
    g.items.push({ id: 'stall' + i, kind: 'stall', x: sx, y: 452, w: 104,
      awning: pick(rand, FLAG_COLORS), awning2: pick(rand, ['#f6ecd8', '#f2d5a0', '#e8f2e2']),
      sign: pick(rand, SIGN_GLYPHS), goods: [pick(rand, GOODS), pick(rand, GOODS), pick(rand, GOODS)] });
  });

  // Two boats riding the water strip.
  [0, 1].forEach((i) => {
    g.items.push({ id: 'boat' + i, kind: 'boat', x: i === 0 ? range(rand, 96, 150) : range(rand, 400, 452),
      y: 512 + i * 14, hull: pick(rand, ['#8e3b34', '#1c5a6e', '#5e3a72', '#2e6e4e']),
      sail: pick(rand, ['#f6ecd8', '#f2d5a0', '#e8f2e2']), stripe: pick(rand, FLAG_COLORS),
      flag: pick(rand, FLAG_COLORS), lantern: pick(rand, LANTERN_COLORS), lanternOn: true,
      flip: i === 1, bob: rand() * 6.28 });
  });

  // Lantern posts, string lights, dock clutter, the cat, gulls, a buoy.
  [64, 290, 516].forEach((lx, i) => g.items.push({ id: 'lamp' + i, kind: 'lamp', x: lx, y: 452, color: pick(rand, LANTERN_COLORS) }));
  g.strings = [0, 1].map((s) => {
    const y0 = 236 + s * 44, bulbs = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      bulbs.push({ id: 'bulb' + s + '_' + i, x: 18 + t * (PANEL.w - 36),
        y: y0 + Math.sin(t * Math.PI) * 34, color: pick(rand, LANTERN_COLORS) });
    }
    return { y0, bulbs };
  });
  g.items.push({ id: 'crates', kind: 'crates', x: range(rand, 176, 208), y: 470, count: 3, tint: pick(rand, ['#a8763e', '#8a5f30', '#b8894a']) });
  g.items.push({ id: 'barrels', kind: 'barrels', x: range(rand, 356, 388), y: 474, count: 2, lid: pick(rand, FLAG_COLORS) });
  g.items.push({ id: 'cat', kind: 'cat', x: range(rand, 210, 250), y: 486, present: true, tail: 1, tint: pick(rand, ['#2a2438', '#4a3428', '#e8e2d4']) });
  g.items.push({ id: 'buoy', kind: 'buoy', x: range(rand, 268, 318), y: 528, color: pick(rand, FLAG_COLORS), bell: true });
  g.items.push({ id: 'pots', kind: 'pots', x: range(rand, 420, 452), y: 484, flower: pick(rand, FLAG_COLORS), count: 3 });
  for (let i = 0; i < 5; i++) g.gulls.push({ id: 'gull' + i, x: range(rand, 40, 540), y: range(rand, 60, 170), s: range(rand, 7, 12), ph: rand() * 6.28 });
  return g;
}

function candidates(g) {
  const out = [];
  const add = (kind, x, y, r, label, apply) => out.push({ kind, x, y, r, label, apply });
  for (const it of g.items) {
    if (it.kind === 'building') {
      for (const w of it.windows) add('window', w.x, w.y, 26,
        w.lit ? 'A window went dark' : 'A window lit up',
        (b) => { findWin(b, w.id).lit = !w.lit; });
      add('roof', it.x + it.w / 2, it.top - 6, 34, 'A rooftop changed color',
        (b) => { find(b, it.id).roof = other(it.roof, g.scene.roofs); });
    }
    if (it.kind === 'stall') {
      add('awning', it.x + it.w / 2, it.y - 34, 36, 'A stall awning changed stripes',
        (b) => { find(b, it.id).awning = other(it.awning, FLAG_COLORS); });
      add('sign', it.x + it.w / 2, it.y - 8, 28, 'A stall sign shows a new glyph',
        (b) => { find(b, it.id).sign = other(it.sign, SIGN_GLYPHS); });
      add('goods', it.x + 26, it.y + 16, 28, 'The market goods changed color',
        (b) => { find(b, it.id).goods[0] = other(it.goods[0], GOODS); });
    }
    if (it.kind === 'boat') {
      add('sail', it.x, it.y - 62, 36, 'A sail stripe changed color',
        (b) => { find(b, it.id).stripe = other(it.stripe, FLAG_COLORS); });
      add('flag', it.x + (it.flip ? -6 : 6), it.y - 104, 28, 'A boat flag changed color',
        (b) => { find(b, it.id).flag = other(it.flag, FLAG_COLORS); });
      add('boatlantern', it.x + (it.flip ? 34 : -34), it.y - 26, 28, 'A boat lantern went out',
        (b) => { find(b, it.id).lanternOn = false; });
    }
    if (it.kind === 'lamp') add('lamp', it.x, it.y - 92, 30, 'A harbor lamp changed color',
      (b) => { find(b, it.id).color = other(it.color, LANTERN_COLORS); });
    if (it.kind === 'crates') add('crates', it.x + 20, it.y - 14, 32, 'A crate vanished from the stack',
      (b) => { find(b, it.id).count = it.count - 1; });
    if (it.kind === 'barrels') add('barrels', it.x + 16, it.y - 12, 30, 'A barrel lid changed color',
      (b) => { find(b, it.id).lid = other(it.lid, FLAG_COLORS); });
    if (it.kind === 'cat') add('cat', it.x, it.y - 8, 30, 'The dock cat slipped away',
      (b) => { find(b, it.id).present = false; });
    if (it.kind === 'buoy') add('buoy', it.x, it.y - 8, 28, 'The buoy changed color',
      (b) => { find(b, it.id).color = other(it.color, FLAG_COLORS); });
    if (it.kind === 'pots') add('pots', it.x + 14, it.y - 10, 30, 'The dock flowers changed color',
      (b) => { find(b, it.id).flower = other(it.flower, FLAG_COLORS); });
  }
  for (const s of g.strings) for (const bulb of s.bulbs) {
    add('bulb', bulb.x, bulb.y, 24, 'One string bulb changed color',
      (b) => { findBulb(b, bulb.id).color = other(bulb.color, LANTERN_COLORS); });
  }
  const lm = g.landmark;
  add('landmark', lm.x, lm.base - 168, 38, 'Something changed on the landmark',
    (b) => { b.landmark.flag = other(lm.flag, FLAG_COLORS); b.landmark.hand = (lm.hand + 3) % 12; });
  add('moon', g.moon.x, g.moon.y, 34, 'The moon changed its phase',
    (b) => { b.moon.phase = g.moon.phase === 0 ? 0.55 : 0; });
  return out;
}

function other(value, list) {
  const i = list.indexOf(value);
  return list[(i + 2) % list.length] === value ? list[(i + 1) % list.length] : list[(i + 2) % list.length];
}
function find(g, id) { return g.items.find((it) => it.id === id); }
function findWin(g, id) {
  for (const it of g.items) if (it.windows) { const w = it.windows.find((v) => v.id === id); if (w) return w; }
  return null;
}
function findBulb(g, id) {
  for (const s of g.strings) { const b = s.bulbs.find((v) => v.id === id); if (b) return b; }
  return null;
}

// Pick eight mutations: spread out, kinds distinct first, then fill.
export function makeTwin(scene) {
  const left = buildHarbor(scene);
  const right = JSON.parse(JSON.stringify(left));
  right.scene = scene;
  const rand = rng(scene.seed * 7 + 13);
  const pool = candidates(left).filter((c) => c.x > 26 && c.x < PANEL.w - 26 && c.y > 28 && c.y < PANEL.h - 18).map((c) => ({ ...c, jitter: rand() }));
  pool.sort((a, b) => a.jitter - b.jitter);
  const chosen = [];
  const kindsUsed = new Set();
  for (const pass of [true, false]) {
    for (const c of pool) {
      if (chosen.length >= DIFFS_PER_SCENE) break;
      if (pass && kindsUsed.has(c.kind)) continue;
      if (chosen.some((d) => dist(d.x, d.y, c.x, c.y) < 92)) continue;
      chosen.push(c); kindsUsed.add(c.kind);
    }
  }
  for (const c of pool) { // safety net, should never trigger
    if (chosen.length >= DIFFS_PER_SCENE) break;
    if (!chosen.includes(c)) chosen.push(c);
  }
  const diffs = chosen.map((c, i) => {
    c.apply(right);
    return { id: i, kind: c.kind, x: c.x, y: c.y, r: Math.max(c.r, 30), label: c.label, found: false, glint: 0 };
  });
  return { left, right, diffs };
}

export const DIFF_KINDS = ['window', 'roof', 'awning', 'sign', 'goods', 'sail', 'flag',
  'boatlantern', 'lamp', 'crates', 'barrels', 'cat', 'buoy', 'pots', 'bulb', 'landmark', 'moon'];
