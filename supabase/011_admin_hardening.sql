-- 011: Pengerasan panel admin (jalankan SETELAH 010).
-- 1. Kunci kolom profiles.role: user tidak bisa menjadikan dirinya admin lewat REST/anon key.
-- 2. Kode SSO sekali pakai (web utama → domain scraper) menggantikan token di URL.
-- 3. Statistik admin v2: aktif dari last_sign_in_at, drop-off, kampus & jurusan teratas.
-- 4. Analitik: unique_sessions benar-benar dihitung; RPC hanya untuk service_role.
-- Idempoten & aditif.

begin;

-- ─── 1. Guard role ───────────────────────────────────────────────────────────
-- Hanya service_role (scraper admin / server) atau koneksi SQL langsung (postgres, untuk
-- mengangkat admin pertama lewat SQL editor) yang boleh mengubah role.
create or replace function public.guard_profile_role()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  privileged boolean := coalesce(auth.role(), '') = 'service_role'
                        or current_user in ('postgres', 'supabase_admin');
begin
  if privileged then
    return new;
  end if;
  if tg_op = 'INSERT' and new.role is distinct from 'user' then
    raise exception 'role hanya bisa diatur oleh admin' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    raise exception 'role hanya bisa diatur oleh admin' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_guard_role on public.profiles;
create trigger trg_profiles_guard_role
  before insert or update on public.profiles
  for each row execute function public.guard_profile_role();

-- ─── 2. Kode SSO sekali pakai ────────────────────────────────────────────────
create table if not exists public.admin_sso_codes (
  code_hash  text primary key,               -- sha256(code); kode mentah tidak disimpan
  user_id    uuid not null references auth.users(id) on delete cascade,
  expires_at timestamptz not null default now() + interval '60 seconds'
);
alter table public.admin_sso_codes enable row level security;  -- tanpa policy: service_role saja
revoke all on public.admin_sso_codes from anon, authenticated;

-- ─── 2b. Dedupe sesi analitik (dipakai stats & record_page_view) ───────────
-- Satu baris per (hari, path, sesi) hanya untuk dedupe; dibersihkan setelah 2 hari.
create table if not exists public.page_view_sessions (
  date         date not null,
  path         text not null,
  session_hash text not null,
  primary key (date, path, session_hash)
);
create index if not exists page_view_sessions_date_idx on public.page_view_sessions (date);
alter table public.page_view_sessions enable row level security;
revoke all on public.page_view_sessions from anon, authenticated;

-- ─── 3. Statistik admin v2 ───────────────────────────────────────────────────
create or replace function public.admin_dashboard_stats()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total_users',          (select count(*) from profiles),
    'onboarded_users',      (select count(*) from profiles where onboarded_at is not null),
    'dropoff_users',        (select count(*) from profiles where onboarded_at is null),
    'signups_7d',           (select count(*) from profiles where created_at >= now() - interval '7 days'),
    'active_7d',            (select count(*) from auth.users u join profiles p on p.id = u.id
                              where u.last_sign_in_at >= now() - interval '7 days'),
    'banned_users',         (select count(*) from auth.users u join profiles p on p.id = u.id
                              where u.banned_until > now()),
    'with_cv',              (select count(*) from profiles where cv_path is not null),
    'with_embedding',       (select count(*) from profiles where embedding is not null),
    'top_universities',     (
      select coalesce(jsonb_agg(t order by t.users desc), '[]')
      from (
        select initcap(lower(trim(university))) as name, count(*) as users
        from profiles where nullif(trim(university), '') is not null
        group by 1 order by 2 desc limit 8
      ) t
    ),
    'top_majors',           (
      select coalesce(jsonb_agg(t order by t.users desc), '[]')
      from (
        select initcap(lower(trim(major))) as name, count(*) as users
        from profiles where nullif(trim(major), '') is not null
        group by 1 order by 2 desc limit 8
      ) t
    ),
    'total_opportunities',  (select count(*) from opportunities),
    'active_opportunities', (select count(*) from opportunities where status = 'active'),
    'by_category',          (
      select coalesce(jsonb_object_agg(category, cnt), '{}')
      from (select category, count(*) as cnt from opportunities where status = 'active' group by category) t
    ),
    'closing_soon',         (
      select count(*) from opportunities
      where status = 'active' and deadline is not null
        and deadline <= (now() at time zone 'Asia/Jakarta')::date + 7
    ),
    'opportunities_with_embedding', (select count(*) from opportunities where embedding is not null),
    'last_scrape_runs',     (
      select coalesce(jsonb_agg(r order by r.started_at desc), '[]')
      from (
        select started_at, finished_at, extracted, pages, errors,
               coalesce(removed, 0) as removed,
               coalesce(status, case when errors > 0 then 'partial' else 'completed' end) as status
        from scrape_runs order by started_at desc limit 10
      ) r
    ),
    'today_views',          (
      select coalesce(sum(views), 0) from daily_analytics
      where date = (now() at time zone 'Asia/Jakarta')::date
    ),
    'today_sessions',       (
      select count(distinct session_hash) from page_view_sessions
      where date = (now() at time zone 'Asia/Jakarta')::date
    )
  );
$$;

-- ─── 4. Analitik: sesi unik ──────────────────────────────────────────────────
create or replace function public.record_page_view(p_path text, p_session_id text)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_new   integer := 0;
begin
  if p_session_id is not null and length(p_session_id) between 8 and 128 then
    insert into page_view_sessions (date, path, session_hash)
    values (v_today, p_path, p_session_id)
    on conflict do nothing;
    get diagnostics v_new = row_count;
  end if;

  insert into daily_analytics (date, path, views, unique_sessions)
  values (v_today, p_path, 1, v_new)
  on conflict (date, path) do update
    set views = daily_analytics.views + 1,
        unique_sessions = daily_analytics.unique_sessions + v_new;

  if random() < 0.02 then
    delete from page_view_sessions where date < v_today - 1;
  end if;
end;
$$;

-- Supabase memberi EXECUTE ke anon/authenticated secara default: cabut eksplisit.
revoke all on function public.admin_dashboard_stats() from public, anon, authenticated;
revoke all on function public.record_page_view(text, text) from public, anon, authenticated;
grant execute on function public.admin_dashboard_stats() to service_role;
grant execute on function public.record_page_view(text, text) to service_role;

commit;
