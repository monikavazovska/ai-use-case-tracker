-- =====================================================================
-- Migration 2: helper function and triggers
--
-- Why triggers? Row Level Security decides WHICH ROWS a user may touch,
-- not WHICH COLUMNS. An employee allowed to edit their own use case could
-- otherwise also change status / manager_comment by calling the API
-- directly. These triggers run inside the database on every insert/update,
-- so they protect the data no matter how the request arrives.
--
-- "API user" below means a request coming from the app or the REST API
-- (Postgres role 'authenticated' or 'anon'). Admin work in the Supabase
-- SQL editor runs as a different role and is not blocked, so an admin can
-- still promote someone to manager or load seed data.
-- =====================================================================

-- ---------------------------------------------------------------------
-- is_manager(): true if the logged-in user's profile has role 'manager'.
-- SECURITY DEFINER so it can read profiles without triggering the
-- profiles RLS policies again (which would loop forever).
-- ---------------------------------------------------------------------
create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'manager'
  );
$$;

revoke execute on function public.is_manager() from public, anon;
grant  execute on function public.is_manager() to authenticated;


-- ---------------------------------------------------------------------
-- handle_new_user(): creates a profile automatically on sign-up.
-- The role is HARD-CODED to 'employee'. Anything the user sends in the
-- sign-up metadata (e.g. role: 'manager') is ignored.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    new.raw_user_meta_data ->> 'full_name',
    'employee'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- ---------------------------------------------------------------------
-- protect_profile_role(): users can never change their own role
-- (or anyone's role) through the app/API.
-- Managers are promoted by an admin in the Supabase SQL editor:
--   update public.profiles set role = 'manager' where id = '<user uuid>';
-- ---------------------------------------------------------------------
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('authenticated', 'anon') then
    if new.role is distinct from old.role then
      raise exception 'You are not allowed to change the role.'
        using errcode = '42501';
    end if;
    if new.id is distinct from old.id then
      raise exception 'You are not allowed to change the profile id.'
        using errcode = '42501';
    end if;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role
  before update on public.profiles
  for each row execute function public.protect_profile_role();


-- ---------------------------------------------------------------------
-- use_cases_guard(): protects status and manager_comment.
--
-- On INSERT by an API user:
--   status is always 'Idea', manager_comment is always empty.
-- On UPDATE by an API user:
--   * nobody may change id, user_id or created_at
--   * an employee (non-manager) may NOT change status or manager_comment
--   * a manager editing SOMEONE ELSE's use case may change ONLY
--     status and manager_comment
-- Always: updated_at is set to now() on update.
--
-- Not SECURITY DEFINER on purpose: current_user must show who is calling.
-- ---------------------------------------------------------------------
create or replace function public.use_cases_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  is_api_user boolean := current_user in ('authenticated', 'anon');
begin
  if tg_op = 'INSERT' then
    if is_api_user then
      new.status          := 'Idea';
      new.manager_comment := null;
      new.created_at      := now();
      new.updated_at      := now();
    end if;
    return new;
  end if;

  -- UPDATE
  new.updated_at := now();

  if not is_api_user then
    return new;
  end if;

  if new.id is distinct from old.id
     or new.user_id is distinct from old.user_id
     or new.created_at is distinct from old.created_at then
    raise exception 'id, user_id and created_at cannot be changed.'
      using errcode = '42501';
  end if;

  if public.is_manager() then
    -- Manager reviewing another person's use case: review fields only
    if old.user_id is distinct from auth.uid() and (
         new.title                is distinct from old.title
      or new.problem              is distinct from old.problem
      or new.ai_tool              is distinct from old.ai_tool
      or new.department_id        is distinct from old.department_id
      or new.hours_saved_per_week is distinct from old.hours_saved_per_week
    ) then
      raise exception 'Managers can only change status and manager_comment on other users'' use cases.'
        using errcode = '42501';
    end if;
  else
    -- Employee: review fields are read-only
    if new.status          is distinct from old.status
    or new.manager_comment is distinct from old.manager_comment then
      raise exception 'Only managers can change status or manager_comment.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger use_cases_guard
  before insert or update on public.use_cases
  for each row execute function public.use_cases_guard();
