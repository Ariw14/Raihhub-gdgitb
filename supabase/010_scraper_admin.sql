begin;

create table if not exists public.user_activity_days (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
alter table public.user_activity_days enable row level security;
revoke all on public.user_activity_days from public, anon, authenticated;
create index if not exists user_activity_days_day_idx on public.user_activity_days (day);

create or replace function public.record_dashboard_activity()
returns void language sql security definer set search_path = ''
as $$
  insert into public.user_activity_days (user_id, day)
  select auth.uid(), (now() at time zone 'Asia/Jakarta')::date
  where auth.uid() is not null
  on conflict do nothing;
$$;
revoke all on function public.record_dashboard_activity() from public, anon;
grant execute on function public.record_dashboard_activity() to authenticated;

create or replace function public.scraper_admin_overview()
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'Asia/Jakarta')::date;
  job jsonb;
begin
  if to_regclass('cron.job') is not null then
    select jsonb_build_object('schedule', schedule, 'active', active)
    into job from cron.job
    where jobname = 'raihhub-scraper' and username = current_user;
  end if;
  return jsonb_build_object(
    'job', job,
    'accounts', (select count(*) from auth.users),
    'newAccounts', (select count(*) from auth.users where created_at >= now() - interval '7 days'),
    'profiles', (select count(*) from public.profiles),
    'activity', (
      select jsonb_build_object(
        'today', count(distinct user_id) filter (where day = today),
        'week', count(distinct user_id) filter (where day >= today - 6),
        'month', count(distinct user_id)
      )
      from public.user_activity_days where day between today - 29 and today
    ),
    'opportunities', (
      select coalesce(jsonb_object_agg(category, total), '{}'::jsonb)
      from (
        select category, count(*) as total from public.opportunities
        where status = 'active' and (deadline is null or deadline >= today)
        group by category
      ) active_opportunities
    ),
    'runs', (
      select coalesce(jsonb_agg(to_jsonb(run) order by run.started_at desc), '[]'::jsonb)
      from (
        select started_at, finished_at, pages, extracted, errors, note
        from public.scrape_runs order by started_at desc limit 20
      ) run
    )
  );
end;
$$;

create or replace function public.scraper_admin_set_schedule(p_hour int, p_minute int)
returns text language plpgsql security definer set search_path = ''
as $$
declare
  target_job bigint;
  schedule_text text;
begin
  if p_hour is null or p_minute is null or p_hour not between 0 and 23 or p_minute not between 0 and 59 then
    raise exception 'Jam WIB tidak valid' using errcode = '22023';
  end if;
  if to_regclass('cron.job') is null then
    raise exception 'Supabase Cron belum dipasang';
  end if;
  select jobid into target_job from cron.job
  where jobname = 'raihhub-scraper' and username = current_user;
  if target_job is null then
    raise exception 'Job raihhub-scraper belum dipasang';
  end if;
  -- Supabase Cron menggunakan UTC. WIB adalah UTC+7 sepanjang tahun.
  schedule_text := format('%s %s * * *', p_minute, (p_hour + 17) % 24);
  perform cron.alter_job(target_job, schedule := schedule_text);
  return schedule_text;
end;
$$;

revoke all on function public.scraper_admin_overview() from public, anon, authenticated;
revoke all on function public.scraper_admin_set_schedule(int, int) from public, anon, authenticated;
grant execute on function public.scraper_admin_overview() to service_role;
grant execute on function public.scraper_admin_set_schedule(int, int) to service_role;
commit;
