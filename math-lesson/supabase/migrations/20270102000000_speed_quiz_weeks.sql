-- The quick quiz ranking by week, Monday to Sunday in Thailand, and who won the
-- weeks before. Both are worked out from quiz_results each time, so a new week
-- starts by itself and no round is ever deleted. Like speed_quiz_ranking, which
-- pages still open on an older version go on calling, they read past row level
-- security and so return nothing but usernames, results and whose row is the
-- caller's, and only to someone signed in.
create function public.speed_quiz_week_ranking(p_mode text, p_kind text, p_size integer, p_answer_by text)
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
      and date_trunc('week', q.created_at at time zone 'Asia/Bangkok') = date_trunc('week', now() at time zone 'Asia/Bangkok')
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

-- One row for each winner of each of the last 52 weeks, newest first; level
-- winners each have a row. A week nobody played has none.
create function public.speed_quiz_week_winners(p_mode text, p_kind text, p_size integer, p_answer_by text)
returns table (week_start date, weeks_ago integer, username text, value integer, is_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  with this_week as (
    select date_trunc('week', now() at time zone 'Asia/Bangkok')::date as starts
  ), best as (
    select distinct on (w.starts, q.user_id)
      w.starts,
      q.user_id,
      q.created_at,
      case when p_kind = 'timed' then q.correct_count else q.duration_ms end as value,
      case when p_kind = 'timed' then -q.correct_count else q.duration_ms / 1000 end as score
    from public.quiz_results q
    cross join lateral (select date_trunc('week', q.created_at at time zone 'Asia/Bangkok')::date as starts) w
    where q.mode = p_mode and q.kind = p_kind and q.size = p_size and q.answer_by = p_answer_by
      and case when p_kind = 'timed' then q.correct_count > 0 else q.correct_count = q.size end
    order by w.starts, q.user_id, score, q.created_at
  ), ranked as (
    select b.*, p.username, rank() over (partition by b.starts order by b.score) as place
    from best b
    join public.profiles p on p.id = b.user_id
  )
  select r.starts, (t.starts - r.starts) / 7, r.username, r.value, r.user_id = auth.uid()
  from ranked r
  cross join this_week t
  where r.place = 1 and r.starts < t.starts and r.starts >= t.starts - 52 * 7
  order by r.starts desc, r.created_at, r.user_id;
$$;

revoke all on function public.speed_quiz_week_ranking(text, text, integer, text) from public, anon;
revoke all on function public.speed_quiz_week_winners(text, text, integer, text) from public, anon;
grant execute on function public.speed_quiz_week_ranking(text, text, integer, text) to authenticated, service_role;
grant execute on function public.speed_quiz_week_winners(text, text, integer, text) to authenticated, service_role;
