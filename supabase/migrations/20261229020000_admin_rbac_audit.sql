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
  perform pg_catalog.pg_advisory_xact_lock(20261229, 20000);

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
  perform pg_catalog.pg_advisory_xact_lock(20261229, 20000);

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


-- Authorized live-position ingestion. This function verifies the source and run,
-- records provenance, derives rolling speed from map-matched rail chainage, and
-- atomically advances the public current-position row.
create or replace function public.ingest_verified_train_position(
  p_tracking_source_id uuid,
  p_train_run_id uuid,
  p_external_event_id text,
  p_latitude numeric,
  p_longitude numeric,
  p_accuracy_m numeric,
  p_speed_kmh numeric,
  p_track_progress_km numeric,
  p_observed_at timestamptz,
  p_confidence numeric
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  source_is_authorized boolean;
  source_is_active boolean;
  source_permission_reference text;
  source_authority text;
  source_data_is_active boolean;
  run_schedule_id uuid;
  run_is_published boolean;
  run_status text;
  v_route_id uuid;
  previous_progress numeric;
  effective_progress_km numeric;
  previous_observed_at timestamptz;
  calculated_rolling_speed numeric;
  observation_id uuid;
  position_row_count integer;
begin
  if p_tracking_source_id is null or p_train_run_id is null
     or p_external_event_id is null or pg_catalog.length(p_external_event_id) < 1
     or pg_catalog.length(p_external_event_id) > 200
     or p_observed_at is null or p_track_progress_km is null then
    raise exception 'Invalid tracking event' using errcode = '22023';
  end if;

  select ts.is_authorized, ts.is_active, ts.permission_reference, ds.authority_level, ds.is_active
    into source_is_authorized, source_is_active, source_permission_reference, source_authority, source_data_is_active
  from public.tracking_sources ts
  join public.data_sources ds on ds.id = ts.source_id
  where ts.id = p_tracking_source_id
  for share of ts, ds;

  if not found
     or source_is_authorized is not true
     or source_is_active is not true
     or source_data_is_active is not true
     or nullif(pg_catalog.btrim(source_permission_reference), '') is null
     or source_authority not in ('official', 'authorized_partner') then
    raise exception 'Tracking source is not authorized for public ingestion'
      using errcode = '42501';
  end if;

  select tr.train_schedule_id, tr.is_published, tr.run_status, ts.route_id
    into run_schedule_id, run_is_published, run_status, v_route_id
  from public.train_runs tr
  join public.train_schedules ts on ts.id = tr.train_schedule_id
  join public.schedule_versions sv on sv.id = ts.schedule_version_id
  join public.trains t on t.id = tr.train_id
  where tr.id = p_train_run_id
    and ts.is_published = true
    and sv.status = 'published'
    and t.is_published = true
  for update of tr
  for share of ts, sv, t;

  if not found or run_is_published is not true
     or run_status not in ('scheduled', 'boarding', 'running', 'delayed') then
    raise exception 'Train run is not published and active'
      using errcode = '42501';
  end if;

  if p_observed_at < pg_catalog.now() - interval '10 minutes'
     or p_observed_at > pg_catalog.now() + interval '2 minutes' then
    raise exception 'Tracking event is outside the live freshness window'
      using errcode = '22023';
  end if;

  if p_track_progress_km < 0
     or p_latitude < -90 or p_latitude > 90
     or p_longitude < -180 or p_longitude > 180
     or (p_accuracy_m is not null and p_accuracy_m < 0)
     or (p_speed_kmh is not null and (p_speed_kmh < 0 or p_speed_kmh > 180))
     or (p_confidence is not null and (p_confidence < 0 or p_confidence > 1)) then
    raise exception 'Tracking event contains out-of-range values'
      using errcode = '22023';
  end if;

  if not exists (
    select 1 from public.route_stations rs
    where rs.route_id = v_route_id
      and rs.is_published = true
      and rs.distance_from_origin_km >= p_track_progress_km
  ) then
    raise exception 'Rail chainage is outside the published route range'
      using errcode = '22023';
  end if;

  effective_progress_km := p_track_progress_km;

  select lo.track_progress_km, lo.observed_at
    into previous_progress, previous_observed_at
  from public.location_observations lo
  where lo.train_run_id = p_train_run_id
    and lo.tracking_source_id = p_tracking_source_id
    and lo.verification_state = 'verified'
    and lo.track_progress_km is not null
    and lo.observed_at < p_observed_at
  order by lo.observed_at desc
  limit 1;

  if found then
    if p_track_progress_km < previous_progress then
      effective_progress_km := null;
    end if;
    if p_track_progress_km >= previous_progress
       and p_observed_at - previous_observed_at between interval '1 minute' and interval '15 minutes' then
      calculated_rolling_speed :=
        ((p_track_progress_km - previous_progress) /
          extract(epoch from (p_observed_at - previous_observed_at))) * 3600;
      if calculated_rolling_speed > 180 then
        calculated_rolling_speed := null;
      end if;
    end if;
  end if;

  insert into public.location_observations (
    train_run_id, tracking_source_id, latitude, longitude, accuracy_m,
    speed_kmh, track_progress_km, observed_at, confidence,
    verification_state, external_event_id
  ) values (
    p_train_run_id, p_tracking_source_id, p_latitude, p_longitude, p_accuracy_m,
    p_speed_kmh, effective_progress_km, p_observed_at, p_confidence,
    'verified', p_external_event_id
  )
  on conflict (tracking_source_id, external_event_id) do nothing
  returning id into observation_id;

  if observation_id is null then
    raise exception 'Duplicate tracking event' using errcode = '23505';
  end if;

  insert into public.live_positions (
    train_run_id, location_observation_id, latitude, longitude,
    speed_kmh, track_progress_km, rolling_speed_kmh, observed_at,
    received_at, confidence, is_verified, visibility
  ) values (
    p_train_run_id, observation_id, p_latitude, p_longitude,
    p_speed_kmh, effective_progress_km, calculated_rolling_speed, p_observed_at,
    pg_catalog.now(), p_confidence, true, 'public'
  )
  on conflict (train_run_id) do update set
    location_observation_id = excluded.location_observation_id,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    speed_kmh = excluded.speed_kmh,
    track_progress_km = excluded.track_progress_km,
    rolling_speed_kmh = excluded.rolling_speed_kmh,
    observed_at = excluded.observed_at,
    received_at = excluded.received_at,
    confidence = excluded.confidence,
    is_verified = true,
    visibility = 'public',
    updated_at = pg_catalog.now()
  where public.live_positions.observed_at < excluded.observed_at;

  get diagnostics position_row_count = row_count;

  return pg_catalog.jsonb_build_object(
    'observation_id', observation_id,
    'live_position_updated', position_row_count = 1,
    'rolling_speed_kmh', calculated_rolling_speed
  );
end;
$function$;

revoke all on function public.ingest_verified_train_position(
  uuid, uuid, text, numeric, numeric, numeric, numeric, numeric, timestamptz, numeric
) from public, anon, authenticated;
grant execute on function public.ingest_verified_train_position(
  uuid, uuid, text, numeric, numeric, numeric, numeric, numeric, timestamptz, numeric
) to service_role;


-- The public live_positions policy must not require direct client SELECT grants
-- on private source metadata or raw GPS observations. This private SECURITY
-- DEFINER predicate returns only a boolean and is used solely by the RLS policy.
create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_authorized_public_train_position(
  p_train_run_id uuid,
  p_location_observation_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.location_observations lo
    join public.tracking_sources ts on ts.id = lo.tracking_source_id
    join public.data_sources ds on ds.id = ts.source_id
    where lo.id = p_location_observation_id
      and lo.train_run_id = p_train_run_id
      and lo.verification_state = 'verified'
      and ts.is_authorized = true
      and ts.is_active = true
      and ds.is_active = true
      and ds.authority_level in ('official', 'authorized_partner')
  );
$function$;

revoke all on function private.is_authorized_public_train_position(uuid, uuid) from public;
grant execute on function private.is_authorized_public_train_position(uuid, uuid) to anon, authenticated;

drop policy if exists "Public can read verified fresh public train positions" on public.live_positions;
create policy "Public can read verified fresh public train positions"
  on public.live_positions for select to anon, authenticated
  using (
    visibility = 'public'
    and is_verified = true
    and observed_at >= now() - interval '10 minutes'
    and exists (
      select 1 from public.train_runs tr
      where tr.id = train_run_id and tr.is_published = true
    )
    and private.is_authorized_public_train_position(train_run_id, location_observation_id)
  );
