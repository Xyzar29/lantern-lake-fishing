// Lantern Lake — make.fun program/v1 entry point.
// Copies game/ and screenshots/ from this repo into the output directory and
// writes dossier.json next to them. Deterministic: no timestamps, no random
// values, sorted directory walks, fixed caps. The repo itself is only read.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps handed to the dossier builder. Fixed constants so two runs over the
// same repo produce byte-identical output.
const CAPS = {
  text_max_bytes: 2 * 1024 * 1024,
  screenshots: { max: 8, max_bytes: 256 * 1024 },
  game_max_files: 64,
  game_max_bytes: 4 * 1024 * 1024,
  game_path_max_bytes: 200,
};

function clearContents(dir: string): void {
  // The output directory itself is a mount point in the grader: empty it,
  // never remove it.
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = readdirSync(from).sort();
  for (const name of names) {
    const src = join(from, name);
    const dst = join(to, name);
    if (statSync(src).isDirectory()) copyTree(src, dst);
    else cpSync(src, dst);
  }
}

function main(): void {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(join(gameDir, 'index.html'))) {
    throw new Error('game/index.html is missing from the repo');
  }
  const shotNames = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
    : [];
  if (shotNames.length === 0) {
    throw new Error('screenshots/ holds no PNG/JPEG cover image');
  }

  clearContents(outputDir);
  copyTree(gameDir, join(outputDir, 'game'));
  if (existsSync(shotsDir)) copyTree(shotsDir, join(outputDir, 'screenshots'));
  else mkdirSync(join(outputDir, 'screenshots'), { recursive: true });

  // The dossier describes the repo as submitted (game/ + screenshots/).
  const dossier = buildDossier(repoRoot, CAPS);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(
    'lantern-lake: copied game/ + ' + shotNames.length + ' screenshots (' +
    shotNames.join(', ') + '), dossier.json ' + dossier.length + ' bytes',
  );
}

main();
