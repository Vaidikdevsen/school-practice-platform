============================================================
 BoardPrep Revision PDF & Storage Bucket Fix
============================================================

This package fixes the revision PDF opening issue ("Invalid" error)
when using Supabase Storage buckets for PDFs:

1. Automatic Supabase Signed URL Resolution:
   - Added backend service (backend/src/services/revisionService.ts) and handlers
     (backend/src/functions/revision.ts) that generate secure signed URLs for
     revision PDFs stored in Supabase buckets (bypassing RLS and preventing
     "Invalid key", "Invalid JWT", and path format errors).
   - Automatically inspects candidate buckets (REVISION_STORAGE_BUCKET,
     "revision", "cheat-sheets", "revision-sheets", "PYQS", "papers", "pdfs")
     and resolves lowercase, capitalized, and nested path structures.
   - Falls back gracefully to local static files when offline or if the file
     is served locally.

2. Robust Frontend Client & Direct Redirect:
   - SheetShelf now uses the client helper (frontend/src/lib/revisionClient.ts)
     and direct redirect route (/api/revision/pdf) to open PDFs safely in a
     new tab without breaking or triggering popup blockers.
   - Added an embedded on-screen PDF viewer at /student/revision/view.

3. Supabase Storage Policies:
   - Added database/policies/revision_policies.sql to allow authenticated
     students to read revision materials from Supabase Storage buckets. 

HOW TO USE:
1. Extract the contents of this zip directly into your project root folder:
   C:\Users\ellor\OneDrive\Pictures\Documents\projects\school-practice-platform\
   (Allow it to replace existing files when prompted).

2. (Optional) In your .env.local:
   You can specify your custom bucket name if different from default:
   REVISION_STORAGE_BUCKET=your-bucket-name

3. Run your normal launcher:
   start.bat
   (Or start.bat dev)
============================================================
