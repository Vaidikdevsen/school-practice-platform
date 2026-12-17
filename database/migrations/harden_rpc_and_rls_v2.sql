-- ============================================================================
-- Migration: harden_rpc_and_rls_v2.sql
-- Fixes V1, V2, V3, V6, and B5 across RPCs and Row Level Security policies.
-- ============================================================================

-- 1. Fix V1: Lock down public.ensure_auth_user_for_profile so anonymous or
--    authenticated PostgREST clients cannot call it directly.
REVOKE ALL ON FUNCTION public.ensure_auth_user_for_profile(UUID, TEXT, TEXT, TEXT, TEXT, INTEGER, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

-- 2. Fix V2: Harden role helper functions with SET search_path = public, pg_temp
--    and COALESCE(is_suspended, false) = false so suspended staff lose RLS access immediately.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'admin'
          AND COALESCE(is_suspended, false) = false
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'teacher'
          AND COALESCE(is_suspended, false) = false
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND role IN ('teacher', 'admin')
          AND COALESCE(is_suspended, false) = false
    );
END;
$$;

-- 3. Fix V3: Prevent suspended users from updating their profile or unsuspending themselves,
--    and lock role, email, reg_no, subject, and is_suspended against client modification.
DROP POLICY IF EXISTS "Users can update own basic profile" ON public.profiles;
CREATE POLICY "Users can update own basic profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id AND COALESCE(is_suspended, false) = false)
    WITH CHECK (
        auth.uid() = id
        AND COALESCE(is_suspended, false) = false
        AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
        AND email IS NOT DISTINCT FROM (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())
        AND reg_no IS NOT DISTINCT FROM (SELECT p.reg_no FROM public.profiles p WHERE p.id = auth.uid())
        AND subject IS NOT DISTINCT FROM (SELECT p.subject FROM public.profiles p WHERE p.id = auth.uid())
        AND is_suspended IS NOT DISTINCT FROM (SELECT p.is_suspended FROM public.profiles p WHERE p.id = auth.uid())
    );

-- 4. Fix V6: Restrict public.test_questions and public.questions RLS to published tests
--    for students while allowing active teachers and admins to read all.
DROP POLICY IF EXISTS "Authenticated users can read test questions" ON public.test_questions;
CREATE POLICY "Authenticated users can read test questions"
    ON public.test_questions FOR SELECT
    TO authenticated
    USING (
        public.is_teacher_or_admin()
        OR EXISTS (
            SELECT 1 FROM public.tests t
            WHERE t.id = test_questions.test_id
              AND t.is_published = true
        )
    );

DROP POLICY IF EXISTS "Authenticated users can read questions" ON public.questions;
CREATE POLICY "Authenticated users can read questions"
    ON public.questions FOR SELECT
    TO authenticated
    USING (
        public.is_teacher_or_admin()
        OR EXISTS (
            SELECT 1 FROM public.test_questions tq
            JOIN public.tests t ON t.id = tq.test_id
            WHERE tq.question_id = questions.id
              AND t.is_published = true
        )
    );

