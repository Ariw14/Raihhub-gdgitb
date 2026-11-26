begin;

drop function if exists public.get_feed(public.opp_category, int, int, uuid);
drop function if exists public.get_feed(uuid, public.opp_category, int, int);

create or replace function public.set_updated_at() returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function public.expire_opportunities() returns int
language sql
set search_path = public
as $$
  with expired_rows as (
    update public.opportunities
    set status = 'expired'
    where status = 'active'
      and deadline < (now() at time zone 'Asia/Jakarta')::date
    returning 1
  )
  select count(*)::int from expired_rows;
$$;

revoke all on function public.expire_opportunities() from public, anon, authenticated;
grant execute on function public.expire_opportunities() to service_role;

create or replace function public.opportunity_candidates(
  p_include_expired boolean default false,
  p_limit           int default 500,
  p_id              uuid default null,
  p_user            uuid default auth.uid()
)
returns table (
  id                  uuid,
  title               text,
  category            public.opp_category,
  organizer           text,
  deadline            date,
  domains             text[],
  tags                text[],
  eligible_levels     text[],
  eligible_majors     text[],
  is_general          boolean,
  min_semester        int,
  max_semester        int,
  experience_expected text[],
  location            text,
  work_system         text,
  compensation        text,
  scope               text,
  summary             text,
  requirements        text[],
  benefits            text[],
  registration_url    text,
  official_url        text,
  source_url          text,
  status              text,
  scraped_at          timestamptz,
  updated_at          timestamptz,
  similarity          numeric
)
language sql stable security invoker
set search_path = public, extensions
as $$
  select
    o.id, o.title, o.category, o.organizer, o.deadline, o.domains, o.tags,
    o.eligible_levels, o.eligible_majors, o.is_general, o.min_semester, o.max_semester,
    o.experience_expected, o.location, o.work_system, o.compensation, o.scope,
    o.summary, o.requirements, o.benefits, o.registration_url, o.official_url, o.source_url,
    o.status, o.scraped_at, o.updated_at,
    case
      when o.embedding is null or u.embedding is null then null
      else round((1 - (o.embedding <=> u.embedding))::numeric, 4)
    end
  from public.opportunities o
  left join public.profiles u
    on u.id = p_user
   and (auth.uid() = p_user or auth.role() = 'service_role')
  where (p_id is null or o.id = p_id)
    and (
      p_id is not null
      or p_include_expired
      or (o.status = 'active' and (o.deadline is null or o.deadline >= (now() at time zone 'Asia/Jakarta')::date))
    )
  order by o.updated_at desc
  limit greatest(least(p_limit, 1000), 1);
$$;

revoke all on function public.opportunity_candidates(boolean, int, uuid, uuid) from public, anon;
grant execute on function public.opportunity_candidates(boolean, int, uuid, uuid) to authenticated, service_role;

drop policy if exists "opportunities public read" on public.opportunities;
drop policy if exists "opportunities authenticated read" on public.opportunities;
create policy "opportunities authenticated read" on public.opportunities
  for select to authenticated using (true);

drop policy if exists "own interactions" on public.interactions;
drop policy if exists "own interactions select" on public.interactions;
drop policy if exists "own interactions insert" on public.interactions;
create policy "own interactions select" on public.interactions
  for select to authenticated using (auth.uid() = user_id);
create policy "own interactions insert" on public.interactions
  for insert to authenticated with check (auth.uid() = user_id);

notify pgrst, 'reload schema';

commit;
