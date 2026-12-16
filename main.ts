// ECHO HARBOR — hand-in program (Node 22+, standard library only).
//
// The game itself is the static site in game/: one canvas page plus ES
// modules, no build step, no library, no network request, playable offline
// in desktop Chrome. This program copies game/ and screenshots/ into the
// output directory (the grader's /output, or MAKEFUN_OUTPUT_DIR locally)
// and writes dossier.json there with the vendored make.fun library — the
// summary the judge reads, cover screenshot first.
//
//   node serve.ts                                  play it locally
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   build the dossier

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The same ceilings the scorer enforces, so a local run fails exactly where
// the gate would: at most 4 screenshots of 256 KiB, a bounded game tree,
// and a 160 KiB dossier text budget.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function walk(dir: string, prefix: string, lines: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path, prefix + name + '/', lines);
    else lines.push(`  ${prefix}${name} (${stat.size} bytes)`);
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(root, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const lines: string[] = [];
  walk(join(out, 'game'), 'game/', lines);
  walk(join(out, 'screenshots'), 'screenshots/', lines);
  console.log('ECHO HARBOR hand-in written to ' + out);
  console.log(lines.join('\n'));
  console.log(`dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier refused — ' + err.message);
  console.error('Check screenshots/ holds 3-4 JPEG/PNG under 256 KiB, long side <= 1280, short side >= 480.');
  process.exitCode = 1;
}