-- 5. Fix B5 & V6 in public.submit_test:
--    - Require active (non-suspended) student profile
--    - Require target test to be published (is_published = true)
--    - Compute per-chapter topic_breakdown (v_topic_results)
--    - Persist per-question rows into public.attempt_answers
CREATE OR REPLACE FUNCTION public.submit_test(
    p_test_id UUID,
    p_answers JSONB -- Expected format: { "question_uuid_1": "student_answer", ... }
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
    v_student_id UUID;
    v_q RECORD;
    v_ans RECORD;
    v_student_ans TEXT;
    v_is_correct BOOLEAN;
    v_earned_marks NUMERIC(4, 2);

    v_total_earned NUMERIC(5, 2) := 0;
    v_total_possible NUMERIC(5, 2) := 0;
    v_correct_count INTEGER := 0;
    v_incorrect_count INTEGER := 0;
    v_unanswered_count INTEGER := 0;

    v_attempt_id UUID;
    v_topic_results JSONB := '[]'::jsonb;
    v_items_results JSONB := '[]'::jsonb;
    v_question_result JSONB;
BEGIN
    -- 1. Identify the authenticated student and verify account is not suspended
    v_student_id := auth.uid();
    IF v_student_id IS NULL THEN
        RAISE EXCEPTION 'Unauthorized: You must be logged in to submit a test.';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = v_student_id
          AND COALESCE(is_suspended, false) = false
    ) THEN
        RAISE EXCEPTION 'Forbidden: Your account is suspended or inactive.';
    END IF;

    -- 2. Verify published test exists
    IF NOT EXISTS (
        SELECT 1 FROM public.tests
        WHERE id = p_test_id
          AND is_published = true
    ) THEN
        RAISE EXCEPTION 'Test not found.';
    END IF;

    -- 3. Loop through every question assigned to this test
    FOR v_q IN (
        SELECT q.id, q.type, q.marks, q.chapter_id, q.options, tq.question_order
        FROM public.test_questions tq
        JOIN public.questions q ON q.id = tq.question_id
        WHERE tq.test_id = p_test_id
        ORDER BY tq.question_order ASC
    ) LOOP
        v_total_possible := v_total_possible + v_q.marks;
        v_student_ans := TRIM(COALESCE(p_answers, '{}'::jsonb)->>v_q.id::text);

        -- Fetch confidential answer key
        SELECT * INTO v_ans FROM public.question_answers WHERE question_id = v_q.id;

        v_is_correct := false;
        v_earned_marks := 0;

        IF v_student_ans IS NULL OR v_student_ans = '' THEN
            v_unanswered_count := v_unanswered_count + 1;
        ELSE
            IF v_q.type = 'mcq' THEN
                -- Check if student's selected option index or option text matches the answer key
                IF v_ans.correct_option_index IS NOT NULL AND (
                    v_student_ans = v_ans.correct_option_index::text
                    OR v_student_ans = (v_q.options->>v_ans.correct_option_index)
                ) THEN
                    v_is_correct := true;
                    v_earned_marks := v_q.marks;
                    v_correct_count := v_correct_count + 1;
                ELSE
                    v_incorrect_count := v_incorrect_count + 1;
                END IF;
            ELSIF v_q.type = 'short-answer' THEN
                -- Proportional keyword & reference answer matching
                DECLARE
                    v_kw TEXT;
                    v_kw_total INTEGER := 0;
                    v_kw_hits INTEGER := 0;
                    v_ratio NUMERIC(5, 2) := 0;
                BEGIN
                    IF LOWER(TRIM(COALESCE(v_ans.sample_answer, ''))) <> ''
                       AND POSITION(LOWER(TRIM(v_ans.sample_answer)) IN LOWER(v_student_ans)) > 0 THEN
                        v_ratio := 1.0;
                    ELSIF jsonb_array_length(COALESCE(v_ans.keywords, '[]'::jsonb)) > 0 THEN
                        v_kw_total := jsonb_array_length(v_ans.keywords);
                        FOR v_kw IN SELECT jsonb_array_elements_text(v_ans.keywords) LOOP
                            IF POSITION(LOWER(TRIM(v_kw)) IN LOWER(v_student_ans)) > 0 THEN
                                v_kw_hits := v_kw_hits + 1;
                            END IF;
                        END LOOP;
                        v_ratio := v_kw_hits::numeric / GREATEST(v_kw_total, 1);
                    END IF;

                    IF v_ratio >= 0.8 THEN
                        v_is_correct := true;
                        v_earned_marks := v_q.marks;
                        v_correct_count := v_correct_count + 1;
                    ELSIF v_ratio >= 0.25 THEN
                        v_is_correct := true;
                        v_earned_marks := ROUND((v_ratio * v_q.marks) * 2) / 2.0;
                        IF v_earned_marks <= 0 THEN
                            v_earned_marks := 0.5;
                        END IF;
                        v_correct_count := v_correct_count + 1;
                    ELSE
                        v_incorrect_count := v_incorrect_count + 1;
                    END IF;
                END;
            END IF;
        END IF;

        v_total_earned := v_total_earned + v_earned_marks;

        -- Record per-question item feedback
        v_question_result := jsonb_build_object(
            'question_id', v_q.id,
            'chapter_id', v_q.chapter_id,
            'answered', (v_student_ans IS NOT NULL AND v_student_ans <> ''),
            'is_correct', v_is_correct,
            'earned_marks', v_earned_marks,
            'total_marks', v_q.marks,
            'given_answer', COALESCE(v_student_ans, ''),
            'explanation', COALESCE(v_ans.explanation, '')
        );
        v_items_results := v_items_results || v_question_result;
    END LOOP;

    -- 3b. Compute per-chapter topic breakdowns (v_topic_results)
    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'chapterId', sub.chapter_id,
                'name', COALESCE(c.name, sub.chapter_id),
                'earned', sub.earned,
                'total', sub.total,
                'percentage', CASE WHEN sub.total > 0 THEN ROUND((sub.earned / sub.total) * 100)::integer ELSE 0 END
            )
        ),
        '[]'::jsonb
    )
    INTO v_topic_results
    FROM (
        SELECT
            COALESCE(item->>'chapter_id', 'general') AS chapter_id,
            ROUND(SUM((item->>'earned_marks')::numeric), 2) AS earned,
            ROUND(SUM((item->>'total_marks')::numeric), 2) AS total
        FROM jsonb_array_elements(v_items_results) AS item
        GROUP BY COALESCE(item->>'chapter_id', 'general')
    ) sub
    LEFT JOIN public.chapters c ON c.id = sub.chapter_id;

    -- 4. Insert final attempt into test_attempts
    INSERT INTO public.test_attempts (
        student_id,
        test_id,
        earned_marks,
        total_marks,
        percentage,
        correct_count,
        incorrect_count,
        unanswered_count,
        topic_breakdown
    ) VALUES (
        v_student_id,
        p_test_id,
        v_total_earned,
        v_total_possible,
        CASE WHEN v_total_possible > 0 THEN ROUND((v_total_earned / v_total_possible) * 100, 2) ELSE 0 END,
        v_correct_count,
        v_incorrect_count,
        v_unanswered_count,
        v_topic_results
    ) RETURNING id INTO v_attempt_id;

    -- 4b. Persist each question's result into public.attempt_answers
    IF jsonb_array_length(v_items_results) > 0 THEN
        INSERT INTO public.attempt_answers (
            attempt_id,
            question_id,
            student_answer,
            is_correct,
            earned_marks
        )
        SELECT
            v_attempt_id,
            (item->>'question_id')::uuid,
            NULLIF(item->>'given_answer', ''),
            COALESCE((item->>'is_correct')::boolean, false),
            COALESCE((item->>'earned_marks')::numeric, 0)
        FROM jsonb_array_elements(v_items_results) AS item;
    END IF;

    -- 5. Clear in-progress state now that test is submitted
    DELETE FROM public.test_progress
    WHERE student_id = v_student_id AND test_id = p_test_id;

    -- 6. Return response payload to student
    RETURN jsonb_build_object(
        'attempt_id', v_attempt_id,
        'earned_marks', v_total_earned,
        'total_marks', v_total_possible,
        'percentage', CASE WHEN v_total_possible > 0 THEN ROUND((v_total_earned / v_total_possible) * 100, 2) ELSE 0 END,
        'correct_count', v_correct_count,
        'incorrect_count', v_incorrect_count,
        'unanswered_count', v_unanswered_count,
        'topics', v_topic_results,
        'items', v_items_results
    );
END;
$$;
