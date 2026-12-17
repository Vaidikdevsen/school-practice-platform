# BoardPrep: Security

Stack: one Next.js app (`webapp/`: pages plus API route handlers) and Supabase (Auth, Postgres, Storage).

**Rule:** never trust the frontend. The database and backend enforce security; the frontend only makes it pleasant.

## Do

1. Use `@supabase/supabase-js` and Supabase email OTP for login. Let Supabase manage sessions.
2. Turn on Row Level Security on **every** table, with explicit policies:
   - Students: read and insert only their own `test_attempts` and `attempt_answers`.
   - Students: no access at all to `question_answers` (answer keys).
3. Store the role in `profiles`, changed only by an admin. Never trust role data from user-editable metadata.
4. Score tests on the server so answer keys never reach the browser.
5. Keep keys in `.env`. Only `NEXT_PUBLIC_*` values reach the browser; everything else is read by server code alone. Commit only `.env.example`.
6. Use only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in frontend code.
7. Use Next.js middleware to redirect signed-out users to `/login`. This is for a smooth experience, not protection.
8. Write RLS tests: prove a student cannot read other students' data or any answer key.

## Do not

1. Never put the `service_role` key in a client component or in any file that is committed. It lives only in `.env` and is read only by `webapp/src/config/supabaseAdmin.ts`.
2. Never hardcode keys or URLs in components.
3. Never filter sensitive data in React. Let RLS return only what the user may see.
4. Never write custom OTP or password logic.
5. Never disable RLS to make a query work. Fix the policy.
6. Never store OTPs or passwords in `localStorage` or `sessionStorage`.
7. Never use a role check in the browser as the only protection.

## Student data

BoardPrep stores emails of students, who may be under 18. Before real students sign in:
- Publish a Privacy Policy and Terms of Service.
- Collect only what is needed (email, name, class).
- Get school or parent consent as the law requires.

## Deployment checks

- **Turn off public sign-ups in Supabase Auth** (Authentication → Providers → Email → disable "Allow new users to sign up"). `can_sign_in` is checked by the sign-in screen, but it cannot stop someone creating an account directly through Supabase Auth. Accounts must come from the school list only.
- **Never set `BOARDPREP_DEMO_LOGIN=1` on a public server.** It is a local demo flag; `start.sh` / `start.bat` set it for local runs and print a warning. Without it, the build rejects `009` and `Bearer admin`.
- **Run `npm run migrate` after pulling.** It applies the column grants that hide QOTD answer keys and `daily_questions.sample_answer` from browser roles.

## Tool tips for the team

- **RLS (Row Level Security):** the database checks who is asking before it returns each row. Even if the frontend asks for everything, the database only returns the rows that belong to that user.
- **anon key vs service_role key:** the anon key is a guest pass and is safe in the browser because RLS still applies. The service_role key skips RLS, so it must stay on the server.
- **Why have route guards if RLS is the real security?** Guards give a smooth experience. They redirect a signed-out person who types a signed-in page address instead of showing an error.

## Checklist before marking a feature done

- [ ] New tables have RLS enabled and explicit policies
- [ ] RLS tests pass
- [ ] No keys in code; `.env.local` is ignored
- [ ] `service_role` is absent from the frontend
- [ ] Login uses Supabase Auth only
- [ ] Answer keys are not readable by students
