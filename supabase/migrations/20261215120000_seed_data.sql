-- =====================================================================
-- Migration 5: seed data (sample departments, demo authors, use cases)
--
-- use_cases.user_id -> profiles.id -> auth.users.id, so sample use cases
-- need real users as authors. This migration creates 4 DEMO users:
--   * fixed ids, emails demo1..demo4@example.com, names end in "(demo)"
--   * NO password: they cannot log in, they only exist as authors
--     (so no password ever ends up in git)
--   * their profile is created by the sign-up trigger (role 'employee')
--
-- Runs as an admin (SQL editor / migrations), not as an API user, so the
-- use_cases trigger keeps the sample status and manager_comment values.
--
-- Safe to run more than once: every insert uses ON CONFLICT DO NOTHING.
--
-- To remove ALL demo data again (profiles and use cases are removed
-- automatically through ON DELETE CASCADE):
--   delete from auth.users where id in (
--     'd0000000-0000-4000-8000-000000000001',
--     'd0000000-0000-4000-8000-000000000002',
--     'd0000000-0000-4000-8000-000000000003',
--     'd0000000-0000-4000-8000-000000000004');
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Departments (skipped if a department with that name already exists)
-- ---------------------------------------------------------------------
insert into public.departments (name)
values ('Marketing'), ('Sales'), ('IT'), ('HR')
on conflict (name) do nothing;


-- ---------------------------------------------------------------------
-- 2. Demo authors (no password -> cannot log in)
--    The token columns are set to '' because Supabase Auth expects
--    empty strings there, not NULL.
-- ---------------------------------------------------------------------
insert into auth.users (
  id, instance_id, aud, role, email,
  raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change,
  created_at, updated_at
)
values
  ('d0000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'demo1@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Elena Stojanova (demo)"}',
   '', '', '', '', now(), now()),
  ('d0000000-0000-4000-8000-000000000002', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'demo2@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Marko Petrov (demo)"}',
   '', '', '', '', now(), now()),
  ('d0000000-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'demo3@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Ivana Nikolova (demo)"}',
   '', '', '', '', now(), now()),
  ('d0000000-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
   'demo4@example.com', '{"provider":"email","providers":["email"]}', '{"full_name":"Stefan Iliev (demo)"}',
   '', '', '', '', now(), now())
on conflict (id) do nothing;

-- The sign-up trigger created their profiles; now give each a department.
update public.profiles p
set department_id = d.id
from (values
  ('d0000000-0000-4000-8000-000000000001'::uuid, 'Marketing'),
  ('d0000000-0000-4000-8000-000000000002'::uuid, 'Sales'),
  ('d0000000-0000-4000-8000-000000000003'::uuid, 'IT'),
  ('d0000000-0000-4000-8000-000000000004'::uuid, 'HR')
) as v(user_id, department_name)
join public.departments d on d.name = v.department_name
where p.id = v.user_id;


-- ---------------------------------------------------------------------
-- 3. Twelve sample use cases across all four departments,
--    with every status and every AI tool.
-- ---------------------------------------------------------------------
insert into public.use_cases (
  id, user_id, title, problem, ai_tool, department_id,
  hours_saved_per_week, status, manager_comment, created_at, updated_at
)
select
  v.id, v.user_id, v.title, v.problem, v.ai_tool, d.id,
  v.hours, v.status, v.comment, now() - v.age, now() - v.age
from (values
  -- Marketing (Elena)
  ('d0000000-0000-4000-8000-000000000101'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid,
   'Social media post drafts',
   'Writing weekly LinkedIn and Instagram posts from scratch takes most of Monday.',
   'ChatGPT', 'Marketing', 4.0, 'In use', 'Great results, keep the brand voice guide in the prompt.', interval '40 days'),
  ('d0000000-0000-4000-8000-000000000102'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid,
   'Newsletter summaries',
   'Turning long product updates into a short monthly newsletter is slow.',
   'Claude', 'Marketing', 2.5, 'Testing', 'Try it for two more issues, then report back.', interval '21 days'),
  ('d0000000-0000-4000-8000-000000000103'::uuid, 'd0000000-0000-4000-8000-000000000001'::uuid,
   'Campaign image ideas',
   'Briefing the designer needs mood boards we do not have time to collect.',
   'Gemini', 'Marketing', 1.0, 'Idea', null, interval '3 days'),

  -- Sales (Marko)
  ('d0000000-0000-4000-8000-000000000104'::uuid, 'd0000000-0000-4000-8000-000000000002'::uuid,
   'Follow-up emails after calls',
   'Writing a personal follow-up email after every client call takes 10-15 minutes each.',
   'Copilot', 'Sales', 5.0, 'In use', 'Approved. Please share your template with the team.', interval '35 days'),
  ('d0000000-0000-4000-8000-000000000105'::uuid, 'd0000000-0000-4000-8000-000000000002'::uuid,
   'Meeting notes to CRM',
   'Copying meeting notes into the CRM by hand is repetitive and often forgotten.',
   'Copilot', 'Sales', 3.0, 'Testing', null, interval '14 days'),
  ('d0000000-0000-4000-8000-000000000106'::uuid, 'd0000000-0000-4000-8000-000000000002'::uuid,
   'Automatic price quotes',
   'Customers wait a day for a quote because prices are calculated manually.',
   'ChatGPT', 'Sales', 6.0, 'Rejected', 'Prices must come from the ERP, not from an AI tool.', interval '28 days'),

  -- IT (Ivana)
  ('d0000000-0000-4000-8000-000000000107'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid,
   'Code review helper',
   'Small pull requests wait days for a first review.',
   'Claude', 'IT', 6.0, 'In use', 'Works well as a first pass. A human still approves every merge.', interval '45 days'),
  ('d0000000-0000-4000-8000-000000000108'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid,
   'Helpdesk ticket triage',
   'Every incoming ticket is read and routed by hand.',
   'ChatGPT', 'IT', 4.5, 'Testing', 'Check that no personal data is sent to the tool.', interval '10 days'),
  ('d0000000-0000-4000-8000-000000000109'::uuid, 'd0000000-0000-4000-8000-000000000003'::uuid,
   'Internal documentation search',
   'People ask the same questions because the wiki is hard to search.',
   'Other', 'IT', 2.0, 'Idea', null, interval '1 day'),

  -- HR (Stefan)
  ('d0000000-0000-4000-8000-000000000110'::uuid, 'd0000000-0000-4000-8000-000000000004'::uuid,
   'Job description drafts',
   'Every new job opening needs a job description written from zero.',
   'Claude', 'HR', 3.0, 'In use', 'Good. Keep checking for inclusive language.', interval '30 days'),
  ('d0000000-0000-4000-8000-000000000111'::uuid, 'd0000000-0000-4000-8000-000000000004'::uuid,
   'Onboarding FAQ answers',
   'New employees send HR the same questions in their first weeks.',
   'Gemini', 'HR', 2.0, 'In use', null, interval '25 days'),
  ('d0000000-0000-4000-8000-000000000112'::uuid, 'd0000000-0000-4000-8000-000000000004'::uuid,
   'CV screening',
   'Reading hundreds of CVs for one position takes days.',
   'ChatGPT', 'HR', 8.0, 'Rejected', 'Not allowed: automated screening of candidates is a legal risk.', interval '20 days')
) as v(id, user_id, title, problem, ai_tool, department_name, hours, status, comment, age)
join public.departments d on d.name = v.department_name
on conflict (id) do nothing;
