-- Ensure role helper functions exist even if initial_schema.sql was applied before they were added
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'teacher'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('teacher', 'admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER TABLE IF EXISTS public.in_progress_tests
    ALTER COLUMN expires_at SET DEFAULT (TIMEZONE('utc'::text, NOW()) + INTERVAL '1 hour');

-- Migration: Create public.announcements and public.qotd tables with RLS policies

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Create public.announcements table
CREATE TABLE IF NOT EXISTS public.announcements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    target_classes TEXT[] NOT NULL DEFAULT ARRAY['all']::TEXT[],
    author_id UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL,
    author_name TEXT NOT NULL DEFAULT 'Teacher',
    priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'urgent')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    expires_at TIMESTAMPTZ DEFAULT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure columns exist even if an earlier version of public.announcements was created manually
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '';
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS content TEXT NOT NULL DEFAULT '';
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS target_classes TEXT[] NOT NULL DEFAULT ARRAY['all']::TEXT[];
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'Teacher';
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS priority TEXT NOT NULL DEFAULT 'normal';
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ DEFAULT NULL;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Allow author_id to be nullable so announcements work even if author profile is deleted or not linked
ALTER TABLE public.announcements ALTER COLUMN author_id DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_announcements_active_created
    ON public.announcements(is_active, is_pinned DESC, created_at DESC);

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read announcements" ON public.announcements;
CREATE POLICY "Anyone can read announcements"
    ON public.announcements FOR SELECT
    TO authenticated, anon
    USING (is_active = true AND (expires_at IS NULL OR expires_at > NOW()));

DROP POLICY IF EXISTS "Teachers and admins can manage announcements" ON public.announcements;
CREATE POLICY "Teachers and admins can manage announcements"
    ON public.announcements FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());

-- 2. Create public.qotd table (if not already created)
CREATE TABLE IF NOT EXISTS public.qotd (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    question_text TEXT NOT NULL,
    options JSONB DEFAULT NULL,
    correct_answer TEXT NOT NULL,
    explanation TEXT DEFAULT NULL,
    subject TEXT NOT NULL DEFAULT 'Mathematics',
    class_level INTEGER NOT NULL DEFAULT 10 CHECK (class_level IN (10, 12)),
    scheduled_date DATE NOT NULL DEFAULT CURRENT_DATE,
    scheduled_time TEXT DEFAULT '00:00:00',
    teacher_id UUID REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_qotd_date_class
    ON public.qotd(scheduled_date, class_level, is_active);

ALTER TABLE public.qotd ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read active qotd" ON public.qotd;
CREATE POLICY "Anyone can read active qotd"
    ON public.qotd FOR SELECT
    TO authenticated, anon
    USING (true);

DROP POLICY IF EXISTS "Teachers and admins can manage qotd" ON public.qotd;
CREATE POLICY "Teachers and admins can manage qotd"
    ON public.qotd FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());
