// One command to set up and fill the database named by DATABASE_URL (root .env):
//   node seed-all.mjs            migrate -> policies -> seed (skips files already applied)
//   node seed-all.mjs --force    same, but re-runs the seed files even if already applied
//
// Seeds: CBSE Class 10/12 subjects and chapters, mock/revision tests with questions
// and answer keys, daily questions, sample attempts, and the PYQ paper links.
import { spawnSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const force = process.argv.includes('--force');

const steps = [
  ['migrate.mjs', []],
  ['policies.mjs', []],
  ['seed.mjs', force ? ['--force'] : []],
];

for (const [script, args] of steps) {
  const r = spawnSync(process.execPath, [path.join(here, script), ...args], {
    stdio: 'inherit',
    cwd: here,
  });
  if (r.status !== 0) {
    console.error(`[seed-all] ${script} exited with code ${r.status}. Stopping.`);
    process.exit(r.status ?? 1);
  }
}
console.log('[seed-all] database is migrated and seeded.');
