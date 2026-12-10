-- Over the Free campaign limit => every (non-demo) campaign on the account is read-only.
--
-- Owner decision (2026-12-10): when a Free account has more campaigns than the Free plan allows
-- (for example after a trial or subscription ends), all of its campaigns become read-only: they
-- can be viewed, exported and deleted, but not edited. The demo campaign never counts toward the
-- limit and stays editable. Deleting campaigns down to the limit, or upgrading, unlocks them.
--
-- Additive only: one helper function plus RESTRICTIVE policies, which AND with the existing
-- owner policies. Nothing existing is dropped or changed. DELETE is never restricted, so a user
-- can always delete a campaign (child rows go with it through ON DELETE CASCADE).

-- True when the campaign belongs to a Free account that is over the Free limit (1 non-demo
-- campaign; keep in step with enforce_free_campaign_limit and FREE_CAMPAIGN_LIMIT in
-- src/lib/plans.js). Demo campaigns are never locked. Unknown ids return false.
create or replace function public.campaign_locked(cid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select coalesce((
    select not coalesce(c.is_demo, false)
       and coalesce(p.plan, 'free') = 'free'
       and (
         select count(*)
           from public.campaigns c2
          where c2.created_by = c.created_by
            and not coalesce(c2.is_demo, false)
       ) > 1
      from public.campaigns c
      left join public.user_profiles p on p.id = c.created_by
     where c.id = cid
  ), false)
$$;

revoke all on function public.campaign_locked(uuid) from public, anon;
grant execute on function public.campaign_locked(uuid) to authenticated, service_role;

-- campaigns: no edits to a locked campaign (insert is already limited by
-- enforce_free_campaign_limit; delete stays allowed).
create policy "read_only_over_limit_update" on public.campaigns
  as restrictive for update to authenticated
  using (not public.campaign_locked(id))
  with check (not public.campaign_locked(id));

-- Every table that holds a campaign's content: no inserts or updates while it's locked.
do $$
declare
  t text;
begin
  foreach t in array array[
    'world_entities', 'sessions', 'relationships', 'quick_notes', 'campaign_maps',
    'battle_maps', 'random_tables', 'party_inventory', 'player_notes'
  ] loop
    execute format(
      'create policy "read_only_over_limit_insert" on public.%I as restrictive for insert to authenticated '
      'with check (not public.campaign_locked(campaign_id))', t);
    execute format(
      'create policy "read_only_over_limit_update" on public.%I as restrictive for update to authenticated '
      'using (not public.campaign_locked(campaign_id)) with check (not public.campaign_locked(campaign_id))', t);
  end loop;
end
$$;
