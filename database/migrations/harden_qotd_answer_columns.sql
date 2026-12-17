-- High-severity hardening for public.qotd.
--
-- The SELECT policy was `USING (true)` for `anon` as well as `authenticated`, and RLS is
-- row-level only. The anon key ships to every browser, so anyone could read
-- `correct_answer` and `explanation` straight from the REST API without an account.
--
-- Column-level privileges fix that. Supabase grants table-level SELECT to `anon` and
-- `authenticated` by default, and a column REVOKE does not override a table grant, so the
-- table grant is revoked first and the safe columns are granted back explicitly. The app's
-- server uses the service-role key, which keeps full access.
--
-- Run after database/migrations/announcements_and_qotd.sql.

-- 1. Browser roles may no longer read whole rows.
REVOKE SELECT ON public.qotd FROM anon, authenticated;

-- 2. Grant back everything except the answer key.
GRANT SELECT (
    id,
    question_text,
    options,
    subject,
    class_level,
    scheduled_date,
    scheduled_time,
    teacher_id,
    is_active,
    created_at,
    updated_at
) ON public.qotd TO anon, authenticated;

-- 3. Make the policy match its name: only active questions, nothing scheduled ahead.
DROP POLICY IF EXISTS "Anyone can read active qotd" ON public.qotd;
CREATE POLICY "Anyone can read active qotd"
    ON public.qotd FOR SELECT
    TO authenticated, anon
    USING (is_active = TRUE AND scheduled_date <= CURRENT_DATE);

-- 4. Safe view for any direct client read (contains no answer columns).
CREATE OR REPLACE VIEW public.qotd_public
WITH (security_invoker = true) AS
SELECT
    id,
    question_text,
    options,
    subject,
    class_level,
    scheduled_date,
    scheduled_time,
    teacher_id,
    is_active,
    created_at,
    updated_at
FROM public.qotd
WHERE is_active = TRUE AND scheduled_date <= CURRENT_DATE;

GRANT SELECT ON public.qotd_public TO anon, authenticated;

-- 5. daily_questions.sample_answer is the model answer. The SELECT policy was
--    `USING (true)` for every authenticated user, so any student could read it straight
--    from the REST API. Revoke the table grant and give back only the safe columns.
REVOKE SELECT ON public.daily_questions FROM authenticated, anon;
GRANT SELECT (
    id,
    class_level,
    date,
    question_text,
    chapter_id,
    concepts,
    needed_hits,
    created_at
) ON public.daily_questions TO authenticated;
