// Twenty-four feats and the keeper's records: best scores per mode, stars
// per harbor, medals. Persisted in localStorage when the browser allows it,
// kept in memory when it does not (file:// and sandboxed hosts included).

export const FEATS = [
  { id: 'first-find', name: 'First Light', how: 'Find your first difference' },
  { id: 'first-scene', name: 'Harbor Cleared', how: 'Clear any harbor' },
  { id: 'flawless', name: 'Flawless Quay', how: 'Clear a harbor with no misses' },
  { id: 'no-hint', name: 'Own Eyes', how: 'Clear a harbor without a hint' },
  { id: 'no-ping', name: 'Silent Fog', how: 'Clear a harbor without a foghorn ping' },
  { id: 'triangulate', name: 'Triangulation', how: 'Find a difference within 5s of its echo glint' },
  { id: 'echo-all', name: 'Full Echo', how: 'One ping glints 5 or more differences' },
  { id: 'combo-4', name: 'Lantern Chain', how: 'Reach a x4 combo' },
  { id: 'combo-8', name: 'Beacon Chain', how: 'Reach a x8 combo — a whole harbor in a row' },
  { id: 'speed-45', name: 'Swift Keeper', how: 'Clear a harbor in under 45 seconds' },
  { id: 'speed-30', name: 'Fog Runner', how: 'Clear a harbor in under 30 seconds' },
  { id: 'tour-7', name: 'Half the Coast', how: 'Reach harbor 8 of the tour' },
  { id: 'tour-done', name: 'Keeper of the Coast', how: 'Finish the 14-harbor tour' },
  { id: 'zen-done', name: 'Still Water', how: 'Finish Zen Drift' },
  { id: 'blitz-16', name: 'Blitz Hand', how: 'Find 16 differences in one Blitz' },
  { id: 'blitz-32', name: 'Blitz Master', how: 'Find 32 differences in one Blitz' },
  { id: 'score-5k', name: 'Harbor Ledger', how: 'Score 5,000 in one run' },
  { id: 'score-12k', name: 'Golden Ledger', how: 'Score 12,000 in one run' },
  { id: 'stars-21', name: 'Half the Stars', how: 'Earn 21 of 42 harbor stars' },
  { id: 'stars-42', name: 'Every Star Lit', how: 'Earn all 42 harbor stars' },
  { id: 'cat-friend', name: 'Cat Friend', how: 'Find the dock cat difference' },
  { id: 'moon-watcher', name: 'Moon Watcher', how: 'Find the moon difference' },
  { id: 'comeback', name: 'Last Hull', how: 'Clear a harbor with one hull crack left' },
  { id: 'patient', name: 'Patient Eye', how: 'Find the last difference with under 10s left' },
];

const KEY = 'echo-harbor-records-v1';
let memory = null;

export function loadRecords() {
  if (memory) return memory;
  memory = { best: {}, stars: {}, feats: {}, runs: 0 };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) memory = { ...memory, ...JSON.parse(raw) };
  } catch { /* memory only */ }
  return memory;
}
export function saveRecords() {
  try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch { /* memory only */ }
}
export function unlockFeat(id) {
  const rec = loadRecords();
  if (rec.feats[id]) return null;
  rec.feats[id] = Date.now(); saveRecords();
  return FEATS.find((f) => f.id === id) || null;
}
export function totalStars() {
  return Object.values(loadRecords().stars).reduce((a, b) => a + b, 0);
}
export function medalFor(score, modeId) {
  const gold = modeId === 'blitz' ? 5200 : 11000;
  if (score >= gold) return 'GOLD KEEPER';
  if (score >= gold * 0.62) return 'SILVER KEEPER';
  if (score >= gold * 0.34) return 'BRONZE KEEPER';
  return 'APPRENTICE KEEPER';
}
