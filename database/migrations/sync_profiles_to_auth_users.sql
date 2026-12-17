-- ============================================================================
-- Migration: Automatically create & sync Supabase Auth (auth.users) entries
--            from public.profiles rows (on INSERT, UPDATE, and Backfill)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Ensure `public.profiles` schema supports direct row insertion (e.g. via Table Editor / CSV / SQL)
--    - Auto-generate `id` with `gen_random_uuid()` when omitted
--    - Allow NULL `class_level` for teachers (default 10 for students)
--    - Make `profiles_id_fkey` DEFERRABLE INITIALLY DEFERRED and ON UPDATE CASCADE
ALTER TABLE public.profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS reg_no TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS section TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS subject TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.profiles ALTER COLUMN class_level DROP NOT NULL;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_class_level_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_class_level_check
    CHECK (class_level IS NULL OR class_level IN (10, 12));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE public.profiles ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('student', 'teacher', 'admin'));

ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;
ALTER TABLE public.profiles
    ADD CONSTRAINT profiles_id_fkey
    FOREIGN KEY (id) REFERENCES auth.users(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
    DEFERRABLE INITIALLY DEFERRED;

-- Ensure child tables cascade if a profile ID is ever updated to match an existing auth.users ID
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'test_attempts' AND constraint_name = 'test_attempts_student_id_fkey') THEN
        ALTER TABLE public.test_attempts DROP CONSTRAINT test_attempts_student_id_fkey;
        ALTER TABLE public.test_attempts ADD CONSTRAINT test_attempts_student_id_fkey
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'test_progress' AND constraint_name = 'test_progress_student_id_fkey') THEN
        ALTER TABLE public.test_progress DROP CONSTRAINT test_progress_student_id_fkey;
        ALTER TABLE public.test_progress ADD CONSTRAINT test_progress_student_id_fkey
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'daily_attempts' AND constraint_name = 'daily_attempts_student_id_fkey') THEN
        ALTER TABLE public.daily_attempts DROP CONSTRAINT daily_attempts_student_id_fkey;
        ALTER TABLE public.daily_attempts ADD CONSTRAINT daily_attempts_student_id_fkey
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'doubts' AND constraint_name = 'doubts_student_id_fkey') THEN
        ALTER TABLE public.doubts DROP CONSTRAINT doubts_student_id_fkey;
        ALTER TABLE public.doubts ADD CONSTRAINT doubts_student_id_fkey
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'doubts' AND constraint_name = 'doubts_answered_by_fkey') THEN
        ALTER TABLE public.doubts DROP CONSTRAINT doubts_answered_by_fkey;
        ALTER TABLE public.doubts ADD CONSTRAINT doubts_answered_by_fkey
            FOREIGN KEY (answered_by) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE SET NULL;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE table_schema = 'public' AND table_name = 'tutor_messages' AND constraint_name = 'tutor_messages_student_id_fkey') THEN
        ALTER TABLE public.tutor_messages DROP CONSTRAINT tutor_messages_student_id_fkey;
        ALTER TABLE public.tutor_messages ADD CONSTRAINT tutor_messages_student_id_fkey
            FOREIGN KEY (student_id) REFERENCES public.profiles(id) ON UPDATE CASCADE ON DELETE CASCADE;
    END IF;
END $$;


