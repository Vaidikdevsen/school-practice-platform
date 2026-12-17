CREATE TABLE IF NOT EXISTS public.papers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    class_level INT NOT NULL,
    subject_id TEXT NOT NULL,
    year INT NOT NULL,
    storage_path TEXT NOT NULL UNIQUE,
    source_label TEXT DEFAULT 'verified-pyq',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.papers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students can read papers metadata"
ON public.papers FOR SELECT
TO authenticated
USING (true);