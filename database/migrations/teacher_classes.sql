-- Which classes (e.g. 10-A, 12-C) each teacher teaches. Managed by admins in the Users screen.
-- Teachers with no rows here see all classes. Only the server (service role) reads or writes this table.
CREATE TABLE IF NOT EXISTS public.teacher_classes (
    teacher_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    class_label TEXT NOT NULL CHECK (class_label ~ '^(10|12)-[A-Z0-9]{1,3}$'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (teacher_id, class_label)
);

ALTER TABLE public.teacher_classes ENABLE ROW LEVEL SECURITY;