-- 2. Helper function: Create or update an `auth.users` (and `auth.identities`) entry
--    from a `public.profiles` row, returning the canonical user UUID.
CREATE OR REPLACE FUNCTION public.ensure_auth_user_for_profile(
    p_id UUID,
    p_email TEXT,
    p_full_name TEXT,
    p_reg_no TEXT,
    p_role TEXT,
    p_class_level INTEGER,
    p_section TEXT,
    p_subject TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions, pg_temp
AS $$
DECLARE
    v_email TEXT := LOWER(BTRIM(COALESCE(p_email, '')));
    v_user_id UUID := COALESCE(p_id, gen_random_uuid());
    v_existing_id UUID;
    v_meta JSONB;
BEGIN
    IF v_email = '' THEN
        RETURN v_user_id;
    END IF;

    v_meta := jsonb_build_object(
        'full_name', COALESCE(NULLIF(BTRIM(p_full_name), ''), split_part(v_email, '@', 1)),
        'role', COALESCE(NULLIF(BTRIM(p_role), ''), 'student'),
        'reg_no', NULLIF(BTRIM(COALESCE(p_reg_no, '')), ''),
        'class_level', p_class_level,
        'section', p_section,
        'subject', p_subject
    );

    -- Guard against recursive trigger execution when inserting/updating auth.users
    PERFORM set_config('boardprep.syncing_profile', 'true', true);

    -- Check if an auth.users entry already exists with this id or email
    SELECT id INTO v_existing_id
    FROM auth.users
    WHERE id = v_user_id
       OR LOWER(BTRIM(email)) = v_email
    ORDER BY CASE WHEN id = v_user_id THEN 0 ELSE 1 END
    LIMIT 1;

    IF v_existing_id IS NOT NULL THEN
        -- Adopt the existing auth.users ID if no other profile row is using it
        IF v_existing_id <> v_user_id AND NOT EXISTS (
            SELECT 1 FROM public.profiles WHERE id = v_existing_id AND id <> p_id
        ) THEN
            v_user_id := v_existing_id;
        END IF;

        UPDATE auth.users
        SET email = v_email,
            email_confirmed_at = COALESCE(email_confirmed_at, NOW()),
            raw_app_meta_data = COALESCE(raw_app_meta_data, '{"provider":"email","providers":["email"]}'::jsonb),
            raw_user_meta_data = COALESCE(raw_user_meta_data, '{}'::jsonb) || v_meta,
            confirmation_token = COALESCE(confirmation_token, ''),
            recovery_token = COALESCE(recovery_token, ''),
            email_change_token_new = COALESCE(email_change_token_new, ''),
            email_change = COALESCE(email_change, ''),
            updated_at = NOW()
        WHERE id = v_existing_id;
    ELSE
        INSERT INTO auth.users (
            instance_id,
            id,
            aud,
            role,
            email,
            encrypted_password,
            email_confirmed_at,
            raw_app_meta_data,
            raw_user_meta_data,
            created_at,
            updated_at,
            confirmation_token,
            recovery_token,
            email_change_token_new,
            email_change
        ) VALUES (
            '00000000-0000-0000-0000-000000000000',
            v_user_id,
            'authenticated',
            'authenticated',
            v_email,
            crypt(gen_random_uuid()::text || gen_random_uuid()::text, gen_salt('bf')),
            NOW(),
            '{"provider":"email","providers":["email"]}'::jsonb,
            v_meta,
            NOW(),
            NOW(),
            '',
            '',
            '',
            ''
        );
    END IF;

    -- Ensure a matching email identity exists in auth.identities for Supabase Auth / OTP
    BEGIN
        INSERT INTO auth.identities (
            id,
            user_id,
            identity_data,
            provider,
            provider_id,
            last_sign_in_at,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            v_user_id,
            jsonb_build_object(
                'sub', v_user_id::text,
                'email', v_email,
                'email_verified', true,
                'phone_verified', false
            ),
            'email',
            v_user_id::text,
            NOW(),
            NOW(),
            NOW()
        )
        ON CONFLICT (provider_id, provider) DO UPDATE SET
            user_id = EXCLUDED.user_id,
            identity_data = EXCLUDED.identity_data,
            updated_at = NOW();
    EXCEPTION WHEN OTHERS THEN
        NULL;
    END;

    PERFORM set_config('boardprep.syncing_profile', 'false', true);
    RETURN v_user_id;
END;
$$;


-- 3. Trigger on `public.profiles`: Normalize role fields AND auto-create/sync `auth.users`
CREATE OR REPLACE FUNCTION public.enforce_profile_role_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions, pg_temp
AS $$
BEGIN
    -- Normalize id, email, reg_no, and full_name
    NEW.id := COALESCE(NEW.id, gen_random_uuid());

    IF NEW.email IS NOT NULL THEN
        NEW.email := NULLIF(LOWER(BTRIM(NEW.email)), '');
    END IF;

    IF NEW.reg_no IS NOT NULL THEN
        NEW.reg_no := NULLIF(BTRIM(NEW.reg_no), '');
    END IF;

    IF NEW.full_name IS NULL OR BTRIM(NEW.full_name) = '' THEN
        NEW.full_name := COALESCE(NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''), 'Student');
    ELSE
        NEW.full_name := BTRIM(NEW.full_name);
    END IF;

    -- Enforce role-specific columns:
    -- admin -> class, section, and subject are NULL
    -- teacher -> uses `subject` (defaults to 'Mathematics'), `section` = NULL
    -- student -> uses `section` (defaults to 'A'), `subject` = NULL
    IF NEW.role = 'admin' THEN
        NEW.class_level := NULL;
        NEW.section := NULL;
        NEW.subject := NULL;
    ELSIF NEW.role = 'teacher' THEN
        NEW.section := NULL;
        IF NEW.subject IS NULL OR BTRIM(NEW.subject) = '' THEN
            NEW.subject := 'Mathematics';
        ELSE
            NEW.subject := BTRIM(NEW.subject);
        END IF;
    ELSE
        NEW.role := COALESCE(NULLIF(BTRIM(NEW.role), ''), 'student');
        NEW.subject := NULL;
        IF NEW.section IS NULL OR BTRIM(NEW.section) = '' THEN
            NEW.section := 'A';
        ELSE
            NEW.section := BTRIM(NEW.section);
        END IF;
        IF NEW.class_level IS NULL THEN
            NEW.class_level := 10;
        END IF;
    END IF;

    NEW.updated_at := NOW();

    -- Sync this profile row to `auth.users` unless triggered from `handle_new_user()`
    IF COALESCE(current_setting('boardprep.syncing_auth', true), 'false') <> 'true'
       AND NEW.email IS NOT NULL AND NEW.email <> '' THEN
        NEW.id := public.ensure_auth_user_for_profile(
            NEW.id,
            NEW.email,
            NEW.full_name,
            NEW.reg_no,
            NEW.role,
            NEW.class_level,
            NEW.section,
            NEW.subject
        );
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_profile_role_fields ON public.profiles;
CREATE TRIGGER trg_enforce_profile_role_fields
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.enforce_profile_role_fields();

