-- ============================================================================
-- Migration: study_activity.sql
-- Records when a student opens a revision sheet or a previous-year paper, so the
-- leaderboard can reward consistency (streak + active days), not only test marks.
-- Written only by the server (service role). Students never touch it directly.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.study_activity (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    kind TEXT NOT NULL CHECK (kind IN ('revision', 'paper')),
    item_key TEXT NOT NULL CHECK (char_length(item_key) BETWEEN 1 AND 200),
    activity_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_study_activity UNIQUE (student_id, kind, item_key, activity_date)
);

CREATE INDEX IF NOT EXISTS study_activity_student_date_idx
    ON public.study_activity (student_id, activity_date DESC);

-- RLS on with no policies: only the service role (which bypasses RLS) can read or write.
ALTER TABLE public.study_activity ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.study_activity FROM anon, authenticated;
