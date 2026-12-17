-- ============================================================================
-- Migration: Performance Indexes for High-Traffic Queries
-- Covers Mock Tests, PYQs, Revision Sheets, Attempts, Progress, Doubts, and Announcements
-- ============================================================================

-- 1. Mock tests, PYQs, and revision sheets by (class_level, subject)
CREATE INDEX IF NOT EXISTS idx_tests_class_subject
    ON public.tests(class_level, subject_id);

CREATE INDEX IF NOT EXISTS idx_tests_published_class_subject
    ON public.tests(is_published, class_level, subject_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_papers_class_subject
    ON public.papers(class_level, subject_id);

CREATE INDEX IF NOT EXISTS idx_revision_sheets_class_subject_id
    ON public.revision_sheets(class_level, subject_id);

CREATE INDEX IF NOT EXISTS idx_revision_sheets_class_subject_slug
    ON public.revision_sheets(class_level, subject_slug);

CREATE INDEX IF NOT EXISTS idx_questions_class_subject_chapter
    ON public.questions(class_level, subject_id, chapter_id);

-- 2. Attempts and progress by (user_id / student_id, test_id) and (user_id / student_id, created_at / submitted_at DESC)
CREATE INDEX IF NOT EXISTS idx_test_attempts_student_test
    ON public.test_attempts(student_id, test_id);

CREATE INDEX IF NOT EXISTS idx_test_attempts_student_submitted_desc
    ON public.test_attempts(student_id, submitted_at DESC);

CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt_id
    ON public.attempt_answers(attempt_id);

CREATE INDEX IF NOT EXISTS idx_test_progress_student_test
    ON public.test_progress(student_id, test_id);

CREATE INDEX IF NOT EXISTS idx_test_progress_student_updated_desc
    ON public.test_progress(student_id, updated_at DESC);

-- Also support schemas where `user_id` or `created_at` aliases exist on attempts/progress
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'test_attempts' AND column_name = 'user_id'
    ) THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_test_attempts_user_test ON public.test_attempts(user_id, test_id)';
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'test_attempts' AND column_name = 'created_at'
    ) THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_test_attempts_student_created_desc ON public.test_attempts(student_id, created_at DESC)';
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'test_progress' AND column_name = 'user_id'
    ) THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_test_progress_user_test ON public.test_progress(user_id, test_id)';
    END IF;
END $$;

-- 3. Doubts by (status, created_at DESC) and (user_id / student_id, created_at DESC)
CREATE INDEX IF NOT EXISTS idx_doubts_status_created_desc
    ON public.doubts(status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_doubts_student_created_desc
    ON public.doubts(student_id, created_at DESC);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'doubts' AND column_name = 'user_id'
    ) THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_doubts_user_created_desc ON public.doubts(user_id, created_at DESC)';
    END IF;
END $$;

-- 4. Announcements by (class_level / target_classes, created_at DESC) and QOTD by (class_level, scheduled_date)
CREATE INDEX IF NOT EXISTS idx_announcements_created_desc
    ON public.announcements(is_active, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_announcements_target_classes_gin
    ON public.announcements USING GIN (target_classes);

DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'announcements' AND column_name = 'class_level'
    ) THEN
        EXECUTE 'CREATE INDEX IF NOT EXISTS idx_announcements_class_created_desc ON public.announcements(class_level, created_at DESC)';
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_qotd_class_scheduled_created
    ON public.qotd(class_level, scheduled_date DESC, created_at DESC);
