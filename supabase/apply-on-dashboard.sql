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
-- Site content (homepage / branding JSON store)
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

drop table if exists public.mock_test_attempts cascade;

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

-- ---------------------------------------------------------------------------
-- Reading practice (passages + questions in Supabase; no JSON content store)
-- ---------------------------------------------------------------------------
create table if not exists public.reading_tests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  slug text unique,
  is_published boolean not null default false,
  mock_category text not null default 'reading'
);

alter table public.reading_tests add column if not exists mock_category text default 'reading';

update public.reading_tests set mock_category = 'reading' where mock_category is null;

alter table public.reading_tests alter column mock_category set default 'reading';
alter table public.reading_tests alter column mock_category set not null;

alter table public.reading_tests drop constraint if exists reading_tests_mock_category_chk;
alter table public.reading_tests add constraint reading_tests_mock_category_chk
  check (mock_category in ('reading', 'listening', 'writing', 'spoken'));

create index if not exists reading_tests_published_idx
  on public.reading_tests (is_published);

create index if not exists reading_tests_mock_category_idx
  on public.reading_tests (mock_category, created_at desc);

alter table public.reading_tests add column if not exists time_limit_minutes int default 60;

update public.reading_tests set time_limit_minutes = 60 where time_limit_minutes is null;

alter table public.reading_tests alter column time_limit_minutes set default 60;
alter table public.reading_tests alter column time_limit_minutes set not null;

alter table public.reading_tests drop constraint if exists reading_tests_time_limit_minutes_chk;
alter table public.reading_tests add constraint reading_tests_time_limit_minutes_chk
  check (time_limit_minutes >= 1 and time_limit_minutes <= 180);

alter table public.reading_tests add column if not exists explanation_pdf_url text not null default '';

drop trigger if exists trg_reading_tests_updated_at on public.reading_tests;
create trigger trg_reading_tests_updated_at
before update on public.reading_tests
for each row
execute function public.set_updated_at();

create table if not exists public.reading_passages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  test_id uuid not null references public.reading_tests (id) on delete cascade,
  title text not null default '',
  passage_text text not null default '',
  passage_image text,
  order_no int not null default 0
);

create index if not exists reading_passages_test_order_idx
  on public.reading_passages (test_id, order_no);

drop trigger if exists trg_reading_passages_updated_at on public.reading_passages;
create trigger trg_reading_passages_updated_at
before update on public.reading_passages
for each row
execute function public.set_updated_at();

create table if not exists public.reading_questions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  passage_id uuid not null references public.reading_passages (id) on delete cascade,
  question_no int not null,
  question_type text not null,
  question_text text not null default '',
  options jsonb,
  correct_answer text not null default '',
  explanation text not null default '',
  order_no int not null default 0,
  constraint reading_questions_type_chk check (
    question_type in (
      'mcq',
      'true_false_not_given',
      'filling_the_gaps',
      'note_completion',
      'short_answer',
      'matching'
    )
  )
);

create index if not exists reading_questions_passage_order_idx
  on public.reading_questions (passage_id, order_no);

drop trigger if exists trg_reading_questions_updated_at on public.reading_questions;
create trigger trg_reading_questions_updated_at
before update on public.reading_questions
for each row
execute function public.set_updated_at();

-- Ensure existing projects also accept newly added question types.
do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'reading_questions_type_chk'
      and conrelid = 'public.reading_questions'::regclass
  ) then
    alter table public.reading_questions
      drop constraint reading_questions_type_chk;
  end if;
end $$;

alter table public.reading_questions
  add constraint reading_questions_type_chk check (
    question_type in (
      'mcq',
      'true_false_not_given',
      'filling_the_gaps',
      'note_completion',
      'short_answer',
      'matching'
    )
  );

alter table public.reading_questions
  add column if not exists question_group_id text null;

create table if not exists public.reading_user_answers (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id bigint references public.student_users (id) on delete set null,
  guest_session_id text,
  question_id uuid not null references public.reading_questions (id) on delete cascade,
  answer text not null default '',
  constraint reading_user_answers_actor_chk check (
    user_id is not null or guest_session_id is not null
  )
);

create unique index if not exists reading_user_answers_user_q_idx
  on public.reading_user_answers (user_id, question_id)
  where user_id is not null;

create unique index if not exists reading_user_answers_guest_q_idx
  on public.reading_user_answers (guest_session_id, question_id)
  where guest_session_id is not null;

create index if not exists reading_user_answers_question_idx
  on public.reading_user_answers (question_id);

create table if not exists public.reading_student_mock_submissions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id bigint not null references public.student_users (id) on delete cascade,
  test_id uuid not null references public.reading_tests (id) on delete cascade,
  correct_count int not null,
  total int not null,
  time_taken_seconds int,
  constraint reading_student_mock_submissions_counts_chk check (
    correct_count >= 0 and total > 0 and correct_count <= total
  ),
  constraint reading_student_mock_submissions_time_chk check (
    time_taken_seconds is null or (time_taken_seconds >= 0 and time_taken_seconds <= 10800)
  )
);

alter table public.reading_student_mock_submissions add column if not exists time_taken_seconds int;

create index if not exists reading_student_mock_submissions_user_created_idx
  on public.reading_student_mock_submissions (user_id, created_at desc);
