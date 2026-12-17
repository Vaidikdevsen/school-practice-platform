-- ============================================================================
-- Migration: harden_remaining_security.sql
-- Consolidates remaining RLS policies, password hash rotation, can_sign_in()
-- hardening, profile suspension persistence, and revision sheet publish flags.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Enable RLS & Add Policies for public.tutor_messages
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

-- 2. Ensure is_suspended exists on public.profiles & is_published exists on public.revision_sheets
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.revision_sheets ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT TRUE;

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

-- 3. Remove Predictable Default Passwords in ensure_auth_user_for_profile() & Rotate Existing Hashes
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

-- Rotate any existing auth.users.encrypted_password that matches the predictable default
UPDATE auth.users u
SET encrypted_password = crypt(gen_random_uuid()::text || gen_random_uuid()::text, gen_salt('bf')),
    updated_at = NOW()
FROM public.profiles p
WHERE u.id = p.id
  AND u.encrypted_password IS NOT NULL
  AND u.encrypted_password <> ''
  AND u.encrypted_password = crypt('BoardPrep@' || COALESCE(NULLIF(BTRIM(p.reg_no), ''), '123456'), u.encrypted_password);

-- 4. Harden public.can_sign_in(p_email, p_reg_no)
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

-- 5. Restrict public.announcements RLS Policy to Active & Unexpired Rows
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
