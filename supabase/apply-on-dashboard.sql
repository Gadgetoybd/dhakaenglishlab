-- Dhaka English Lab — full schema bootstrap. Idempotent: safe to run repeatedly.
-- Apply via: SUPABASE_ACCESS_TOKEN='sbp_xxx' npm run db:apply
-- Or paste into Supabase Dashboard → SQL Editor and Run.

-- ---------------------------------------------------------------------------
-- Shared updated_at trigger function
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Site content (homepage / branding / mock tests JSON store)
-- ---------------------------------------------------------------------------
create table if not exists public.site_content (
  id bigint primary key,
  content jsonb not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_site_content_updated_at on public.site_content;
create trigger trg_site_content_updated_at
before update on public.site_content
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Live courses (admin manages, used by admissions FK)
-- ---------------------------------------------------------------------------
create table if not exists public.live_courses (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  description text not null default '',
  schedule_summary text not null default '',
  price_bdt numeric(10,2) not null default 0 check (price_bdt >= 0),
  meeting_link text not null default '',
  sort_order int not null default 0,
  is_published boolean not null default false,
  accepting_admissions boolean not null default true
);

drop trigger if exists trg_live_courses_updated_at on public.live_courses;
create trigger trg_live_courses_updated_at
before update on public.live_courses
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Admissions (paid course applications, distinct from course_leads)
-- ---------------------------------------------------------------------------
create table if not exists public.admissions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  student_name text not null,
  email text not null,
  phone text not null,
  course_name text not null,
  payment_method text not null check (payment_method in ('bkash', 'nagad', 'upay', 'rocket')),
  sender_number text not null,
  transaction_id text not null,
  paid_amount numeric(10,2) not null check (paid_amount > 0),
  note text not null default '',
  status text not null default 'payment_submitted' check (
    status in ('payment_submitted', 'payment_verified', 'admission_confirmed', 'rejected')
  ),
  verified_by text,
  verification_note text,
  live_course_id bigint references public.live_courses (id) on delete set null
);

alter table public.admissions
  add column if not exists live_course_id bigint references public.live_courses (id) on delete set null;

drop trigger if exists trg_admissions_updated_at on public.admissions;
create trigger trg_admissions_updated_at
before update on public.admissions
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Student users (auth)
-- ---------------------------------------------------------------------------
create table if not exists public.student_users (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  full_name text not null,
  email text not null unique,
  password_hash text not null,
  last_login_at timestamptz
);

drop trigger if exists trg_student_users_updated_at on public.student_users;
create trigger trg_student_users_updated_at
before update on public.student_users
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Newsletter subscriptions (homepage form)
-- ---------------------------------------------------------------------------
create table if not exists public.newsletter_subscriptions (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  email text not null unique
);

drop trigger if exists trg_newsletter_subscriptions_updated_at on public.newsletter_subscriptions;
create trigger trg_newsletter_subscriptions_updated_at
before update on public.newsletter_subscriptions
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Mock test attempts (student sessions / scores)
-- ---------------------------------------------------------------------------
create table if not exists public.mock_test_attempts (
  id text primary key,
  test_id text not null,
  student_id bigint not null,
  started_at timestamptz not null,
  submitted_at timestamptz,
  expires_at timestamptz not null,
  status text not null default 'in_progress',
  answers jsonb not null default '[]'::jsonb,
  section_results jsonb,
  total_earned_marks numeric,
  total_marks numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists mock_test_attempts_student_idx
  on public.mock_test_attempts (student_id);

create index if not exists mock_test_attempts_test_idx
  on public.mock_test_attempts (test_id);

drop trigger if exists trg_mock_test_attempts_updated_at on public.mock_test_attempts;
create trigger trg_mock_test_attempts_updated_at
before update on public.mock_test_attempts
for each row
execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Course leads (IELTS landing inquiries + optional payment fields)
-- ---------------------------------------------------------------------------
create table if not exists public.course_leads (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  source text not null default 'ielts_reading',
  full_name text not null,
  phone text not null,
  email text,
  current_level text,
  target_band text,
  reason text,
  message text,
  status text not null default 'new',
  admin_note text,
  payment_method text,
  sender_number text,
  transaction_id text,
  paid_amount numeric,
  verified_by text,
  verification_note text
);

alter table public.course_leads
  add column if not exists payment_method text,
  add column if not exists sender_number text,
  add column if not exists transaction_id text,
  add column if not exists paid_amount numeric,
  add column if not exists verified_by text,
  add column if not exists verification_note text;

drop trigger if exists trg_course_leads_updated_at on public.course_leads;
create trigger trg_course_leads_updated_at
before update on public.course_leads
for each row
execute function public.set_updated_at();
