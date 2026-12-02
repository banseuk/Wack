-- Supabase SQL Editor에서 실행. 기존 테이블을 삭제하지 않는다.
create table if not exists public.rankings (
  player_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 16),
  highest_wave integer not null default 0 check (highest_wave >= 0),
  reached_at timestamptz not null default now()
);
alter table public.rankings enable row level security;
revoke all on public.rankings from anon, authenticated;
grant select on public.rankings to authenticated;
drop policy if exists ranking_read on public.rankings;
create policy ranking_read on public.rankings for select to authenticated using (true);

-- 본인의 기록만 등록 가능하며 최고 기록은 감소하지 않는다.
create or replace function public.submit_ranking(p_name text, p_wave integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if p_wave is null or p_wave < 0 or p_name is null
     or char_length(trim(p_name)) not between 2 and 16
     or p_name !~ '^[[:alnum:] _-]+$' then
    raise exception 'Invalid ranking';
  end if;
  insert into public.rankings(player_id, display_name, highest_wave)
  values (auth.uid(), trim(p_name), p_wave)
  on conflict (player_id) do update set
    highest_wave = greatest(rankings.highest_wave, excluded.highest_wave),
    reached_at = case when excluded.highest_wave > rankings.highest_wave
      then now() else rankings.reached_at end;
end;
$$;
revoke all on function public.submit_ranking(text, integer) from public, anon;
grant execute on function public.submit_ranking(text, integer) to authenticated;

create or replace function public.read_ranking()
returns table(player_id uuid, display_name text, highest_wave integer, place bigint)
language sql stable security invoker set search_path = '' as $$
  with ranked as (
    select r.*, rank() over (order by r.highest_wave desc) as place,
      row_number() over (order by r.highest_wave desc, r.reached_at, r.player_id) as row_num
    from public.rankings r
  )
  select player_id, display_name, highest_wave, place from ranked
  where row_num <= 20 or player_id = auth.uid()
  order by highest_wave desc, reached_at, player_id;
$$;
revoke all on function public.read_ranking() from public, anon;
grant execute on function public.read_ranking() to authenticated;

do $$ begin
  if not exists (select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rankings') then
    alter publication supabase_realtime add table public.rankings;
  end if;
end $$;
