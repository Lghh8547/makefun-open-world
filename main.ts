// main.ts — hands in 《雲海列島》(Cloudsea Archipelago), an original top-down
// 2D canvas open-world game, for the make.fun best-open-world-game bounty.
//
// The game is plain static files under game/ (index.html + ES modules, no
// library, no network request) and 4 real screenshots under screenshots/.
// This program copies both trees into MAKEFUN_OUTPUT_DIR (default /output)
// and writes /output/dossier.json with buildDossier from the vendored
// vendor/makefun-game.ts library, using the starter's caps.
//
// The grader runs this program twice into the SAME output directory. Two
// details make the second run survive on Node 24:
//   1. rmSync clears out/game and out/screenshots before cpSync re-copies,
//      so stale files from the first run never linger.
//   2. cpSync preserves the source files' modes, and the grader's read-only
//      copy lands 0444 — so after copying we chmod everything back to
//      0644 (files) / 0755 (directories) and dossier.json to 0644, or the
//      next run's rmSync would fail with EACCES.
// On success the program is silent (no console.log), like the starter.

import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the
// bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });

// Clear before re-copying: the grader runs main.ts twice into one directory,
// and a stale tree from the first run must not survive into the second.
rmSync(join(out, 'game'), { recursive: true, force: true });
rmSync(join(out, 'screenshots'), { recursive: true, force: true });

cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// cpSync keeps the source modes, so a read-only source tree would leave the
// output read-only and break the next run's rmSync. Reset modes explicitly.
function makeWritable(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      chmodSync(path, 0o755);
      makeWritable(path);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}
makeWritable(join(out, 'game'));
chmodSync(join(out, 'game'), 0o755);
if (existsSync(join(out, 'screenshots'))) {
  makeWritable(join(out, 'screenshots'));
  chmodSync(join(out, 'screenshots'), 0o755);
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  chmodSync(join(out, 'dossier.json'), 0o644);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; name the entry and the reason so
  // a local run shows what the gate would refuse, then exit 1.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}

// Sanity guard for the hand-in itself: the game must open at game/index.html
// and the screenshots must be present, or there is nothing to judge.
if (!existsSync(join(out, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing after the copy');
  process.exitCode = 1;
}
if (!existsSync(join(out, 'screenshots')) || readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.')).length === 0) {
  console.error('main.ts: screenshots/ holds no image after the copy');
  process.exitCode = 1;
}
