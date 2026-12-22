-- How a quick quiz round was answered. Tapping one of three choices is faster
-- than typing and can be guessed, so the two never share a best time. Rounds
-- saved before this, and by pages still open on an older version, were typed.
alter table public.quiz_results
  add column answer_by text not null default 'typed'
  check (answer_by in ('typed', 'choice'));