UPDATE public.profiles
SET class_level = NULL, section = NULL, subject = NULL
WHERE role = 'admin';


-- 4. Update `handle_new_user()` (AFTER INSERT ON auth.users) to avoid recursion
--    and cleanly link existing profile rows by email or id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions, pg_temp
AS $$
DECLARE
    v_role TEXT;
    v_section TEXT;
    v_subject TEXT;
    v_class_level INTEGER;
    v_existing_profile_id UUID;
BEGIN
    -- If this auth.users insert was initiated by `public.profiles` trigger, do not loop back
    IF COALESCE(current_setting('boardprep.syncing_profile', true), 'false') = 'true' THEN
        RETURN NEW;
    END IF;

    PERFORM set_config('boardprep.syncing_auth', 'true', true);

    -- Never trust raw_user_meta_data for privileges: every self-service signup
    -- (email OTP) starts as a student. Teachers/admins are promoted by an admin
    -- through an authenticated backend route that updates public.profiles.
    v_role := 'student';

    v_section := COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data->>'section'), ''), 'A');
    v_subject := NULL;
    v_class_level := CASE
        WHEN (NEW.raw_user_meta_data->>'class_level') IN ('10', '12')
        THEN (NEW.raw_user_meta_data->>'class_level')::INTEGER
        ELSE 10
    END;

    -- Check if a profile row already exists for this email
    SELECT id INTO v_existing_profile_id
    FROM public.profiles
    WHERE id = NEW.id
       OR (NEW.email IS NOT NULL AND LOWER(BTRIM(email)) = LOWER(BTRIM(NEW.email)))
    ORDER BY CASE WHEN id = NEW.id THEN 0 ELSE 1 END
    LIMIT 1;

    IF v_existing_profile_id IS NOT NULL THEN
        UPDATE public.profiles
        SET id = NEW.id,
            email = LOWER(BTRIM(NEW.email)),
            reg_no = COALESCE(public.profiles.reg_no, NEW.raw_user_meta_data->>'reg_no'),
            section = CASE WHEN public.profiles.role = 'teacher' THEN NULL ELSE COALESCE(public.profiles.section, v_section) END,
            subject = CASE WHEN public.profiles.role = 'teacher' THEN COALESCE(public.profiles.subject, v_subject) ELSE NULL END,
            updated_at = NOW()
        WHERE id = v_existing_profile_id;
    ELSE
        INSERT INTO public.profiles (id, full_name, email, reg_no, role, class_level, section, subject)
        VALUES (
            NEW.id,
            COALESCE(NULLIF(BTRIM(NEW.raw_user_meta_data->>'full_name'), ''), split_part(NEW.email, '@', 1)),
            LOWER(BTRIM(NEW.email)),
            NEW.raw_user_meta_data->>'reg_no',
            v_role,
            v_class_level,
            v_section,
            v_subject
        )
        ON CONFLICT (id) DO UPDATE SET
            email = EXCLUDED.email,
            reg_no = COALESCE(public.profiles.reg_no, EXCLUDED.reg_no),
            section = CASE WHEN public.profiles.role = 'teacher' THEN NULL ELSE COALESCE(public.profiles.section, EXCLUDED.section) END,
            subject = CASE WHEN public.profiles.role = 'teacher' THEN COALESCE(public.profiles.subject, EXCLUDED.subject) ELSE NULL END;
    END IF;

    PERFORM set_config('boardprep.syncing_auth', 'false', true);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- 5. Backfill all existing `public.profiles` rows into `auth.users` and `auth.identities`
