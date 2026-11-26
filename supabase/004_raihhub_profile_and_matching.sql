-- =====================================================================
-- 004: RaihHub — biodata lengkap (PRD §4.1.2), atribut peluang untuk
--      skor 5 parameter (PRD §6.2), dan fungsi kandidat rekomendasi.
-- Jalankan di Supabase SQL Editor SETELAH 001, 002, dan 003.
-- Hanya menambah kolom/fungsi; aman dijalankan ulang.
-- =====================================================================

-- ---------- Atribut peluang (diisi scraper lewat ekstraksi AI) ----------
alter table opportunities add column if not exists min_semester        int;
alter table opportunities add column if not exists max_semester        int;
alter table opportunities add column if not exists experience_expected text[] not null default '{}';
alter table opportunities add column if not exists location            text;
alter table opportunities add column if not exists work_system         text;
alter table opportunities add column if not exists compensation        text;
alter table opportunities add column if not exists scope               text;
alter table opportunities add column if not exists benefits            text[] not null default '{}';

do $$ begin
  alter table opportunities add constraint opportunities_semester_range
    check (min_semester is null or max_semester is null or min_semester <= max_semester);
exception when duplicate_object then null; end $$;

do $$ begin
  alter table opportunities add constraint opportunities_work_system_check
    check (work_system is null or work_system in ('remote', 'onsite', 'hybrid'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table opportunities add constraint opportunities_compensation_check
    check (compensation is null or compensation in ('berbayar', 'tidak_berbayar', 'pendanaan_penuh', 'pendanaan_sebagian', 'hadiah'));
exception when duplicate_object then null; end $$;

do $$ begin
  alter table opportunities add constraint opportunities_scope_check
    check (scope is null or scope in ('nasional', 'internasional'));
exception when duplicate_object then null; end $$;

-- Paksa semua halaman dievaluasi ulang di siklus scraper berikutnya agar kolom baru
-- (semester, pengalaman, lokasi, pelaksanaan, kompensasi, cakupan, manfaat) ikut terisi.
update opportunities set content_hash = 'reprocess';

-- ---------- Biodata mahasiswa ----------
-- Kolom lama (full_name, level, major, interests, cv_*) tetap dipakai.
alter table profiles add column if not exists university           text;
alter table profiles add column if not exists faculty              text;
alter table profiles add column if not exists semester             int check (semester between 1 and 14);
alter table profiles add column if not exists entry_year           int;
alter table profiles add column if not exists goals                text[] not null default '{}';
alter table profiles add column if not exists preferred_categories opp_category[] not null default '{}';
alter table profiles add column if not exists skills               jsonb not null default '[]';  -- [{ "name": "python", "level": "pemula|menengah|mahir" }]
alter table profiles add column if not exists experiences          jsonb not null default '[]';  -- [{ "kind": "organisasi|proyek|kompetisi", "title": "...", "description": "..." }]
alter table profiles add column if not exists pref_locations       text[] not null default '{}';
alter table profiles add column if not exists pref_work_systems    text[] not null default '{}';
alter table profiles add column if not exists pref_compensation    text[] not null default '{}';
alter table profiles add column if not exists pref_scope           text[] not null default '{}';
alter table profiles add column if not exists onboarded_at         timestamptz;

-- ---------- Kandidat rekomendasi ----------
-- Mengembalikan peluang beserta kemiripan embedding terhadap profil user.
-- Skor 5 parameter (PRD §6.4) dihitung di web/lib/relevance.mjs agar teruji
-- dan bisa menjelaskan alasan rekomendasi.
-- p_id diisi → hanya satu peluang (halaman detail), termasuk yang sudah lewat.
drop function if exists opportunity_candidates(boolean, int, uuid);
drop function if exists opportunity_candidates(boolean, int, uuid, uuid);

create or replace function opportunity_candidates(
  p_include_expired boolean default false,
  p_limit           int default 500,
  p_id              uuid default null,
  p_user            uuid default auth.uid()
)
returns table (
  id                  uuid,
  title               text,
  category            opp_category,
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
language sql stable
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
  from opportunities o
  left join profiles u
    on u.id = p_user
   and (auth.uid() = p_user or auth.role() = 'service_role')
  where (p_id is null or o.id = p_id)
    and (
      p_id is not null
      or p_include_expired
      or (o.status = 'active' and (o.deadline is null or o.deadline >= current_date))
    )
  order by o.updated_at desc
  limit greatest(least(p_limit, 1000), 1);
$$;

grant execute on function opportunity_candidates(boolean, int, uuid, uuid) to authenticated, service_role;
