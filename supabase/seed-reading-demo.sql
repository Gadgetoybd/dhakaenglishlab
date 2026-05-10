-- Optional demo data for /reading/practice (run after apply-on-dashboard.sql).
-- Safe to run multiple times: uses fixed UUIDs and ON CONFLICT DO NOTHING.

insert into public.reading_tests (id, title, slug, is_published, mock_category)
values (
  'a1111111-1111-4111-8111-111111111111',
  'Demo reading (sample)',
  'demo-reading',
  true,
  'reading'
)
on conflict (id) do nothing;

insert into public.reading_passages (
  id,
  test_id,
  title,
  passage_text,
  passage_image,
  order_no
)
values (
  'a2222222-2222-4222-8222-222222222222',
  'a1111111-1111-4111-8111-111111111111',
  'Sample passage',
  'Many cities are improving public transport to reduce traffic and pollution. Electric buses are becoming common. When services run on time, passengers are more satisfied.',
  null,
  0
)
on conflict (id) do nothing;

insert into public.reading_questions (
  id,
  passage_id,
  question_no,
  question_type,
  question_text,
  options,
  correct_answer,
  explanation,
  order_no
)
values
  (
    'a3333333-3333-4333-8333-333333333331',
    'a2222222-2222-4222-8222-222222222222',
    1,
    'mcq',
    'What is this passage mainly about?',
    '["Urban transport improvements", "Tourism only", "Sports events", "Banking"]'::jsonb,
    'Urban transport improvements',
    'The first sentence introduces the main idea.',
    0
  ),
  (
    'a3333333-3333-4333-8333-333333333332',
    'a2222222-2222-4222-8222-222222222222',
    2,
    'true_false_not_given',
    'Electric buses are mentioned in the passage.',
    null,
    'TRUE',
    'The passage says electric buses are becoming common.',
    1
  ),
  (
    'a3333333-3333-4333-8333-333333333333',
    'a2222222-2222-4222-8222-222222222222',
    3,
    'short_answer',
    'One word: What rises when services run on time?',
    null,
    'satisfaction',
    'The passage links on-time service to passenger satisfaction.',
    2
  )
on conflict (id) do nothing;
