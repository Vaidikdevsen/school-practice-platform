-- 1. DOUBTS TABLE (Student doubts and teacher answers)
CREATE TABLE IF NOT EXISTS public.doubts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    text TEXT NOT NULL CHECK (char_length(trim(text)) BETWEEN 10 AND 600),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered')),
    answer TEXT,
    answered_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    answered_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_doubts_student_created
    ON public.doubts(student_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_doubts_class_status
    ON public.doubts(class_level, status);

-- 2. TUTOR_MESSAGES TABLE (Ask AI chat history and rate-limit log)
CREATE TABLE IF NOT EXISTS public.tutor_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    class_level INTEGER NOT NULL DEFAULT 10 CHECK (class_level IN (10, 12)),
    role TEXT NOT NULL CHECK (role IN ('student', 'tutor')),
    text TEXT NOT NULL,
    matched BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tutor_messages_student_created
    ON public.tutor_messages(student_id, created_at ASC);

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