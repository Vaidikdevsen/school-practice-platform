-- 1. ENABLE RLS ON ALL TABLES
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tutor_messages ENABLE ROW LEVEL SECURITY;

-- 2. HELPER FUNCTIONS: Check if logged-in user is an active (non-suspended) admin or teacher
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

-- 3. POLICIES: PROFILES
-- Students can read their own profile; teachers and admins can read all
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id OR public.is_teacher_or_admin());

-- Students can update their own full_name, class_level and section.
-- Role, email, reg_no, subject, and is_suspended are protected and must never be changed by the client.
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

-- 4. POLICIES: SYLLABUS & CONTENT (Subjects, Chapters, Questions, Tests)
-- All signed-in students can view curriculum items
DROP POLICY IF EXISTS "Authenticated users can read subjects" ON public.subjects;
CREATE POLICY "Authenticated users can read subjects"
    ON public.subjects FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated users can read chapters" ON public.chapters;
CREATE POLICY "Authenticated users can read chapters"
    ON public.chapters FOR SELECT
    TO authenticated
    USING (true);

DROP POLICY IF EXISTS "Authenticated users can read published tests" ON public.tests;
CREATE POLICY "Authenticated users can read published tests"
    ON public.tests FOR SELECT
    TO authenticated
    USING (is_published = true OR public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Teachers and admins can manage tests" ON public.tests;
CREATE POLICY "Teachers and admins can manage tests"
    ON public.tests FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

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

DROP POLICY IF EXISTS "Teachers and admins can manage test questions" ON public.test_questions;
CREATE POLICY "Teachers and admins can manage test questions"
    ON public.test_questions FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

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

DROP POLICY IF EXISTS "Teachers and admins can manage questions" ON public.questions;
CREATE POLICY "Teachers and admins can manage questions"
    ON public.questions FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Authenticated users can read daily questions" ON public.daily_questions;
CREATE POLICY "Authenticated users can read daily questions"
    ON public.daily_questions FOR SELECT
    TO authenticated
    USING (true);

-- 5. CRITICAL POLICY: QUESTION_ANSWERS (ANSWER KEYS)
-- Note: NO select policy for regular authenticated students.
-- Only teachers and admins can read/write answer keys directly over the API.
-- Backend scoring runs as SECURITY DEFINER or service_role.
DROP POLICY IF EXISTS "Only admins can view answer keys" ON public.question_answers;
CREATE POLICY "Only admins can view answer keys"
    ON public.question_answers FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- 6. POLICIES: STUDENT ATTEMPTS & PROGRESS
-- Students can only view their own test attempts
DROP POLICY IF EXISTS "Students can read own test attempts" ON public.test_attempts;
CREATE POLICY "Students can read own test attempts"
    ON public.test_attempts FOR SELECT
    TO authenticated
    USING (auth.uid() = student_id OR public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Students can read own attempt answers" ON public.attempt_answers;
CREATE POLICY "Students can read own attempt answers"
    ON public.attempt_answers FOR SELECT
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.test_attempts
            WHERE id = attempt_answers.attempt_id
            AND student_id = auth.uid()
        ) OR public.is_teacher_or_admin()
    );

-- Test progress: Students can read, save, and update their own progress
DROP POLICY IF EXISTS "Students can manage own test progress" ON public.test_progress;
CREATE POLICY "Students can manage own test progress"
    ON public.test_progress FOR ALL
    TO authenticated
    USING (auth.uid() = student_id)
    WITH CHECK (auth.uid() = student_id);

-- Daily attempts: Students can read and insert their own daily question attempts
DROP POLICY IF EXISTS "Students can manage own daily attempts" ON public.daily_attempts;
CREATE POLICY "Students can manage own daily attempts"
    ON public.daily_attempts FOR ALL
    TO authenticated
    USING (auth.uid() = student_id)
    WITH CHECK (auth.uid() = student_id);

-- 7. POLICIES: DOUBTS
ALTER TABLE public.doubts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can view own doubts or teachers/admins view all" ON public.doubts;
CREATE POLICY "Students can view own doubts or teachers/admins view all"
    ON public.doubts FOR SELECT
    TO authenticated
    USING (auth.uid() = student_id OR public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Students can create own doubts" ON public.doubts;
CREATE POLICY "Students can create own doubts"
    ON public.doubts FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students or teachers/admins can delete doubts" ON public.doubts;
CREATE POLICY "Students or teachers/admins can delete doubts"
    ON public.doubts FOR DELETE
    TO authenticated
    USING (auth.uid() = student_id OR public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Teachers and admins can update doubts" ON public.doubts;
CREATE POLICY "Teachers and admins can update doubts"
    ON public.doubts FOR UPDATE
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- 8. POLICIES: TUTOR_MESSAGES
ALTER TABLE public.tutor_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can read own tutor messages or teachers/admins read all" ON public.tutor_messages;
CREATE POLICY "Students can read own tutor messages or teachers/admins read all"
    ON public.tutor_messages FOR SELECT
    TO authenticated
    USING (auth.uid() = student_id OR public.is_teacher_or_admin());

DROP POLICY IF EXISTS "Students can insert own tutor messages" ON public.tutor_messages;
CREATE POLICY "Students can insert own tutor messages"
    ON public.tutor_messages FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students or teachers/admins can delete tutor messages" ON public.tutor_messages;
CREATE POLICY "Students or teachers/admins can delete tutor messages"
    ON public.tutor_messages FOR DELETE
    TO authenticated
    USING (auth.uid() = student_id OR public.is_teacher_or_admin());
