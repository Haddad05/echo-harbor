// ECHO HARBOR — shared constants: board geometry, modes, scoring.
// The whole game is one 1280x800 canvas: two harbor panels side by side,
// a narrow center column carrying the echo compass and the foghorn button,
// a header with the counter that matters, and a footer of controls.

export const VIEW = { w: 1280, h: 800 };
export const PANEL = { w: 580, h: 548, y: 96 };
export const PANEL_X = [22, 678]; // left panel, right panel
export const CENTER_X = 640; // compass / foghorn column
export const DIFFS_PER_SCENE = 8;
export const SCENE_COUNT = 14;

export const MODES = [
  {
    id: 'tour', name: 'HARBOR TOUR', key: '1',
    blurb: '14 harbors in order. Three hull cracks end the tour.',
    timePerScene: 150, cracks: 3, timed: true, endless: false,
  },
  {
    id: 'blitz', name: 'FOGHORN BLITZ', key: '2',
    blurb: 'One 120-second clock. Every find buys 6 more seconds.',
    timePerScene: 0, cracks: 3, timed: true, endless: true, clock: 120, findBonus: 6,
  },
  {
    id: 'zen', name: 'ZEN DRIFT', key: '3',
    blurb: 'No clock, no cracks. Drift all 14 harbors at your pace.',
    timePerScene: 0, cracks: 99, timed: false, endless: false,
  },
];

export const SCORE = {
  find: 100, comboStep: 25, miss: -25, ping: -15, hint: -50,
  sceneBonus: 250, secondLeft: 2, flawless: 150,
};

export const PING = { startCharges: 3, maxCharges: 5, speed: 340, rechargeEvery: 2 };
export const HINTS_PER_SCENE = 3;

// Deterministic RNG so every harbor, and every screenshot, is reproducible.
export function rng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function pick(rand, list) { return list[Math.floor(rand() * list.length) % list.length]; }
export function range(rand, lo, hi) { return lo + rand() * (hi - lo); }
export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(x1, y1, x2, y2) { return Math.hypot(x2 - x1, y2 - y1); }
