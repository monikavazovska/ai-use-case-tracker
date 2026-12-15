# CLAUDE.md — AI Use-Case Tracker

This file gives Claude Code (and humans) the context, rules and conventions for this repository.
**The project specification in this file is the source of truth.** If a request conflicts with it, stop and ask.

---

## 1. Project purpose

A web app for the **AI Implementers Academy** where:

- **Employees** log AI use cases from their work (what problem, which AI tool, how many hours it saves per week).
- **Managers** review all use cases, set their status and leave a comment.
- The app **reports weekly hours saved**, broken down by AI tool and by department.

Current phase: **database schema and authentication are done; next: use case features.**

---

## 2. Tech stack

| Layer          | Choice                                                     |
|----------------|------------------------------------------------------------|
| Build tool     | Vite                                                       |
| UI library     | React                                                      |
| Language       | **JavaScript** (not TypeScript — keep it simple for now)   |
| Styling        | Tailwind CSS                                               |
| Auth + DB      | Supabase (Postgres + Supabase Auth), via `@supabase/supabase-js` |
| Hosting        | Netlify, deployed automatically from GitHub `main`         |

Do not add other frameworks, state libraries, UI kits or backends without asking first.
Do **not** use Lovable. The app is built with Claude Code.

---

## 3. Commands

```bash
npm install      # install dependencies
npm run dev      # start local dev server (Vite)
npm run build    # production build into dist/
```

Netlify build settings: build command `npm run build`, publish directory `dist`.

---

## 4. Folder structure (planned)

```
/
├── CLAUDE.md
├── .env                  # local secrets — NEVER committed (in .gitignore)
├── .env.example          # variable NAMES only, no values
├── .gitignore
├── index.html
├── package.json
├── public/
│   └── _redirects        # exactly: /* /index.html 200
├── src/
│   ├── components/       # reusable UI components (forms, tables, footer, ...)
│   ├── pages/            # page-level components (Login, MyUseCases, Review, Dashboard, ...)
│   └── lib/              # Supabase client (supabaseClient.js) and helpers
├── supabase/
│   └── migrations/       # ALL SQL: tables, functions, triggers, RLS policies, seed data
└── .claude/
    └── skills/
        └── <skill-name>/SKILL.md   # at least one custom skill, used at least once
```

---

## 5. Environment variables

| Name                     | Where used     | Notes                                      |
|--------------------------|----------------|--------------------------------------------|
| `VITE_SUPABASE_URL`      | frontend       | Supabase project URL                       |
| `VITE_SUPABASE_ANON_KEY` | frontend       | Supabase **anon / publishable** key only   |

Rules:
- `.env` is listed in `.gitignore` and is never committed.
- `.env.example` contains the variable names with empty values.
- The same two variables are set in Netlify → Site settings → Environment variables.
- **Never** put the `service_role` key (or any secret key) in frontend code, in `.env` used by Vite, in Netlify env vars for the frontend, or in git. Anything prefixed `VITE_` is shipped to the browser and is public.
- The anon key is safe to expose **only because RLS protects the data**. Security lives in the database, not in the React code.

---

## 6. Database schema (exact names — do not rename or add columns)

All tables live in the `public` schema. **Do not invent columns.** If a feature seems to need a new column, stop and ask.

### `departments`
| Column | Type | Notes        |
|--------|------|--------------|
| id     | uuid | primary key  |
| name   | text |              |

### `profiles`
| Column        | Type        | Notes                                                   |
|---------------|-------------|---------------------------------------------------------|
| id            | uuid        | primary key, references `auth.users(id)`                |
| full_name     | text        |                                                         |
| department_id | uuid        | references `departments(id)`                            |
| role          | text        | default `'employee'`; allowed: `'employee'`, `'manager'` |
| created_at    | timestamptz |                                                         |

### `use_cases`
| Column               | Type        | Notes                                                              |
|----------------------|-------------|--------------------------------------------------------------------|
| id                   | uuid        | primary key                                                        |
| user_id              | uuid        | references `profiles(id)`                                          |
| title                | text        | required (NOT NULL)                                                |
| problem              | text        | required (NOT NULL)                                                |
| ai_tool              | text        | UI offers: ChatGPT, Claude, Copilot, Gemini, Other                 |
| department_id        | uuid        | department of the use case                                         |
| hours_saved_per_week | numeric     | must be `>= 0` (CHECK constraint)                                  |
| status               | text        | `'Idea'`, `'Testing'`, `'In use'`, `'Rejected'`; default `'Idea'`   |
| manager_comment      | text        | optional                                                           |
| created_at           | timestamptz |                                                                    |
| updated_at           | timestamptz | kept current by a trigger on update                                |

