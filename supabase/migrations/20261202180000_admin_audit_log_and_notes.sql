-- Admin console: an audit trail of every admin action, and private notes admins keep
-- about an account. Additive only — two new tables, no changes to existing ones.
--
-- Both tables are written and read only by the admin-api edge function (service
-- role, after it re-checks is_admin). RLS is on with no policies, and the anon and
-- authenticated roles get no grants, so no browser client can read or change them —
-- in particular a user can never see notes written about their own account.

create table if not exists public.admin_audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid,
  actor_email text,
  action text not null,
  target_user_id uuid,
  target_email text,
  -- ids, amounts and settings only; never user content or secrets
  details jsonb not null default '{}'::jsonb
);

-- No foreign keys on purpose: the trail must outlive deleted accounts.
create index if not exists admin_audit_log_created_at_idx on public.admin_audit_log (created_at desc);
create index if not exists admin_audit_log_target_idx on public.admin_audit_log (target_user_id, created_at desc);

alter table public.admin_audit_log enable row level security;
revoke all on table public.admin_audit_log from anon, authenticated;

create table if not exists public.admin_user_notes (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  author_id uuid,
  author_email text,
  body text not null check (char_length(body) between 1 and 2000)
);

create index if not exists admin_user_notes_user_idx on public.admin_user_notes (user_id, created_at desc);

alter table public.admin_user_notes enable row level security;
revoke all on table public.admin_user_notes from anon, authenticated;
