CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES TABLE (Linked to Supabase Auth)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid() REFERENCES auth.users(id) ON UPDATE CASCADE ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED,
    full_name TEXT NOT NULL DEFAULT '',
    email TEXT,
    reg_no TEXT,
    role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'teacher', 'admin')),
    class_level INTEGER DEFAULT 10 CHECK (class_level IS NULL OR class_level IN (10, 12)),
    section TEXT DEFAULT 'A',     -- Only used for students; ignored (NULL) for teachers
    subject TEXT DEFAULT NULL,    -- Only used for teachers; ignored (NULL) for students
    is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Role check helper functions (used by RLS policies across migrations and policy scripts)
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

-- Enforce that student profiles only use `section` (ignoring `subject`)
-- and teacher profiles only use `subject` (ignoring `section`).
CREATE OR REPLACE FUNCTION public.enforce_profile_role_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role = 'teacher' THEN
        NEW.section := NULL;
        IF NEW.subject IS NULL OR btrim(NEW.subject) = '' THEN
            NEW.subject := 'Mathematics';
        END IF;
    ELSE
        -- student (or admin acting as student)
        NEW.subject := NULL;
        IF NEW.section IS NULL OR btrim(NEW.section) = '' THEN
            NEW.section := 'A';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_enforce_profile_role_fields ON public.profiles;
CREATE TRIGGER trg_enforce_profile_role_fields
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_role_fields();

-- Automatic trigger: Create a profile row whenever a new user signs up via OTP
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_section TEXT;
    v_subject TEXT;
BEGIN
    IF COALESCE(current_setting('boardprep.syncing_profile', true), 'false') = 'true' THEN
        RETURN NEW;
    END IF;

    v_role := COALESCE(NEW.raw_user_meta_data->>'role', 'student');
    IF v_role NOT IN ('student', 'teacher', 'admin') THEN
        v_role := 'student';
    END IF;

    IF v_role = 'teacher' THEN
        v_section := NULL;
        v_subject := COALESCE(NULLIF(btrim(NEW.raw_user_meta_data->>'subject'), ''), 'Mathematics');
    ELSE
        v_section := COALESCE(NULLIF(btrim(NEW.raw_user_meta_data->>'section'), ''), 'A');
        v_subject := NULL;
    END IF;

    INSERT INTO public.profiles (id, full_name, email, reg_no, role, class_level, section, subject)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.email,
        NEW.raw_user_meta_data->>'reg_no',
        v_role,
        10,
        v_section,
        v_subject
    )
    ON CONFLICT (id) DO UPDATE SET
        email = EXCLUDED.email,
        reg_no = COALESCE(public.profiles.reg_no, EXCLUDED.reg_no),
        section = CASE WHEN public.profiles.role = 'teacher' THEN NULL ELSE COALESCE(public.profiles.section, EXCLUDED.section) END,
        subject = CASE WHEN public.profiles.role = 'teacher' THEN COALESCE(public.profiles.subject, EXCLUDED.subject) ELSE NULL END;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. SUBJECTS TABLE
CREATE TABLE public.subjects (
    id TEXT PRIMARY KEY, -- e.g. 'maths-10', 'science-10'
    class_level INTEGER NOT NULL CHECK (class_level IN (10, 12)),
    name TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 3. CHAPTERS TABLE
CREATE TABLE public.chapters (
    id TEXT PRIMARY KEY, -- e.g. 'quadratic-equations', 'linear-equations'
    subject_id TEXT NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Index foreign keys for query speed
CREATE INDEX idx_chapters_subject_id ON public.chapters(subject_id);