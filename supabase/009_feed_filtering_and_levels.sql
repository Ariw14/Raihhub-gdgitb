begin;

drop function if exists public.dashboard_feed(public.opp_category, uuid, boolean, boolean);

create or replace function public.dashboard_feed(
  p_category      public.opp_category default null,
  p_selected_id   uuid default null,
  p_saved         boolean default false,
  p_detail_only   boolean default false,
  p_domain        text default null,
  p_level         text default null,
  p_semester      int default null,
  p_work_system   text default null,
  p_compensation  text default null,
  p_location      text default null,
  p_deadline_days int default null,
  p_query         text default null
)
returns jsonb
language sql stable security invoker
set search_path = public, extensions
as $$
  with today_wib as (
    select (now() at time zone 'Asia/Jakarta')::date as d
  ), viewer as materialized (
    select p.id, p.full_name, p.level, p.major, p.semester, p.interests, p.skills, p.experiences,
           p.preferred_categories, p.pref_locations, p.pref_work_systems, p.pref_compensation,
           p.pref_scope, p.cv_skills, p.cv_domains, p.cv_summary, p.embedding,
           p.notifications_seen_at
    from public.profiles p
    where p.id = auth.uid() and p.onboarded_at is not null
  ), saved as materialized (
    select b.opportunity_id, b.created_at, b.status, o.domains
    from public.bookmarks b
    join viewer v on v.id = b.user_id
    join public.opportunities o on o.id = b.opportunity_id
  ), active_count as (
    select count(*)::int as total
    from public.opportunities o
    cross join today_wib t
    where not p_saved and not p_detail_only
      and o.status = 'active'
      and (o.deadline is null or o.deadline >= t.d)
  ), feed as materialized (
    (
      select o.id, o.updated_at as ordered_at
      from public.opportunities o
      cross join viewer
      cross join today_wib t
      where not p_saved and not p_detail_only
        and o.status = 'active'
        and (o.deadline is null or o.deadline >= t.d)
        and (p_category is null or o.category = p_category)
        and (p_domain is null or p_domain = any (o.domains))
        and (p_level is null or cardinality(o.eligible_levels) = 0 or p_level = any (o.eligible_levels))
        and (
          p_semester is null
          or ((o.min_semester is null or p_semester >= o.min_semester)
              and (o.max_semester is null or p_semester <= o.max_semester))
        )
        and (p_work_system is null or o.work_system = p_work_system)
        and (p_compensation is null or o.compensation = p_compensation)
        and (p_location is null or coalesce(o.location, '') ilike '%' || p_location || '%')
        and (p_deadline_days is null or (o.deadline is not null and o.deadline <= t.d + p_deadline_days))
        and (
          p_query is null
          or trim(p_query) = ''
          or not exists (
            select 1
            from unnest(regexp_split_to_array(lower(trim(p_query)), '\s+')) as term
            where term <> ''
              and lower(
                coalesce(o.title, '') || ' ' ||
                coalesce(o.organizer, '') || ' ' ||
                coalesce(o.summary, '') || ' ' ||
                array_to_string(o.tags, ' ') || ' ' ||
                array_to_string(o.domains, ' ')
              ) not like '%' || term || '%'
          )
        )
      order by o.updated_at desc, o.id
      limit 500
    )
    union all
    select s.opportunity_id, s.created_at
    from saved s
    where p_saved and not p_detail_only
  ), list_rows as (
    select f.ordered_at, o.id, o.title, o.category, o.organizer, o.deadline, o.domains, o.tags,
           o.eligible_levels, o.eligible_majors, o.is_general, o.min_semester, o.max_semester,
           o.experience_expected, o.location, o.work_system, o.compensation, o.scope,
           o.summary, o.status, o.updated_at, o.scraped_at,
           case
             when o.embedding is not null and v.embedding is not null
               then round((1 - (o.embedding <=> v.embedding))::numeric, 4)
           end as similarity
    from feed f
    join public.opportunities o on o.id = f.id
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
    'total_active', (select total from active_count),
    'items', coalesce((
      select jsonb_agg(to_jsonb(r) - 'ordered_at' order by r.ordered_at desc, r.id)
      from list_rows r
    ), '[]'::jsonb),
    'selected', (
      select to_jsonb(o)
      from viewer
      cross join lateral public.opportunity_candidates(p_id => p_selected_id, p_limit => 1) o
      where p_selected_id is not null
    ),
    'saved_ids', coalesce((select jsonb_agg(opportunity_id) from saved), '[]'::jsonb),
    'saved_statuses', coalesce((select jsonb_object_agg(opportunity_id, status) from saved), '{}'::jsonb),
    'saved_domains', coalesce((select jsonb_object_agg(domain, hits) from domain_counts), '{}'::jsonb)
  );
$$;

revoke all on function public.dashboard_feed(public.opp_category, uuid, boolean, boolean, text, text, int, text, text, text, int, text) from public, anon;
grant execute on function public.dashboard_feed(public.opp_category, uuid, boolean, boolean, text, text, int, text, text, text, int, text) to authenticated;

create index if not exists opportunities_eligible_levels_idx
  on public.opportunities using gin (eligible_levels);

create index if not exists opportunities_tags_idx
  on public.opportunities using gin (tags);

notify pgrst, 'reload schema';

commit;
