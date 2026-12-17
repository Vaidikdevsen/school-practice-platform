-- ============================================================================
-- Migration: study_time.sql
-- Counts how long a student actually spends on the platform each day (India time). A day only adds to the streak
-- once it reaches 15 minutes (900 seconds). Written only by the server (service role); students never touch it.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.study_time (
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    activity_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date),
    seconds INTEGER NOT NULL DEFAULT 0 CHECK (seconds >= 0 AND seconds <= 21600),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, activity_date)
);

CREATE INDEX IF NOT EXISTS study_time_date_idx ON public.study_time (activity_date DESC);

-- RLS on with no policies: only the service role (which bypasses RLS) can read or write.
ALTER TABLE public.study_time ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.study_time FROM anon, authenticated;
