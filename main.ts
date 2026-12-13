// Moonharrow Bay — hand-in program (Node 22, standard library only).
// The game lives beside this file in game/ as plain static files a desktop
// browser plays offline. This program copies game/ and screenshots/ into the
// output directory and writes dossier.json there with the vendored make.fun
// library, so the judge receives the bay, its four screenshots and the source
// outline. Running it twice produces byte-identical output.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyEntryFolderIntoOutput(folderName: string): void {
  const from = join(entryDir, folderName);
  const to = join(outputDir, folderName);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
copyEntryFolderIntoOutput('game');
copyEntryFolderIntoOutput('screenshots');

// The caps the scorer enforces: at most four screenshots of 256 KiB, a bounded
// game tree, and a text budget for the source outline inside the dossier.
const scorerCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossierBytes = buildDossier(outputDir, scorerCaps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  console.log(`Moonharrow Bay: game, screenshots and dossier.json (${dossierBytes.length} bytes) written to ${outputDir}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`Moonharrow Bay: the dossier was refused — ${err.message}`);
  process.exitCode = 1;
}
