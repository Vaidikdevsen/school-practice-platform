import { runSqlFiles } from './run-sql.mjs';

// Run after migrate.mjs: the policies attach to tables the migrations create.
await runSqlFiles({
  label: 'policies',
  folder: 'policies',
  files: ['security_policies.sql', 'pyq_policies.sql', 'revision_policies.sql'],
});
