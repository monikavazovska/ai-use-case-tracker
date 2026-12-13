-- =====================================================================
-- Migration 3: Row Level Security
-- RLS is enabled on every table. With RLS on, nothing is allowed unless
-- a policy below allows it. Policies are only for logged-in users
-- ('authenticated'); anonymous visitors get no access at all.
-- =====================================================================

alter table public.departments enable row level security;
alter table public.profiles    enable row level security;
alter table public.use_cases   enable row level security;

-- Anonymous (not logged in) visitors get no table access
revoke all on public.departments from anon;
revoke all on public.profiles    from anon;
revoke all on public.use_cases   from anon;


-- ---------------------------------------------------------------------
-- departments: every logged-in user can read. Nobody can change them
-- from the app (they are managed through migrations / SQL editor).
-- ---------------------------------------------------------------------
create policy "departments: authenticated can read"
  on public.departments
  for select
  to authenticated
  using (true);


-- ---------------------------------------------------------------------
-- profiles
--   read:   your own profile; managers can read all (for author names)
--   update: only your own profile (role is protected by a trigger)
--   insert: none from the app; the sign-up trigger creates profiles
--   delete: none from the app
-- ---------------------------------------------------------------------
create policy "profiles: read own or manager reads all"
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()) or (select public.is_manager()));

create policy "profiles: update own"
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));


-- ---------------------------------------------------------------------
-- use_cases
--   read:   own use cases; managers read all
--   insert: only as yourself (user_id must be your id)
--   update: own use cases; managers any (the trigger limits WHICH
--           columns each of them may change)
--   delete: only your own use cases
-- ---------------------------------------------------------------------
create policy "use_cases: read own or manager reads all"
  on public.use_cases
  for select
  to authenticated
  using (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: insert own"
  on public.use_cases
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy "use_cases: update own or manager"
  on public.use_cases
  for update
  to authenticated
  using      (user_id = (select auth.uid()) or (select public.is_manager()))
  with check (user_id = (select auth.uid()) or (select public.is_manager()));

create policy "use_cases: delete own"
  on public.use_cases
  for delete
  to authenticated
  using (user_id = (select auth.uid()));
