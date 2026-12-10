// When the Mountain Calls — hand-in program.
// Copies the static game and its screenshots to the output directory and
// writes dossier.json with the kit library, exactly as the gate rebuilds it.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// Fail loudly here rather than at the gate if the screenshot set is wrong:
// the brief wants 3 or 4 renders, the first by name being the cover.
const shots = readdirSync(join(here, 'screenshots')).filter((n) => /\.(png|jpe?g)$/i.test(n)).sort();
if (shots.length < 3 || shots.length > 4) {
  throw new Error('screenshots/ must hold 3 or 4 images, found ' + shots.length);
}
console.log('cover screenshot: ' + shots[0] + ' (' + shots.length + ' total)');

const dossier = buildDossier(out, { text_max_bytes: 163840 });
writeFileSync(join(out, 'dossier.json'), dossier);
console.log('wrote game/, screenshots/ and dossier.json to ' + out);
