-- One row per mock-test attempt in progress (or finished). The SERVER decides the question
-- order and counts full-screen violations, so a student cannot change either from the browser.
-- Only the service role touches this table (RLS on, no policies).
CREATE TABLE IF NOT EXISTS public.test_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
    question_order JSONB NOT NULL,                 -- ["question-id", ...] in the order shown
    violations INTEGER NOT NULL DEFAULT 0,         -- times the student left full screen
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    ends_at TIMESTAMPTZ NOT NULL,                  -- server clock: started_at + test duration
    last_violation_at TIMESTAMPTZ,
    submitted_at TIMESTAMPTZ                       -- set when the test is handed in
);

-- Only one open attempt per student per test; finished ones stay as history for teachers.
CREATE UNIQUE INDEX IF NOT EXISTS test_sessions_one_open
    ON public.test_sessions (student_id, test_id) WHERE submitted_at IS NULL;
CREATE INDEX IF NOT EXISTS test_sessions_test_idx ON public.test_sessions (test_id, student_id);

ALTER TABLE public.test_sessions ENABLE ROW LEVEL SECURITY;
