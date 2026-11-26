-- 010: Admin Panel Infrastructure
-- Menambahkan: role admin di profiles, tabel scraper_settings, daily_analytics
-- Idempoten & aditif – aman dijalankan ulang berkali-kali.

begin;

-- ─── 1. Role admin di tabel profiles ─────────────────────────────────────────
alter table public.profiles
  add column if not exists role text not null default 'user'
    check (role in ('user', 'admin'));

-- ─── 2. Kolom status di tabel scrape_runs (jika belum ada) ────────────────────
alter table public.scrape_runs
  add column if not exists status text default 'completed';

-- ─── 3. Pengaturan scraper yang bisa diubah dari dashboard admin ─────────────
create table if not exists public.scraper_settings (
  id              smallint primary key default 1 check (id = 1), -- hanya 1 baris
  interval_hours  smallint not null default 12 check (interval_hours in (3, 6, 12, 18, 24)),
  last_run_at     timestamptz,
  next_run_at     timestamptz,
  cron_enabled    boolean not null default true,
  updated_at      timestamptz not null default now(),
  updated_by      uuid references auth.users(id)
);

-- Seed baris pengaturan default jika belum ada
insert into public.scraper_settings (id, interval_hours, cron_enabled)
values (1, 12, true)
on conflict (id) do nothing;

-- ─── 4. Analitik kunjungan harian (agregasi – hemat row) ─────────────────────
create table if not exists public.daily_analytics (
  date            date not null,
  path            text not null,
  views           integer not null default 0,
  unique_sessions integer not null default 0,
  primary key (date, path)
);

-- Fungsi increment kunjungan (dipanggil oleh web Next.js)
create or replace function public.record_page_view(
  p_path          text,
  p_session_id    text  -- hash unik per sesi (tidak simpan PII)
)
returns void
language plpgsql security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
begin
  insert into public.daily_analytics (date, path, views, unique_sessions)
  values (v_today, p_path, 1, 1)
  on conflict (date, path) do update
    set views = public.daily_analytics.views + 1;
end;
$$;

-- ─── 5. RLS: tabel admin diamankan ───────────────────────────────────────────
alter table public.scraper_settings enable row level security;
alter table public.daily_analytics  enable row level security;

-- Drop policy lama jika ada agar tidak bentrok saat run ulang
drop policy if exists "admin only" on public.scraper_settings;
create policy "admin only" on public.scraper_settings
  using (false) with check (false);

drop policy if exists "admin only" on public.daily_analytics;
create policy "admin only" on public.daily_analytics
  using (false) with check (false);

-- ─── 6. Helper: statistik ringkas untuk dashboard ────────────────────────────
create or replace function public.admin_dashboard_stats()
returns jsonb
language sql stable security definer
set search_path = public
as $$
  select jsonb_build_object(
    -- Pengguna
    'total_users',          (select count(*) from profiles),
    'onboarded_users',      (select count(*) from profiles where onboarded_at is not null),
    'active_7d',            (select count(*) from profiles where updated_at >= now() - interval '7 days'),
    'with_cv',              (select count(*) from profiles where cv_path is not null),
    'with_embedding',       (select count(*) from profiles where embedding is not null),
    -- Peluang
    'total_opportunities',  (select count(*) from opportunities),
    'active_opportunities', (select count(*) from opportunities where status = 'active'),
    'by_category',          (
      select jsonb_object_agg(category, cnt)
      from (
        select category, count(*) as cnt
        from opportunities where status = 'active'
        group by category
      ) t
    ),
    'closing_soon',         (
      select count(*) from opportunities
      where status = 'active'
        and deadline is not null
        and deadline <= (now() at time zone 'Asia/Jakarta')::date + 7
    ),
    'with_embedding',       (select count(*) from opportunities where embedding is not null),
    -- Scraper: gunakan fallback jika kolom status null / belum terisi
    'last_scrape_runs',     (
      select coalesce(jsonb_agg(r order by r.started_at desc), '[]')
      from (
        select started_at, finished_at, extracted, pages, errors,
               coalesce(removed, 0) as removed,
               coalesce(status, case when errors > 0 then 'partial' else 'completed' end) as status
        from scrape_runs
        order by started_at desc
        limit 10
      ) r
    ),
    -- Analitik hari ini
    'today_views',          (
      select coalesce(sum(views), 0)
      from daily_analytics
      where date = (now() at time zone 'Asia/Jakarta')::date
    ),
    'today_top_pages',      (
      select coalesce(jsonb_agg(p order by p.views desc), '[]')
      from (
        select path, views
        from daily_analytics
        where date = (now() at time zone 'Asia/Jakarta')::date
        order by views desc limit 5
      ) p
    )
  );
$$;

revoke all on function public.admin_dashboard_stats() from public;
revoke all on function public.record_page_view(text, text) from public;
grant execute on function public.record_page_view(text, text) to authenticated, anon;

commit;
