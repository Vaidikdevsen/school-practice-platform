-- Security fix: never take a user's role from raw_user_meta_data.
--
-- Before this migration, `handle_new_user()` copied `raw_user_meta_data->>'role'`
-- into public.profiles. Because the Supabase anon key is public and self-signup can
-- be triggered directly against Supabase Auth, anyone could sign up with
-- `data: { "role": "admin" }` and receive an admin profile. RLS policies trust that
-- role, so this was a full privilege escalation.
--
-- From now on every self-service signup starts as a student. Teachers and admins are
-- only created/promoted by the backend with the service-role key
-- (backend/src/functions/adminUsers.ts), which explicitly upserts the profile role.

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

    -- Privilege level is never taken from user-controlled metadata.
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
