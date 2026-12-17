-- Ensure REVISION_SHEETS bucket exists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'REVISION_SHEETS',
    'REVISION_SHEETS',
    false,
    52428800,
    ARRAY['application/pdf']
)
ON CONFLICT (id) DO NOTHING;

-- Storage policy allowing signed-in students and teachers to read revision cheat sheets.
-- Anonymous access is intentionally excluded: these are private buckets and the app
-- serves them through server-side signed URLs for authenticated users.
DROP POLICY IF EXISTS "Allow read access for REVISION_SHEETS" ON storage.objects;
CREATE POLICY "Allow read access for REVISION_SHEETS"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id IN ('REVISION_SHEETS', 'revision_sheets', 'PYQS', 'revision', 'cheat-sheets'));

-- Storage policy allowing teachers and admins to upload, update, and delete PDFs in REVISION_SHEETS
DROP POLICY IF EXISTS "Teachers and admins can upload to REVISION_SHEETS" ON storage.objects;
CREATE POLICY "Teachers and admins can upload to REVISION_SHEETS"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (
    bucket_id IN ('REVISION_SHEETS', 'revision_sheets')
    AND public.is_teacher_or_admin()
);

DROP POLICY IF EXISTS "Teachers and admins can update REVISION_SHEETS" ON storage.objects;
CREATE POLICY "Teachers and admins can update REVISION_SHEETS"
ON storage.objects
FOR UPDATE
TO authenticated
USING (
    bucket_id IN ('REVISION_SHEETS', 'revision_sheets')
    AND public.is_teacher_or_admin()
)
WITH CHECK (
    bucket_id IN ('REVISION_SHEETS', 'revision_sheets')
    AND public.is_teacher_or_admin()
);

DROP POLICY IF EXISTS "Teachers and admins can delete from REVISION_SHEETS" ON storage.objects;
CREATE POLICY "Teachers and admins can delete from REVISION_SHEETS"
ON storage.objects
FOR DELETE
TO authenticated
USING (
    bucket_id IN ('REVISION_SHEETS', 'revision_sheets')
    AND public.is_teacher_or_admin()
);
