import { runSqlFiles } from './run-sql.mjs';

// Order matters: later files depend on tables from earlier ones.
await runSqlFiles({
  label: 'migrate',
  folder: 'migrations',
  files: [
    'initial_schema.sql',
    'questions_and_tests.sql',
    'attempts_and_progress.sql',
    'doubts_and_tutor.sql',
    'doubts_status_workflow.sql',
    'scoring_rpc.sql',
    'pyq.sql',
    'section_and_subject.sql',
    'sync_profiles_to_auth_users.sql',
    'revision_sheets.sql',
    'announcements_and_qotd.sql',
    'harden_new_user_role.sql',
    'harden_profile_rls.sql',
    'harden_storage_policies.sql',
    'harden_qotd_answer_columns.sql',
    'performance_indexes.sql',
    'harden_remaining_security.sql',
    'harden_rpc_and_rls_v2.sql',
    'teacher_classes.sql',
    'test_sessions.sql',
    'study_activity.sql',
    'suspension.sql',
    'study_time.sql',
  ],
});
