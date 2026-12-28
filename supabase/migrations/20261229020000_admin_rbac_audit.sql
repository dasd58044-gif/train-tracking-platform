-- Add map-matched rail-chainage fields used for station-specific ETA.
-- These values must be populated only by an authorized tracking ingestion source.
alter table public.location_observations
  add column if not exists track_progress_km numeric(10,3)
    check (track_progress_km is null or track_progress_km >= 0);

alter table public.live_positions
  add column if not exists track_progress_km numeric(10,3)
    check (track_progress_km is null or track_progress_km >= 0),
  add column if not exists rolling_speed_kmh numeric(7,2)
    check (rolling_speed_kmh is null or rolling_speed_kmh between 0 and 180);

comment on column public.location_observations.track_progress_km is
  'Authorized provider map-matched distance in km from the directional route origin; never derive from straight-line distance.';
comment on column public.live_positions.track_progress_km is
  'Current verified map-matched rail-chainage used for station-specific ETA.';
comment on column public.live_positions.rolling_speed_kmh is
  'Trusted rolling speed calculated from recent verified rail-chainage observations; used for ETA only when positive.';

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


-- Serialize super-admin revocation and protect the final active super administrator.
create or replace function public.guard_last_super_admin_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  active_others integer;
  is_removing boolean := false;
begin
  if old.role = 'super_admin' and old.revoked_at is null then
    if tg_op = 'DELETE' then
      is_removing := true;
    elsif tg_op = 'UPDATE' and new.revoked_at is not null then
      is_removing := true;
    end if;

    if is_removing then
      perform pg_catalog.pg_advisory_xact_lock(20261229, 20000);
      select count(*) into active_others
      from public.user_roles
      where role = 'super_admin'
        and revoked_at is null
        and id <> old.id;

      if active_others < 1 then
        raise exception 'The last active super administrator cannot be removed'
          using errcode = '23514';
      end if;
    end if;
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function public.guard_last_super_admin_role_change() from public, anon, authenticated;

drop trigger if exists guard_last_super_admin_role_change on public.user_roles;
create trigger guard_last_super_admin_role_change
  before update of revoked_at or delete on public.user_roles
  for each row execute function public.guard_last_super_admin_role_change();

-- Role mutation and audit insertion are one database transaction.
-- These functions are callable only by the server-side secret-key client.
create or replace function public.admin_grant_role(
  p_actor_id uuid,
  p_user_id uuid,
  p_role text,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  new_role_id uuid;
begin
  if p_actor_id is null or p_user_id is null or p_actor_id = p_user_id then
    raise exception 'Invalid actor or target user' using errcode = '22023';
  end if;

  if p_role not in (
    'super_admin', 'admin', 'timetable_editor',
    'tracking_operator', 'data_reviewer', 'support_agent'
  ) then
    raise exception 'Unknown role' using errcode = '22023';
  end if;

  perform 1 from public.user_roles
  where user_id = p_actor_id and role = 'super_admin' and revoked_at is null
  for update;
  if not found then
    raise exception 'Super administrator permission required' using errcode = '42501';
  end if;

  insert into public.user_roles (user_id, role, granted_by, reason)
  values (p_user_id, p_role, p_actor_id, nullif(pg_catalog.left(p_reason, 500), ''))
  returning id into new_role_id;

  insert into public.admin_audit_logs
    (actor_id, action, target_table, target_id, metadata)
  values
    (p_actor_id, 'role.grant', 'user_roles', new_role_id,
     pg_catalog.jsonb_build_object('target_user_id', p_user_id, 'role', p_role, 'reason', p_reason));

  return new_role_id;
end;
$function$;

create or replace function public.admin_revoke_role(
  p_actor_id uuid,
  p_role_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  target public.user_roles%rowtype;
  active_super_admins integer;
begin
  if p_actor_id is null or p_role_id is null then
    raise exception 'Invalid actor or role id' using errcode = '22023';
  end if;

  perform 1 from public.user_roles
  where user_id = p_actor_id and role = 'super_admin' and revoked_at is null
  for update;
  if not found then
    raise exception 'Super administrator permission required' using errcode = '42501';
  end if;

  select * into target
  from public.user_roles
  where id = p_role_id and revoked_at is null
  for update;

  if not found then
    raise exception 'Active role assignment not found' using errcode = 'P0002';
  end if;

  if target.user_id = p_actor_id then
    raise exception 'Self revocation is not allowed' using errcode = '22023';
  end if;

  if target.role = 'super_admin' then
    perform pg_catalog.pg_advisory_xact_lock(20261229, 20000);
    select count(*) into active_super_admins
    from public.user_roles
    where role = 'super_admin' and revoked_at is null;
    if active_super_admins <= 1 then
      raise exception 'The last active super administrator cannot be removed'
        using errcode = '23514';
    end if;
  end if;

  update public.user_roles
  set revoked_at = pg_catalog.now(), revoked_by = p_actor_id
  where id = p_role_id;

  insert into public.admin_audit_logs
    (actor_id, action, target_table, target_id, metadata)
  values
    (p_actor_id, 'role.revoke', 'user_roles', p_role_id,
     pg_catalog.jsonb_build_object('target_user_id', target.user_id, 'role', target.role));

  return true;
end;
$function$;

revoke all on function public.admin_grant_role(uuid, uuid, text, text) from public, anon, authenticated;
revoke all on function public.admin_revoke_role(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_grant_role(uuid, uuid, text, text) to service_role;
grant execute on function public.admin_revoke_role(uuid, uuid) to service_role;
