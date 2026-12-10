-- Close the Free campaign-limit bypass through campaigns.is_demo.
--
-- enforce_free_campaign_limit() skips demo campaigns, and is_demo was an ordinary column the
-- browser could set, so a Free account could create any number of "demo" campaigns. From now on,
-- for requests made with a user's token (auth.role() = 'authenticated' or 'anon'):
--   * an account may own at most one demo campaign: a new demo insert is refused while another
--     demo exists (create-demo deletes the old demo before inserting the new one, so it keeps
--     working unchanged; one demo is what every account gets anyway);
--   * is_demo can't be changed on an existing campaign.
-- The service role, migrations and the SQL editor are not limited by those two rules. For
-- every caller, an update that turns a demo into a normal campaign (is_demo true -> false), or
-- moves a campaign to another owner, now goes through the same Free limit as an insert.
--
-- The check also takes a per-owner advisory lock, so two inserts at the same moment can no
-- longer both pass the count (that race existed before for the 1-campaign limit too).
--
-- Additive: the function keeps its name, error message, errcode and hint
-- (CAMPAIGN_LIMIT_REACHED, which the app and import-campaign look for), the insert trigger is
-- unchanged, and one BEFORE UPDATE trigger is added. Keep the limit (1) in step with
-- campaign_locked() and FREE_CAMPAIGN_LIMIT in src/lib/plans.js.

create or replace function public.enforce_free_campaign_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_owner uuid := new.created_by;
  v_plan  text;
  v_count integer;
  -- A request made with a user's token (PostgREST as authenticated/anon), not the
  -- service role, a migration or the SQL editor.
  v_user_request boolean := coalesce(auth.role(), '') in ('authenticated', 'anon');
begin
  if tg_op = 'UPDATE' then
    if new.is_demo is not distinct from old.is_demo
       and new.created_by is not distinct from old.created_by then
      return new;
    end if;
    if v_user_request and new.is_demo is distinct from old.is_demo then
      raise exception 'A campaign can''t be turned into or out of a demo.'
        using errcode = '42501', hint = 'DEMO_FLAG_LOCKED';
    end if;
  end if;

  if v_owner is null then
    return new;
  end if;

  -- One check at a time per owner, so parallel inserts can't all pass the count.
  perform pg_advisory_xact_lock(hashtextextended('gmos.campaign_limit:' || v_owner::text, 0));

  -- Demo campaigns are never counted toward the limit. A user may own only one.
  if coalesce(new.is_demo, false) then
    if v_user_request and exists (
      select 1 from public.campaigns
       where created_by = v_owner and coalesce(is_demo, false) and id <> new.id
    ) then
      raise exception 'This account already has a demo campaign.'
        using errcode = 'P0001', hint = 'DEMO_LIMIT_REACHED';
    end if;
    return new;
  end if;

  select plan into v_plan from public.user_profiles where id = v_owner;
  if v_plan is null then
    v_plan := 'free';
  end if;
  if v_plan <> 'free' then
    return new;
  end if;
  select count(*) into v_count
    from public.campaigns
   where created_by = v_owner and coalesce(is_demo, false) = false and id <> new.id;
  if v_count >= 1 then
    raise exception 'Free plan is limited to 1 campaign. Upgrade to create more.'
      using errcode = 'P0001', hint = 'CAMPAIGN_LIMIT_REACHED';
  end if;
  return new;
end;
$$;

-- A trigger function, never an RPC.
revoke execute on function public.enforce_free_campaign_limit() from public, anon, authenticated;

drop trigger if exists trg_enforce_free_campaign_limit_update on public.campaigns;
create trigger trg_enforce_free_campaign_limit_update
  before update of is_demo, created_by on public.campaigns
  for each row execute function public.enforce_free_campaign_limit();