DO $$
DECLARE
    r RECORD;
    v_auth_id UUID;
BEGIN
    FOR r IN
        SELECT id, full_name, email, reg_no, role, class_level, section, subject
        FROM public.profiles
        WHERE email IS NOT NULL AND BTRIM(email) <> ''
    LOOP
        v_auth_id := public.ensure_auth_user_for_profile(
            r.id,
            r.email,
            r.full_name,
            r.reg_no,
            r.role,
            r.class_level,
            r.section,
            r.subject
        );

        IF v_auth_id IS NOT NULL AND v_auth_id <> r.id THEN
            PERFORM set_config('boardprep.syncing_auth', 'true', true);
            UPDATE public.profiles SET id = v_auth_id WHERE id = r.id;
            PERFORM set_config('boardprep.syncing_auth', 'false', true);
        END IF;
    END LOOP;
END;
$$;

-- Rotate any existing predictable default password hashes in auth.users
UPDATE auth.users u
SET encrypted_password = crypt(gen_random_uuid()::text || gen_random_uuid()::text, gen_salt('bf')),
    updated_at = NOW()
FROM public.profiles p
WHERE u.id = p.id
  AND u.encrypted_password IS NOT NULL
  AND u.encrypted_password <> ''
  AND u.encrypted_password = crypt('BoardPrep@' || COALESCE(NULLIF(BTRIM(p.reg_no), ''), '123456'), u.encrypted_password);


-- 6. Update `can_sign_in(p_email, p_reg_no)` so it also guarantees the matched
--    `public.profiles` row is present in `auth.users` right before OTP is sent
CREATE OR REPLACE FUNCTION public.can_sign_in(p_email TEXT, p_reg_no TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions, pg_temp
AS $$
DECLARE
    v_profile RECORD;
    v_auth_id UUID;
BEGIN
    IF p_email IS NULL OR BTRIM(p_email) = '' OR p_reg_no IS NULL OR BTRIM(p_reg_no) = '' THEN
        RETURN FALSE;
    END IF;

    SELECT p.id,
           COALESCE(NULLIF(BTRIM(p.email), ''), u.email) AS email,
           p.full_name,
           p.reg_no,
           p.role,
           p.class_level,
           p.section,
           p.subject
    INTO v_profile
    FROM public.profiles p
    LEFT JOIN auth.users u ON u.id = p.id
    WHERE LOWER(BTRIM(COALESCE(p.email, u.email, ''))) = LOWER(BTRIM(p_email))
      AND p.is_suspended = FALSE
      AND p.reg_no IS NOT NULL
      AND BTRIM(p.reg_no) <> ''
      AND LOWER(BTRIM(p.reg_no)) = LOWER(BTRIM(p_reg_no))
    LIMIT 1;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    -- Ensure the user exists in `auth.users` (and `auth.identities`) so Supabase OTP succeeds
    v_auth_id := public.ensure_auth_user_for_profile(
        v_profile.id,
        v_profile.email,
        v_profile.full_name,
        v_profile.reg_no,
        v_profile.role,
        v_profile.class_level,
        v_profile.section,
        v_profile.subject
    );

    IF v_auth_id IS NOT NULL AND v_auth_id <> v_profile.id THEN
        PERFORM set_config('boardprep.syncing_auth', 'true', true);
        UPDATE public.profiles SET id = v_auth_id WHERE id = v_profile.id;
        PERFORM set_config('boardprep.syncing_auth', 'false', true);
    END IF;

    RETURN TRUE;
END;
$$;

GRANT EXECUTE ON FUNCTION public.can_sign_in(TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION public.can_sign_in(TEXT, TEXT) TO authenticated;
