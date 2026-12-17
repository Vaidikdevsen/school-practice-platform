import { runSqlFiles } from './run-sql.mjs';

// Run after migrate.mjs.
await runSqlFiles({
  label: 'seed',
  folder: 'seeds',
  // --force re-runs seed files already recorded as applied (the seeds use ON CONFLICT, so this is safe).
  force: process.argv.includes('--force'),
  files: ['subjects_and_chapters.sql', 'mock_tests.sql', 'pyq_pdf_links.sql'],
});
