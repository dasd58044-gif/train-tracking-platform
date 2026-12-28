-- Admin authorization is separate from user-editable auth metadata.
-- Only a trusted operator/service role can grant or revoke roles.
-- Authenticated users can read only their own assignments; clients cannot write roles.

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in (
    'super_admin',
    'admin',
    'timetable_editor',
    'tracking_operator',
    'data_reviewer',
    'support_agent'
  )),
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete set null,
  reason text check (reason is null or char_length(reason) <= 500),
  check (revoked_at is null or revoked_at >= created_at)
);

create unique index if not exists user_roles_one_active_role_idx
  on public.user_roles(user_id, role)
  where revoked_at is null;
create index if not exists user_roles_user_active_idx
  on public.user_roles(user_id, created_at desc)
  where revoked_at is null;
create index if not exists user_roles_role_active_idx
  on public.user_roles(role)
  where revoked_at is null;

alter table public.user_roles enable row level security;
revoke all on table public.user_roles from anon, authenticated;
grant select on table public.user_roles to authenticated;
grant all on table public.user_roles to service_role;

create policy "Users can read their own role assignments"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) between 1 and 120),
  target_table text check (target_table is null or char_length(target_table) <= 120),
  target_id uuid,
  request_id text check (request_id is null or char_length(request_id) <= 120),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists admin_audit_logs_created_idx
  on public.admin_audit_logs(created_at desc);
create index if not exists admin_audit_logs_actor_idx
  on public.admin_audit_logs(actor_id, created_at desc);
create index if not exists admin_audit_logs_action_idx
  on public.admin_audit_logs(action, created_at desc);

alter table public.admin_audit_logs enable row level security;
revoke all on table public.admin_audit_logs from anon, authenticated;
grant all on table public.admin_audit_logs to service_role;

-- Deliberately no client policies for admin_audit_logs.
-- Bootstrap the first super_admin through the trusted SQL Editor only.
