-- 012: Sinkronkan interval panel admin dengan job Supabase Cron `raihhub-scraper`.
-- Jalankan SETELAH 011 dan setelah job dipasang lewat scraper/ops/schedule-supabase.sql.
--
-- Interval → jadwal pg_cron (UTC; WIB = UTC+7):
--   3 jam  → 0 */3 * * *    (00, 03, 06, … WIB)
--   6 jam  → 0 */6 * * *    (01, 07, 13, 19 WIB)
--   12 jam → 0 5,17 * * *   (00.00 & 12.00 WIB)
--   24 jam → 0 17 * * *     (00.00 WIB)
--   18 jam → 0 * * * *      (18 tidak membagi 24: cek tiap jam, scraper jalan bila next_run_at lewat)
-- Job memanggil POST /cron/tick; scraper tetap memeriksa next_run_at, jadi tidak ada scrape ganda.

begin;

create or replace function public.scraper_cron_expression(p_hours int)
returns text language sql immutable
as $$
  select case p_hours
    when 3 then '0 */3 * * *'
    when 6 then '0 */6 * * *'
    when 12 then '0 5,17 * * *'
    when 18 then '0 * * * *'
    when 24 then '0 17 * * *'
  end;
$$;

create or replace function public.scraper_admin_apply_schedule(p_hours int, p_enabled boolean, p_user uuid default null)
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_expr   text := public.scraper_cron_expression(p_hours);
  v_last   timestamptz;
  v_next   timestamptz;
  v_job    bigint;
  v_synced boolean := false;
  v_command text := $cmd$
  select net.http_post(
    url := rtrim(endpoint.decrypted_secret, '/') || '/cron/tick',
    headers := jsonb_build_object('Content-Type', 'application/json', 'X-Scraper-Secret', credential.decrypted_secret),
    timeout_milliseconds := 115000
  )
  from vault.decrypted_secrets endpoint
  cross join vault.decrypted_secrets credential
  where endpoint.name = 'raihhub_scraper_url'
    and credential.name = 'raihhub_scraper_admin_secret';
  $cmd$;
begin
  if v_expr is null then
    raise exception 'Interval harus 3, 6, 12, 18, atau 24 jam' using errcode = '22023';
  end if;

  select last_run_at into v_last from scraper_settings where id = 1;
  v_next := case when p_enabled
    then greatest(now(), coalesce(v_last, now()) + make_interval(hours => p_hours))
    else null end;

  insert into scraper_settings (id, interval_hours, cron_enabled, next_run_at, updated_at, updated_by)
  values (1, p_hours, p_enabled, v_next, now(), p_user)
  on conflict (id) do update
    set interval_hours = excluded.interval_hours,
        cron_enabled   = excluded.cron_enabled,
        next_run_at    = excluded.next_run_at,
        updated_at     = excluded.updated_at,
        updated_by     = excluded.updated_by;

  if to_regclass('cron.job') is not null then
    select jobid into v_job from cron.job where jobname = 'raihhub-scraper' limit 1;
    if v_job is not null then
      perform cron.alter_job(v_job, schedule := v_expr, command := v_command, active := p_enabled);
      v_synced := true;
    end if;
  end if;

  return jsonb_build_object('schedule', v_expr, 'active', p_enabled, 'next_run_at', v_next, 'synced', v_synced);
end;
$$;

create or replace function public.scraper_admin_cron_status()
returns jsonb language plpgsql security definer set search_path = public
as $$
declare
  v_job record;
  v_runs jsonb := '[]';
begin
  if to_regclass('cron.job') is null then
    return jsonb_build_object('installed', false);
  end if;
  select jobid, schedule, active into v_job from cron.job where jobname = 'raihhub-scraper' limit 1;
  if v_job.jobid is null then
    return jsonb_build_object('installed', true, 'job', null);
  end if;
  if to_regclass('cron.job_run_details') is not null then
    select coalesce(jsonb_agg(r order by r.start_time desc), '[]') into v_runs
    from (
      select status, start_time, end_time, left(return_message, 160) as message
      from cron.job_run_details where jobid = v_job.jobid
      order by start_time desc limit 8
    ) r;
  end if;
  return jsonb_build_object(
    'installed', true,
    'job', jsonb_build_object('schedule', v_job.schedule, 'active', v_job.active),
    'runs', v_runs
  );
end;
$$;

-- Deret harian untuk grafik dashboard: tampilan, sesi unik, user aktif (bila tabel tersedia).
create or replace function public.admin_daily_series(p_days int default 14)
returns jsonb language plpgsql stable security definer set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_days  int := least(greatest(coalesce(p_days, 14), 7), 60);
  v_has_activity boolean := to_regclass('public.user_activity_days') is not null;
  v_result jsonb;
begin
  execute format($q$
    select coalesce(jsonb_agg(jsonb_build_object(
      'day', d.day, 'views', coalesce(a.views, 0), 'sessions', coalesce(a.sessions, 0),
      'active', coalesce(u.active, 0), 'signups', coalesce(s.signups, 0)) order by d.day), '[]')
    from (select g::date as day from generate_series($1 - ($2 - 1), $1, interval '1 day') g) d
    left join (select date, sum(views) views, sum(unique_sessions) sessions from daily_analytics group by date) a on a.date = d.day
    left join (%s) u on u.day = d.day
    left join (select (created_at at time zone 'Asia/Jakarta')::date as day, count(*) signups from profiles group by 1) s on s.day = d.day
  $q$, case when v_has_activity
         then 'select day, count(*) active from user_activity_days group by day'
         else 'select null::date as day, 0 as active where false' end)
  into v_result using v_today, v_days;
  return v_result;
end;
$$;

revoke all on function public.scraper_admin_apply_schedule(int, boolean, uuid) from public, anon, authenticated;
revoke all on function public.scraper_admin_cron_status() from public, anon, authenticated;
revoke all on function public.admin_daily_series(int) from public, anon, authenticated;
grant execute on function public.scraper_admin_apply_schedule(int, boolean, uuid) to service_role;
grant execute on function public.scraper_admin_cron_status() to service_role;
grant execute on function public.admin_daily_series(int) to service_role;

commit;