Enforce allowed values in the database with `CHECK` constraints (role, status, hours), not only in the UI.

---

## 7. Security requirements (highest priority)

Correctness and database security come **before** visual polish.

1. **Row Level Security is enabled on every table** (`departments`, `profiles`, `use_cases`).
2. **Employees** may read, create, edit and delete **only their own** use cases (`user_id = auth.uid()`).
3. **Employees must not be able to change `status` or `manager_comment`** — not through the UI and **not through direct API requests** (someone can call the Supabase REST API with the anon key and their own login token, skipping our React code entirely).
4. **Managers** may read **all** use cases and update `status` and `manager_comment`.
5. **New profiles always get role `employee`.** Users can never promote themselves (not on sign-up, not by updating their profile).
6. **All authenticated users may read `departments`.**
7. Only the anon/publishable key in the frontend. Never the `service_role` key.
8. Never bypass RLS (no service-role calls from the client, no `security definer` functions that return other users' data without their own checks).

### Planned approach (to be confirmed before implementing)

- **Profile creation:** a trigger on `auth.users` (`after insert`) creates the `profiles` row and **hard-codes `role = 'employee'`**. It must ignore any role sent in sign-up metadata.
- **Role protection:** a `before update` trigger on `profiles` rejects any change to `role` made by a normal logged-in user. Managers are promoted manually by an admin in the Supabase SQL editor / dashboard.
- **Manager check helper:** a small `is_manager()` SQL function (`security definer`, `stable`, fixed `search_path`) that returns true if the current user's profile has `role = 'manager'`. Used inside RLS policies. It is `security definer` so policies on `profiles` don't recursively call themselves.
- **`profiles` RLS:** users can read their own profile; managers can read all profiles (needed to show author names). Users may update only their own row (and the trigger blocks role changes).
- **`use_cases` RLS (sketch):**
  - SELECT: `user_id = auth.uid()` OR `is_manager()`
  - INSERT: `user_id = auth.uid()`
  - UPDATE: `user_id = auth.uid()` OR `is_manager()` (with matching `WITH CHECK`)
  - DELETE: `user_id = auth.uid()`
- **`departments` RLS:** SELECT for `authenticated`. No insert/update/delete from the client (departments are seeded through migrations).

### Protecting employee-immutable columns — EXPLAIN OPTIONS BEFORE IMPLEMENTING

RLS works on **rows**, not **columns**: if a policy lets an employee update their row, by default they can update every column in it. So `status` and `manager_comment` need extra protection. Before writing this SQL, Claude must explain these options in plain language and wait for approval:

- **Option A — `BEFORE INSERT/UPDATE` trigger (likely recommendation).**
  A trigger function on `use_cases` checks `is_manager()`:
  - For non-managers on INSERT: force `status = 'Idea'` and `manager_comment = NULL`.
  - For non-managers on UPDATE: if `status` or `manager_comment` changed, raise an error (or silently keep the old values).
  - For managers editing someone else's row: allow only `status` and `manager_comment` to change.
  - Also sets `updated_at = now()`.
  Pros: one place, works for all clients, easy to test. Cons: logic lives in a function you must read to understand.
- **Option B — column-level privileges (`REVOKE UPDATE (status, manager_comment) ... FROM authenticated`).**
  Simple, but employees and managers both use the same Postgres role (`authenticated`), so this blocks managers too. Managers would then need Option C.
- **Option C — a dedicated RPC function for reviews** (e.g. `review_use_case(id, status, comment)`), `security definer`, that checks `is_manager()` itself, combined with Option B.
  Pros: very explicit "only this function can set status". Cons: more moving parts; a security-definer function must be written carefully.

Whatever is chosen must be verified by trying the forbidden action **directly via the API** as an employee and confirming it fails.

---

## 8. Application features (to build later, one branch each)

**Authentication** (`feature/auth`)
- Sign up, log in, log out with email + password (Supabase Auth).

**Employee** (`feature/use-case-form`)
- List own use cases, newest first (`created_at desc`).
- Create, edit, delete own use cases.
- See each use case's status and manager comment (read-only for them).
- Create/edit form fields:
  - title (required)
  - problem (required)
  - AI tool dropdown: ChatGPT, Claude, Copilot, Gemini, Other
  - department (dropdown loaded from the `departments` table)
  - hours saved per week (number, 0 or more)

**Manager review** (`feature/manager-review`)
- See all use cases with author names (from `profiles.full_name`).
- Filter by status and by department.
- Update status and manager comment.

**Manager dashboard** (`feature/dashboard`)
- Total weekly hours saved — **only use cases with status `In use`**.
- Count of use cases per status.
- Hours saved per department.
- Most used AI tools.

**Other**
- Footer on every page with a link to the GitHub repository.
- Seed data: **at least 10 sample use cases across at least 3 departments**, stored as a migration.
  Note: `use_cases.user_id` → `profiles.id` → `auth.users.id`, so sample use cases need real (test) users to exist first. Plan the seeding approach and explain it before writing it.

---

## 9. Git & GitHub workflow

- `main` must always be deployable. Netlify deploys from `main`.
- Work on a **feature branch** per feature, e.g.:
  `feature/auth`, `feature/use-case-form`, `feature/manager-review`, `feature/dashboard`
  (plus e.g. `feature/database-schema`, `chore/project-setup` as needed).
- Merge into `main` **only through GitHub pull requests**.
- Commit often, with clear messages describing what changed and why, e.g.
  `Add RLS policies for use_cases`, `Add employee use case form`.
- Never commit `.env`, keys, tokens or passwords. Check `git status` / the diff before committing.

## 10. Supabase migrations

- All SQL (tables, constraints, functions, triggers, RLS policies, seed data) goes in `supabase/migrations/` as timestamped files, e.g. `20261214120000_create_tables.sql`.
- Never change the database only by clicking in the dashboard without also saving the SQL as a migration.
- Do not edit a migration that has already been applied; add a new one instead.

## 11. Netlify deployment

- Live site: https://ai-use-case-tracker-monika.netlify.app/
- Connected to the GitHub repo; deploys from `main`.
- `public/_redirects` must contain exactly:
  ```
  /* /index.html 200
  ```
  (This makes page refreshes on routes like `/dashboard` work in a single-page app.)
- Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Netlify environment variables.
- Supabase → Authentication → URL Configuration (done):
  - Site URL: `https://ai-use-case-tracker-monika.netlify.app`
  - Redirect URLs: `http://localhost:5173` (for local development with `npm run dev`)

## 12. Custom Claude skill

- Create at least one skill at `.claude/skills/<skill-name>/SKILL.md` and use it at least once during the project.
- Good candidates: a skill for writing a new Supabase migration with RLS, or a skill for a security check of RLS policies before merging.
- **Done:** `.claude/skills/rls-security-check/SKILL.md` — read-only security check (RLS, policies, grants, triggers, frontend, secrets) against section 7, with a PASS / FAIL / WARN report. Run it before every merge with `/rls-security-check` (start Claude Code in the project folder so the skill is found).

---

## 13. How Claude should work in this repo

1. **The specification above is the source of truth.** Don't add features, columns, tables or libraries that aren't in it without asking.
2. **Correctness, database security and working functionality come before visual polish.**
3. **Never put secrets in source code or commit them.**
4. **Never invent database columns or bypass RLS.**
5. **Explain important decisions in plain language for a beginner** — say what was done and why, avoid unexplained jargon.
6. **Before any significant change, explain the plan and wait for approval.** Significant = new feature, schema/RLS/trigger changes, new dependency, restructuring files, anything touching security or deployment.
7. Work on the correct feature branch; never commit directly to `main`.
8. After building something, say how to test it — including at least one test that an employee **cannot** do something forbidden.
9. Keep changes small and focused; one feature per branch/PR.

## 14. Definition of done (per feature)

- [ ] Works locally with `npm run dev`; `npm run build` succeeds.
- [ ] RLS still enabled on all tables; forbidden actions fail when tried directly via the API.
- [ ] No secrets in the diff.
- [ ] Any SQL is saved in `supabase/migrations/`.
- [ ] Merged into `main` via a pull request; Netlify deploy succeeds.

## 15. Progress

- [x] CLAUDE.md created
- [x] Project setup (Vite + React + Tailwind, Supabase client, `.env.example`, `_redirects`)
- [x] Database schema, triggers and RLS (migrations)
- [x] Custom skill (`rls-security-check`)
- [x] feature/auth
- [x] feature/use-case-form
- [x] feature/manager-review
- [x] feature/dashboard
- [x] Seed data (10+ use cases, 3+ departments)
- [x] Footer with GitHub link
- [x] Netlify deployment from `main` (https://ai-use-case-tracker-monika.netlify.app/)
