# API

All calls go to the website at `/api/...`, which forwards them to the backend. Send `Authorization: Bearer <session token>` for signed-in calls.

| Call | Who | What it does |
|---|---|---|
| `GET /api/pyqs` | anyone | The list of previous-year papers |
| `POST /api/pyqs/view` `{ paperId }` | signed-in student | A 10 minute link to open one paper |
| `POST /api/revision/view` `{ chapterSlug, classLevel, subjectSlug, pdfUrl }` | anyone / student | Resolves signed Supabase Storage URL for revision cheat sheet PDF |
| `GET /api/revision/pdf?chapter=...&class=...&subject=...` | anyone | Redirects (302) directly to signed Supabase Storage PDF or local fallback |
| `GET /api/doubts` | student | The student's own doubts |
| `POST /api/doubts` `{ classLevel, subjectId, text }` | student | Post a doubt (10 to 600 characters) |
| `DELETE /api/doubts` `{ id }` | student | Delete the student's own doubt |
| `PATCH /api/doubts` `{ id, answer }` | admin | Answer a doubt |
| `GET /api/tutor?classLevel=10` | anyone | Saved chat (if signed in) and starter questions |
| `POST /api/tutor` `{ question, classLevel }` | anyone | Ask the AI tutor. Gemini when a key is set, otherwise the sample-question matcher. Rate limited. |
| `DELETE /api/tutor` | student | Clear the chat history |
| `GET /api/admin/doubts` | admin | Every student's doubts, open first |
| `PATCH /api/admin/doubts` `{ id, answer }` | admin | Answer a doubt |
| `POST /api/admin/login` `{ key }` | anyone with the key | Start an 8 hour admin session (cookie) |
| `GET /api/admin/login` | anyone | Is there a valid admin session? |
| `DELETE /api/admin/login` | anyone | End the admin session |

"Admin" means a valid admin-key session cookie, or a signed-in person whose `profiles.role` is `admin`.

Errors are always `{ "error": "plain words" }` with a matching status (400, 401, 403, 404, 429, 500).
