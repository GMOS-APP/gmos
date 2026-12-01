-- Admin signup insights: signals the admin console uses to tell real signups from
-- fake ones. Additive only — a new nullable column and two new functions.

-- 1. Country the browser was in at signup (from Vercel's geo header, relayed by
--    the client once). Self-reported, so it's an insight, not a security control.
alter table public.user_profiles add column if not exists signup_country text;

-- 2. Lets a brand-new user record their signup country exactly once. RLS has no
--    UPDATE policy on user_profiles (users can't touch plan/is_admin), so this
--    narrow SECURITY DEFINER function is the only write path: own row, only while
--    the column is still empty, only in the first day, only a 2-letter code.
create or replace function public.record_signup_country(p_country text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_country is null or p_country !~ '^[A-Z]{2}$' then
    return;
  end if;
  update public.user_profiles
     set signup_country = p_country
   where id = (select auth.uid())
     and signup_country is null
     and created_at > now() - interval '1 day';
end;
$$;

revoke all on function public.record_signup_country(text) from public, anon;
grant execute on function public.record_signup_country(text) to authenticated;

-- 3. Per-user signals for the admin Users page, for a page of user ids:
--    where they signed up from (IP + browser), how often they've signed in, how
--    many distinct days they've been active, and their content counts split into
--    total vs. their own (excluding the auto-created demo campaign). Counts only —
--    never any content. Callable by the service role only (admin-api), because it
--    reads the auth schema.
create or replace function public.admin_user_insights(p_user_ids uuid[])
returns table (
  user_id uuid,
  signup_ip text,
  signup_user_agent text,
  login_count integer,
  active_days integer,
  last_active_at timestamptz,
  campaigns integer,
  entities integer,
  sessions integer,
  own_campaigns integer,
  own_entities integer,
  own_sessions integer
)
language sql
stable
security definer
set search_path = ''
as $$
  with ids as (
    select distinct unnest(p_user_ids) as id
  ),
  audit as (
    select a.payload ->> 'actor_id' as actor,
           a.payload ->> 'action' as action,
           a.ip_address,
           a.created_at
      from auth.audit_log_entries a
     where a.payload ->> 'actor_id' in (select id::text from ids)
  ),
  audit_agg as (
    select actor,
           count(*) filter (where action = 'login') as logins,
           max(created_at) as last_event,
           (array_agg(nullif(ip_address, '') order by created_at)
              filter (where action = 'user_signedup' and nullif(ip_address, '') is not null))[1] as signup_ip
      from audit
     group by actor
  ),
  sess as (
    select s.user_id,
           max(greatest(s.refreshed_at at time zone 'UTC', s.updated_at, s.created_at)) as last_refresh,
           (array_agg(host(s.ip) order by s.created_at) filter (where s.ip is not null))[1] as first_ip,
           (array_agg(s.user_agent order by s.created_at) filter (where nullif(s.user_agent, '') is not null))[1] as first_ua
      from auth.sessions s
     where s.user_id in (select id from ids)
     group by s.user_id
  ),
  camp as (
    select c.created_by as uid,
           count(*) as total,
           count(*) filter (where not coalesce(c.is_demo, false)) as own
      from public.campaigns c
     where c.created_by in (select id from ids)
     group by c.created_by
  ),
  ent as (
    select w.created_by as uid,
           count(*) as total,
           count(*) filter (where not coalesce(c.is_demo, false)) as own
      from public.world_entities w
      left join public.campaigns c on c.id = w.campaign_id
     where w.created_by in (select id from ids)
     group by w.created_by
  ),
  ses as (
    select x.created_by as uid,
           count(*) as total,
           count(*) filter (where not coalesce(c.is_demo, false)) as own
      from public.sessions x
      left join public.campaigns c on c.id = x.campaign_id
     where x.created_by in (select id from ids)
     group by x.created_by
  ),
  days as (
    select uid, count(distinct d) as n
      from (
        select actor::uuid as uid, (created_at at time zone 'UTC')::date as d
          from audit
        union
        select s.user_id, (s.created_at at time zone 'UTC')::date
          from auth.sessions s where s.user_id in (select id from ids)
        union
        select s.user_id, s.refreshed_at::date
          from auth.sessions s where s.user_id in (select id from ids) and s.refreshed_at is not null
        union
        select c.created_by, (c.created_date at time zone 'UTC')::date
          from public.campaigns c where c.created_by in (select id from ids)
        union
        select w.created_by, (w.created_date at time zone 'UTC')::date
          from public.world_entities w where w.created_by in (select id from ids)
        union
        select x.created_by, (x.created_date at time zone 'UTC')::date
          from public.sessions x where x.created_by in (select id from ids)
      ) all_days
     where uid is not null
     group by uid
  )
  select u.id,
         coalesce(aa.signup_ip, se.first_ip),
         se.first_ua,
         coalesce(aa.logins, 0)::integer,
         coalesce(dy.n, 0)::integer,
         greatest(u.last_sign_in_at, se.last_refresh, aa.last_event),
         coalesce(ca.total, 0)::integer,
         coalesce(en.total, 0)::integer,
         coalesce(ss.total, 0)::integer,
         coalesce(ca.own, 0)::integer,
         coalesce(en.own, 0)::integer,
         coalesce(ss.own, 0)::integer
    from auth.users u
    join ids on ids.id = u.id
    left join audit_agg aa on aa.actor = u.id::text
    left join sess se on se.user_id = u.id
    left join camp ca on ca.uid = u.id
    left join ent en on en.uid = u.id
    left join ses ss on ss.uid = u.id
    left join days dy on dy.uid = u.id;
$$;

revoke all on function public.admin_user_insights(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_user_insights(uuid[]) to service_role;
