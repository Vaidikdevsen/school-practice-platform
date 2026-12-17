-- Suspension with a reason.
-- A suspended account now carries the reason (the "charges") that the admin or teacher wrote, who did it, and when,
-- so the student can be told why at sign-in. is_suspended itself already exists.
-- Only the server (service role) writes these columns.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspension_reason TEXT;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMPTZ;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS suspended_by TEXT;

-- The browser must not be able to edit them, even on its own profile row.
REVOKE UPDATE (suspension_reason, suspended_at, suspended_by) ON public.profiles FROM anon, authenticated;
