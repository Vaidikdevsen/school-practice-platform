-- Low/medium hardening: private storage buckets must not be readable anonymously.
--
-- `database/policies/revision_policies.sql` is skipped on databases where it was already
-- applied, so this migration re-creates the read policy for existing deployments.
-- Signed-in users keep read access; the `anon` role no longer can read these buckets.
--
-- The buckets themselves are private (public = false), so the app serves files through
-- server-side signed URLs for authenticated users.

DROP POLICY IF EXISTS "Allow read access for REVISION_SHEETS" ON storage.objects;
CREATE POLICY "Allow read access for REVISION_SHEETS"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id IN ('REVISION_SHEETS', 'revision_sheets', 'PYQS', 'revision', 'cheat-sheets'));
