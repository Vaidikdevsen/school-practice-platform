-- Migration: Add `section` (only for students; ignored for teachers) and `subject` (only for teachers; ignored for students).
-- Note: Login (`can_sign_in`) ignores `section` and `subject` so neither blocks sign-in.

-- 1. Ensure `profiles` has `email`, `reg_no`, `section`, and `subject` columns
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reg_no TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS section TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subject TEXT;

COMMENT ON COLUMN public.profiles.section IS 'Student section (e.g. A, B, C). Used only for student rows; ignored (NULL) for teachers.';
COMMENT ON COLUMN public.profiles.subject IS 'Teacher subject (e.g. Mathematics, Science). Used only for teacher rows; ignored (NULL) for students.';

-- 2. Allow 'teacher' in profiles.role check constraint alongside 'student' and 'admin'
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check CHECK (role IN ('student', 'teacher', 'admin'));

-- 3. Backfill existing rows in `public.profiles` according to role
UPDATE public.profiles
SET section = COALESCE(NULLIF(btrim(section), ''), 'A'),
    subject = NULL
WHERE role = 'student' OR role = 'admin';

UPDATE public.profiles
SET subject = COALESCE(NULLIF(btrim(subject), ''), 'Mathematics'),
    section = NULL
WHERE role = 'teacher';

-- 4. Trigger to automatically enforce role-specific columns on insert/update:
--    - student: keeps `section` (defaults to 'A'), ignores `subject` (sets NULL)
--    - teacher: keeps `subject` (defaults to 'Mathematics'), ignores `section` (sets NULL)
CREATE OR REPLACE FUNCTION public.enforce_profile_role_fields()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.role = 'teacher' THEN
        NEW.section := NULL;
        IF NEW.subject IS NULL OR btrim(NEW.subject) = '' THEN
            NEW.subject := 'Mathematics';
        END IF;
    ELSE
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

-- 5. If any school registry / roster table exists in `public`, add `section` and `subject` there too
DO $$
DECLARE
    t_name TEXT;
BEGIN
    FOREACH t_name IN ARRAY ARRAY['school_registry', 'registry', 'allowed_users', 'school_roster', 'roster', 'students']
    LOOP
        IF EXISTS (
            SELECT 1 FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name = t_name
        ) THEN
            EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS section TEXT', t_name);
            EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS subject TEXT', t_name);
        END IF;
    END LOOP;
END;
$$;

-- 6. Update `handle_new_user()` so new OTP logins populate `section` for students and `subject` for teachers
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
    v_role TEXT;
    v_section TEXT;
    v_subject TEXT;
BEGIN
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

-- 7. Ensure `can_sign_in(p_email, p_reg_no)` exists and ignores `section` and `subject` during Login
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = 'public' AND p.proname = 'can_sign_in'
    ) THEN
        EXECUTE $fn$
        CREATE FUNCTION public.can_sign_in(p_email TEXT, p_reg_no TEXT)
        RETURNS BOOLEAN
        LANGUAGE plpgsql
        SECURITY DEFINER
        SET search_path = public, pg_temp
        AS $body$
        BEGIN
            -- Login check only matches email and reg_no; `section` and `subject` are ignored at login.
            RETURN EXISTS (
                SELECT 1 FROM public.profiles
                WHERE lower(btrim(email)) = lower(btrim(p_email))
                  AND (reg_no IS NULL OR lower(btrim(reg_no)) = lower(btrim(p_reg_no)))
            );
        END;
        $body$;
        $fn$;
    END IF;
END;
$$;
