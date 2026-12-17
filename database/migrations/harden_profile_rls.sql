-- High-severity hardening for public.profiles.
--
-- 1. Students could rewrite identity fields (email, reg_no) on their own row because the
--    UPDATE policy only pinned `role`. That allows email/registration-number spoofing.
-- 2. Email and registration numbers had no uniqueness guarantee, so duplicate accounts
--    could exist and `can_sign_in` (which matches by email) could pick the wrong row.
-- 3. The SECURITY DEFINER helper functions lacked a fixed search_path.
--
-- This migration is safe to run on existing databases: the unique indexes are only
-- created when the current data has no duplicates.

-- 1. Pin search_path on the role helpers.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_teacher()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'teacher'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

CREATE OR REPLACE FUNCTION public.is_teacher_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role IN ('teacher', 'admin')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp;

-- 2. Students may only change full_name, class_level and section on their own profile.
--    role, email and reg_no are immutable from the client.
DROP POLICY IF EXISTS "Users can update own basic profile" ON public.profiles;
CREATE POLICY "Users can update own basic profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id)
    WITH CHECK (
        auth.uid() = id
        AND role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid())
        AND email IS NOT DISTINCT FROM (SELECT p.email FROM public.profiles p WHERE p.id = auth.uid())
        AND reg_no IS NOT DISTINCT FROM (SELECT p.reg_no FROM public.profiles p WHERE p.id = auth.uid())
    );

-- 3. Case-insensitive uniqueness for email and registration number.
--    If legacy duplicates exist, skip index creation (with a notice) instead of
--    failing the whole migration runner.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'profiles_email_unique') THEN
        BEGIN
            CREATE UNIQUE INDEX profiles_email_unique
                ON public.profiles (LOWER(BTRIM(email)))
                WHERE email IS NOT NULL AND BTRIM(email) <> '';
        EXCEPTION WHEN unique_violation THEN
            RAISE NOTICE 'Skipping profiles_email_unique: duplicate emails already exist. Clean them up, then re-run this migration.';
        END;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'profiles_reg_no_unique') THEN
        BEGIN
            CREATE UNIQUE INDEX profiles_reg_no_unique
                ON public.profiles (LOWER(BTRIM(reg_no)))
                WHERE reg_no IS NOT NULL AND BTRIM(reg_no) <> '';
        EXCEPTION WHEN unique_violation THEN
            RAISE NOTICE 'Skipping profiles_reg_no_unique: duplicate registration numbers already exist. Clean them up, then re-run this migration.';
        END;
    END IF;
END $$;
