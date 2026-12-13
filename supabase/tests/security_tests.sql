-- =====================================================================
-- Security tests for the AI Use-Case Tracker database.
-- Run in the Supabase SQL Editor AFTER the three migrations.
--
-- It creates 3 temporary test users, pretends to be each of them
-- (the same way the app/API does), tries allowed and forbidden actions,
-- and shows one row per test with PASS or FAIL.
-- At the end the test users and their data are deleted again.
-- Expected result: every row says PASS.
-- =====================================================================

-- Fixed ids for the test users (deleted at the end)
--   employee 1: ...0e1   employee 2: ...0e2   manager: ...0a1

-- Clean up leftovers from an earlier run
delete from auth.users where id in (
  '00000000-0000-0000-0000-0000000000e1',
  '00000000-0000-0000-0000-0000000000e2',
  '00000000-0000-0000-0000-0000000000a1');
delete from public.departments where name = 'ZZ Test Department';

create temp table test_results (
  nr serial, test text, expected text, result text, details text);

-- Runs one statement as a given user and records PASS/FAIL.
-- p_user = null means "not logged in" (anon).
-- p_expect: 'error'  -> the statement must be refused
--           'rows=N' -> the statement must affect/return N rows
--           'value=X'-> the statement must return the single value X
-- Every test is rolled back, so tests don't affect each other.
create function pg_temp.t(p_test text, p_user uuid, p_sql text, p_expect text)
returns void language plpgsql as $$
declare
  n bigint; v text; outcome text;
