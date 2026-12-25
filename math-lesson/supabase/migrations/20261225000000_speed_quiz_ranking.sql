-- The quick quiz ranking: everyone's best round of one drill. Fixed-count rounds
-- rank by time and only when every answer was right; timed ones by right answers.
-- It reads past row level security, so it returns nothing but the username, the
-- result and whose row is the caller's, and only to someone signed in. Times rank
-- by the whole second, which is what the page shows, so equal times share a place.
create function public.speed_quiz_ranking(p_mode text, p_kind text, p_size integer, p_answer_by text)
returns table (place bigint, username text, value integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with best as (
    select distinct on (q.user_id)
      q.user_id,
      q.created_at,
      case when p_kind = 'timed' then q.correct_count else q.duration_ms end as value,
      case when p_kind = 'timed' then -q.correct_count else q.duration_ms / 1000 end as score
    from public.quiz_results q
    where q.mode = p_mode and q.kind = p_kind and q.size = p_size and q.answer_by = p_answer_by
      and case when p_kind = 'timed' then q.correct_count > 0 else q.correct_count = q.size end
    order by q.user_id, score, q.created_at
  ), ranked as (
    select
      rank() over (order by b.score) as place,
      row_number() over (order by b.score, b.created_at, b.user_id) as line,
      p.username,
      b.value,
      b.user_id = auth.uid() as is_me
    from best b
    join public.profiles p on p.id = b.user_id
  )
  -- the first five, the caller, and whoever is just ahead of the caller
  select r.place, r.username, r.value, r.is_me
  from ranked r
  where r.line <= 5
    or r.line between (select m.line - 1 from ranked m where m.is_me) and (select m.line from ranked m where m.is_me)
  order by r.line;
$$;

revoke all on function public.speed_quiz_ranking(text, text, integer, text) from public, anon;
grant execute on function public.speed_quiz_ranking(text, text, integer, text) to authenticated, service_role;
