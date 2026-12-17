DROP POLICY IF EXISTS "Allow authenticated students to read PYQS" ON storage.objects;
CREATE POLICY "Allow authenticated students to read PYQS"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'PYQS');
