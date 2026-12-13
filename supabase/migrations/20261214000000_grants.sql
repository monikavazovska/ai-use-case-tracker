-- =====================================================================
-- Migration 4: table privileges (GRANTs)
--
-- Newer Supabase projects do not automatically give the API roles access
-- to new tables. Without these GRANTs every request from the app fails
-- with "permission denied", before RLS is even checked.
--
-- Two layers work together:
--   1. GRANT  = which kinds of actions a role may attempt on a table at all
--   2. RLS    = which ROWS a user may see/change (policies in migration 3)
--   (+ triggers in migration 2 protect specific COLUMNS)
--
-- We grant only what the app needs, and only to logged-in users.
-- Anonymous visitors ('anon') get nothing.
-- =====================================================================

grant usage on schema public to authenticated;

-- departments: read only (dropdowns, dashboard)
grant select on public.departments to authenticated;

-- profiles: read (own / all for managers) and update own profile.
-- No insert (the sign-up trigger creates profiles), no delete.
grant select, update on public.profiles to authenticated;

-- use_cases: full CRUD; RLS + the guard trigger decide what is allowed
grant select, insert, update, delete on public.use_cases to authenticated;
