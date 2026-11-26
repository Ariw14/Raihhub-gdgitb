-- 007: status bookmark (Deadline Tracker), penanda notifikasi, dan dashboard_feed v2.
-- Aditif & idempoten. Kontrak lama dashboard_feed tetap; hanya menambah field.
begin;

alter table bookmarks add column if not exists status text not null default 'ingin_dilamar';
alter table bookmarks drop constraint if exists bookmarks_status_check;
alter table bookmarks add constraint bookmarks_status_check
  check (status in ('ingin_dilamar', 'sudah_dilamar', 'favorit'));

alter table profiles add column if not exists notifications_seen_at timestamptz;

create or replace function public.dashboard_feed(
  p_category public.opp_category default null,
  p_selected_id uuid default null,
  p_saved boolean default false,
  p_detail_only boolean default false
)
returns jsonb
language sql stable security invoker
set search_path = public, extensions
as $$
  with viewer as materialized (
    select p.id, p.full_name, p.major, p.semester, p.interests, p.skills, p.experiences,
           p.preferred_categories, p.pref_locations, p.pref_work_systems, p.pref_compensation,
           p.pref_scope, p.cv_skills, p.cv_domains, p.cv_summary, p.embedding,
           p.notifications_seen_at
    from profiles p
    where p.id = auth.uid() and p.onboarded_at is not null
  ), saved as materialized (
    select b.opportunity_id, b.created_at, b.status, o.domains
    from bookmarks b
    join viewer v on v.id = b.user_id
    join opportunities o on o.id = b.opportunity_id
  ), feed as materialized (
    (
      select o.id, o.updated_at as ordered_at
      from opportunities o
      cross join viewer
      where not p_saved and not p_detail_only
        and o.status = 'active'
        and (o.deadline is null or o.deadline >= (now() at time zone 'Asia/Jakarta')::date)
        and (p_category is null or o.category = p_category)
      order by o.updated_at desc, o.id
      limit 500
    )
    union all
    select s.opportunity_id, s.created_at
    from saved s
    where p_saved and not p_detail_only
  ), list_rows as (
    select f.ordered_at, o.id, o.title, o.category, o.organizer, o.deadline, o.domains, o.tags,
           o.eligible_majors, o.eligible_levels, o.is_general, o.min_semester, o.max_semester,
           o.experience_expected, o.location, o.work_system, o.compensation, o.scope,
           o.summary, o.status, o.updated_at, o.scraped_at,
           case
             when o.embedding is not null and v.embedding is not null
               then round((1 - (o.embedding <=> v.embedding))::numeric, 4)
           end as similarity
    from feed f
    join opportunities o on o.id = f.id
    cross join viewer v
  ), domain_counts as (
    select d.domain, count(*) as hits
    from saved s
    cross join lateral unnest(s.domains) d(domain)
    where d.domain is not null
    group by d.domain
  )
  select jsonb_build_object(
    'profile', (select to_jsonb(v) - 'embedding' from viewer v),
    'items', coalesce((
      select jsonb_agg(to_jsonb(r) - 'ordered_at' order by r.ordered_at desc, r.id)
      from list_rows r
    ), '[]'::jsonb),
    'selected', (
      select to_jsonb(o)
      from viewer
      cross join lateral opportunity_candidates(p_id => p_selected_id, p_limit => 1) o
      where p_selected_id is not null
    ),
    'saved_ids', coalesce((select jsonb_agg(opportunity_id) from saved), '[]'::jsonb),
    'saved_statuses', coalesce((select jsonb_object_agg(opportunity_id, status) from saved), '{}'::jsonb),
    'saved_domains', coalesce((select jsonb_object_agg(domain, hits) from domain_counts), '{}'::jsonb)
  );
$$;

revoke all on function public.dashboard_feed(public.opp_category, uuid, boolean, boolean) from public;
grant execute on function public.dashboard_feed(public.opp_category, uuid, boolean, boolean) to authenticated;

notify pgrst, 'reload schema';

commit;
