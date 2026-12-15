---
name: rls-security-check
description: Security check of the AI Use-Case Tracker before merging. Use before opening or merging a pull request, after any change in supabase/migrations/ or in code that talks to Supabase, or when the user asks for a security / RLS check. Checks RLS, policies, grants, triggers, security definer functions, the frontend and secrets against CLAUDE.md section 7, and reports PASS / FAIL / WARN. Read-only - it never changes files.
---

# RLS security check

Checks that a change keeps the database and the app as safe as CLAUDE.md
(section 7, "Security requirements") demands. **This skill only reads and
reports. Do not edit, commit or run SQL against the database.** If something
fails, report it and ask the user before fixing anything.

## 0. Scope

1. Read `CLAUDE.md` sections 5, 6, 7 and 10. They are the source of truth.
2. Find what changed: `git diff main...HEAD --stat` and the full diff of
   `supabase/` and `src/`. If the branch has no changes (or the user asks for
   a full check), check the whole project instead and say so in the report.
3. Always read **all** migrations in `supabase/migrations/` in order: a later
   migration can undo an earlier one.

## 1. Database (supabase/migrations/)

For every table in the `public` schema:

- [ ] `alter table ... enable row level security` exists.
- [ ] Every action the app needs has a policy, and each policy is `to authenticated`
      (not `public` / `anon`), with `using` and, for insert/update, `with check`.
- [ ] No policy is `using (true)` for anything but reading `departments`.
- [ ] `anon` has no access (`revoke all ... from anon`, no grants to `anon`).
- [ ] Grants to `authenticated` are only what the app uses
      (departments: select; profiles: select, update; use_cases: select, insert, update, delete).

Rules from CLAUDE.md section 7:

- [ ] Employees can read / change / delete only rows where `user_id = auth.uid()`.
- [ ] Managers (`is_manager()`) can read all use cases and update them.
- [ ] `status` and `manager_comment` are protected by the `use_cases_guard`
      trigger (option A): forced to `'Idea'` / `null` on insert by API users,
      and changes by non-managers raise an error.
- [ ] A manager can change only `status` and `manager_comment` on other users' use cases.
- [ ] New profiles are always `role = 'employee'` (`handle_new_user` ignores metadata).
- [ ] `role` cannot be changed through the API (`protect_profile_role` trigger).
- [ ] Every `security definer` function has `set search_path = ''`, uses
      fully qualified names, and returns nothing about other users.
- [ ] Trigger functions that check `current_user` are **not** `security definer`.
- [ ] CHECK constraints exist for `role`, `status` and `hours_saved_per_week >= 0`.
- [ ] No column was added or renamed that is not in CLAUDE.md section 6.
- [ ] An already applied migration was not edited (`git diff main...HEAD` on old
      migration files must be empty); changes come as a new timestamped file.
- [ ] Seed data contains no passwords; demo users have no `encrypted_password`.

## 2. Frontend (src/)

- [ ] Search for `service_role`, `SERVICE_ROLE`, `secret`, `sb_secret_`, long `eyJ...` strings:
      none may appear in `src/`, `public/`, `index.html` or `.env.example`.
- [ ] `src/lib/supabaseClient.js` uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- [ ] Employee code paths (create / edit use case) never send `status`,
      `manager_comment`, `user_id` changes on update, or `role`.
- [ ] Sign-up sends only `full_name` in `options.data`, never `role`.
- [ ] Role checks in React (`profile.role`, `isManager`) only decide what is
      **shown**; nothing relies on them for security. Say so in the report.

## 3. Secrets and git

- [ ] `.env` is in `.gitignore` and not tracked: `git ls-files .env` is empty.
- [ ] `git ls-files` shows no other env, key or credentials files.
- [ ] The diff contains no keys, tokens or passwords.
- [ ] `.env.example` has variable names with empty values only.

Never print the value of a secret in the report; say only where it is.

## 4. Tests

- [ ] `supabase/tests/security_tests.sql` exists and covers every rule above.
- [ ] If the change adds a table, column, policy or trigger: propose the extra
      test(s) for `security_tests.sql` (do not add them without asking).
- [ ] Remind the user to run `security_tests.sql` in the Supabase SQL editor
      after applying migrations; every row must say PASS.

## 5. Report

Reply in the user's language with:

1. **Scope**: branch, what was checked (diff or whole project).
2. A table: `Check | Result | Where (file:line) | Note`, with
   **PASS**, **FAIL** (breaks a CLAUDE.md rule) or **WARN** (not a rule
   break, but worth a look).
3. **Verdict**: "Safe to merge" only if there is no FAIL; otherwise list what
   must be fixed first.
4. What was **not** checked (for example: SQL was not run against the database).

Keep explanations short and in plain language for a beginner.
