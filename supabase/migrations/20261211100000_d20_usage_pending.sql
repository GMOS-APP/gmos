-- Ask D20: reserve a usage row before calling the model.
--
-- d20-assist used to write its d20_usage row only after an ask finished, so several asks sent
-- at once all passed the monthly and per-minute checks. The function now inserts a 'pending'
-- row first, counts it in both checks, and updates it with the token counts and final status
-- ('ok' | 'refused' | 'error') when the ask ends.
--
-- If the function dies before that update, the row stays 'pending'. It stops counting for the
-- per-minute limit after a minute (that check only looks at the last 60 seconds) and for the
-- monthly cap after 15 minutes (d20-assist ignores pending rows older than that, like errors).
--
-- Additive only: the status check is widened to also allow 'pending'; existing values keep
-- working, so older versions of d20-assist are unaffected.

-- Drop the status check whatever it is called (normally d20_usage_status_check), then re-add it.
do $$
declare
  r record;
begin
  for r in
    select conname from pg_constraint
     where conrelid = 'public.d20_usage'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.d20_usage drop constraint %I', r.conname);
  end loop;
end
$$;

alter table public.d20_usage
  add constraint d20_usage_status_check check (status in ('pending', 'ok', 'refused', 'error'));
