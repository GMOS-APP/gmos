-- Ask D20 (the co-GM assistant): usage metering and admin-controlled settings.
-- Additive only — one new table and four new columns with defaults.
--
-- d20_usage holds one row per ask: token counts and status only, never the
-- prompt or the reply. It is written and read only by the d20-assist and
-- admin-api edge functions (service role). RLS is on with no policies and the
-- anon and authenticated roles get no grants, so no browser client can read or
-- change it. Rows go away with the account (on delete cascade).

create table if not exists public.d20_usage (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  campaign_id uuid,
  mode text not null default 'chat',
  model text not null,
  input_tokens integer not null default 0,
  output_tokens integer not null default 0,
  cache_read_tokens integer not null default 0,
  cache_write_tokens integer not null default 0,
  status text not null default 'ok' check (status in ('ok', 'refused', 'error'))
);

create index if not exists d20_usage_user_created_idx on public.d20_usage (user_id, created_at desc);
create index if not exists d20_usage_created_idx on public.d20_usage (created_at desc);

alter table public.d20_usage enable row level security;
revoke all on table public.d20_usage from anon, authenticated;

-- Settings live on the existing single 'global' app_settings row (readable by
-- anyone, written only by admin-api). D20 starts admin-only.
alter table public.app_settings
  add column if not exists d20_access text not null default 'admins',
  add column if not exists d20_model text not null default 'claude-haiku-5-5',
  add column if not exists d20_free_monthly integer not null default 15,
  add column if not exists d20_plus_monthly integer not null default 300;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'app_settings_d20_access_check') then
    alter table public.app_settings
      add constraint app_settings_d20_access_check check (d20_access in ('off', 'admins', 'everyone'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'app_settings_d20_caps_check') then
    alter table public.app_settings
      add constraint app_settings_d20_caps_check check (d20_free_monthly between 0 and 10000 and d20_plus_monthly between 0 and 10000);
  end if;
end $$;

insert into public.app_settings (id) values ('global') on conflict (id) do nothing;
