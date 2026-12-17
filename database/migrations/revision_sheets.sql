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

-- Migration: Create public.revision_sheets table and ensure REVISION_SHEETS storage bucket exists

-- 1. Ensure the REVISION_SHEETS bucket exists in Supabase Storage (allows PDFs up to 50 MB)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'REVISION_SHEETS',
    'REVISION_SHEETS',
    false,
    52428800,
    ARRAY['application/pdf']
)
ON CONFLICT (id) DO UPDATE SET
    allowed_mime_types = ARRAY['application/pdf'],
    file_size_limit = COALESCE(storage.buckets.file_size_limit, 52428800);

-- 2. Create public.revision_sheets table for teacher-uploaded revision sheet PDFs
CREATE TABLE IF NOT EXISTS public.revision_sheets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    subject_id TEXT NOT NULL,
    subject_name TEXT NOT NULL,
    subject_slug TEXT NOT NULL,
    chapter_slug TEXT NOT NULL,
    chapter_name TEXT NOT NULL,
    storage_bucket TEXT NOT NULL DEFAULT 'REVISION_SHEETS',
    storage_path TEXT NOT NULL UNIQUE,
    is_published BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.revision_sheets ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

CREATE INDEX IF NOT EXISTS idx_revision_sheets_class_subject
    ON public.revision_sheets(class_level, subject_slug);

CREATE INDEX IF NOT EXISTS idx_revision_sheets_chapter
    ON public.revision_sheets(class_level, chapter_slug);

ALTER TABLE public.revision_sheets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read revision sheets metadata" ON public.revision_sheets;
CREATE POLICY "Anyone can read revision sheets metadata"
    ON public.revision_sheets FOR SELECT
    TO authenticated, anon
    USING (is_published = true);

DROP POLICY IF EXISTS "Teachers and admins can manage revision sheets" ON public.revision_sheets;
CREATE POLICY "Teachers and admins can manage revision sheets"
    ON public.revision_sheets FOR ALL
    TO authenticated
    USING (public.is_teacher_or_admin())
    WITH CHECK (public.is_teacher_or_admin());