begin
  begin
    if p_user is null then
      perform set_config('role', 'anon', true);
      perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    else
      perform set_config('role', 'authenticated', true);
      perform set_config('request.jwt.claims',
        json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
      perform set_config('request.jwt.claim.sub', p_user::text, true);
    end if;

    if p_expect like 'value=%' then
      execute p_sql into v;
      raise exception 'TEST_DONE:value=%', coalesce(v, 'null');
    else
      execute p_sql;
      get diagnostics n = row_count;
      raise exception 'TEST_DONE:rows=%', n;
    end if;
  exception when others then
    -- role and all changes are rolled back here
    if sqlerrm like 'TEST_DONE:%' then
      outcome := substr(sqlerrm, 11);
    else
      outcome := 'error';
    end if;
    insert into test_results(test, expected, result, details)
    values (p_test, p_expect,
            case when outcome = p_expect then 'PASS' else 'FAIL' end,
            case when outcome = 'error' then sqlerrm else outcome end);
  end;
end $$;

-- ---------------------------------------------------------------------
-- Test data (created as admin)
-- ---------------------------------------------------------------------
insert into public.departments (id, name)
values ('00000000-0000-0000-0000-0000000000d9', 'ZZ Test Department');

-- employee 1 tries to sign up as manager via metadata
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000e1', 'test-emp1@example.com', '{"full_name":"Test Emp 1","role":"manager"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'test-emp2@example.com', '{"full_name":"Test Emp 2"}'),
  ('00000000-0000-0000-0000-0000000000a1', 'test-mgr@example.com',  '{"full_name":"Test Manager"}');

insert into test_results(test, expected, result, details)
select 'Sign-up with role=manager in metadata still becomes employee',
       'employee', case when role = 'employee' then 'PASS' else 'FAIL' end, role
from public.profiles where id = '00000000-0000-0000-0000-0000000000e1';

-- admin promotes the manager (this is how real managers are made)
update public.profiles set role = 'manager'
where id = '00000000-0000-0000-0000-0000000000a1';

-- one existing use case owned by employee 1
insert into public.use_cases (id, user_id, title, problem, ai_tool, department_id, hours_saved_per_week)
values ('00000000-0000-0000-0000-000000000c01', '00000000-0000-0000-0000-0000000000e1',
        'Test case', 'Test problem', 'Claude', '00000000-0000-0000-0000-0000000000d9', 2);

-- ---------------------------------------------------------------------
-- Tests
-- ---------------------------------------------------------------------
-- Employee 1
select pg_temp.t('Employee: insert with status "In use" is saved as Idea',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ with ins as (insert into public.use_cases (user_id, title, problem, status, manager_comment)
        values ('00000000-0000-0000-0000-0000000000e1', 'x', 'y', 'In use', 'hack')
        returning status || '/' || coalesce(manager_comment, 'null') as s) select s from ins $q$,
  'value=Idea/null');

select pg_temp.t('Employee: cannot create a use case in someone else''s name',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ insert into public.use_cases (user_id, title, problem)
      values ('00000000-0000-0000-0000-0000000000e2', 'x', 'y') $q$,
  'error');

select pg_temp.t('Employee: cannot change status (direct API)',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ update public.use_cases set status = 'In use' where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'error');

select pg_temp.t('Employee: cannot change manager_comment (direct API)',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ update public.use_cases set manager_comment = 'self-approved' where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'error');

select pg_temp.t('Employee: can edit own title and hours',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ update public.use_cases set title = 'Edited', hours_saved_per_week = 5 where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=1');

select pg_temp.t('Employee: negative hours are refused',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ update public.use_cases set hours_saved_per_week = -1 where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'error');

select pg_temp.t('Employee: cannot promote self to manager',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ update public.profiles set role = 'manager' where id = '00000000-0000-0000-0000-0000000000e1' $q$,
  'error');

select pg_temp.t('Employee: can delete own use case',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ delete from public.use_cases where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=1');

select pg_temp.t('Employee: can read departments',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ select count(*) from public.departments where name = 'ZZ Test Department' $q$,
  'value=1');

select pg_temp.t('Employee: cannot add a department',
  '00000000-0000-0000-0000-0000000000e1',
  $q$ insert into public.departments (name) values ('Hacked') $q$,
  'error');

-- Employee 2 (other user)
select pg_temp.t('Other employee: cannot see employee 1''s use case',
  '00000000-0000-0000-0000-0000000000e2',
  $q$ select count(*) from public.use_cases where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'value=0');

select pg_temp.t('Other employee: cannot edit employee 1''s use case',
  '00000000-0000-0000-0000-0000000000e2',
  $q$ update public.use_cases set title = 'hacked' where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=0');

select pg_temp.t('Other employee: cannot delete employee 1''s use case',
  '00000000-0000-0000-0000-0000000000e2',
  $q$ delete from public.use_cases where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=0');

-- Manager
select pg_temp.t('Manager: can see employee 1''s use case',
  '00000000-0000-0000-0000-0000000000a1',
  $q$ select count(*) from public.use_cases where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'value=1');

select pg_temp.t('Manager: can see author name',
  '00000000-0000-0000-0000-0000000000a1',
  $q$ select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000000e1' $q$,
  'value=Test Emp 1');

select pg_temp.t('Manager: can update status and manager_comment',
  '00000000-0000-0000-0000-0000000000a1',
  $q$ update public.use_cases set status = 'In use', manager_comment = 'Great' where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=1');

select pg_temp.t('Manager: cannot change the title of someone else''s use case',
  '00000000-0000-0000-0000-0000000000a1',
  $q$ update public.use_cases set title = 'changed by manager' where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'error');

select pg_temp.t('Manager: cannot delete someone else''s use case',
  '00000000-0000-0000-0000-0000000000a1',
  $q$ delete from public.use_cases where id = '00000000-0000-0000-0000-000000000c01' $q$,
  'rows=0');

-- Not logged in
select pg_temp.t('Not logged in: cannot read use cases',
  null,
  $q$ select count(*) from public.use_cases $q$,
  'error');

-- RLS switched on everywhere
insert into test_results(test, expected, result, details)
select 'RLS enabled on ' || relname, 'true',
       case when relrowsecurity then 'PASS' else 'FAIL' end, relrowsecurity::text
from pg_class
where relnamespace = 'public'::regnamespace
  and relname in ('departments', 'profiles', 'use_cases');

-- ---------------------------------------------------------------------
-- Clean up test data
-- ---------------------------------------------------------------------
delete from auth.users where id in (
  '00000000-0000-0000-0000-0000000000e1',
  '00000000-0000-0000-0000-0000000000e2',
  '00000000-0000-0000-0000-0000000000a1');
delete from public.departments where id = '00000000-0000-0000-0000-0000000000d9';

-- ---------------------------------------------------------------------
-- Results: every row should say PASS
-- ---------------------------------------------------------------------
select nr, result, test, expected, details from test_results order by nr;
