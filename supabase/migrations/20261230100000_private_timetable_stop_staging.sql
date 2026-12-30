-- Private staging for stop rows belonging to an unpublished timetable version.
-- This stores source rows for review only; it does not create stations or public stops.

create table if not exists public.timetable_stop_import_staging (
  id uuid primary key default gen_random_uuid(),
  schedule_version_id uuid not null references public.schedule_versions(id) on delete restrict,
  source_id uuid not null references public.data_sources(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  source_reference text not null check (length(trim(source_reference)) between 5 and 500),
  rows jsonb not null check (jsonb_typeof(rows) = 'array'),
  row_count integer not null check (row_count between 2 and 2000),
  status text not null default 'pending_review'
    check (status in ('pending_review','approved','rejected','superseded')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete restrict,
  review_note text,
  constraint timetable_stop_staging_row_count_matches
    check (jsonb_array_length(rows) = row_count)
);

create index if not exists timetable_stop_staging_version_created_idx
  on public.timetable_stop_import_staging(schedule_version_id, created_at desc);
create index if not exists timetable_stop_staging_status_created_idx
  on public.timetable_stop_import_staging(status, created_at desc);

alter table public.timetable_stop_import_staging enable row level security;
revoke all on public.timetable_stop_import_staging from public, anon, authenticated;
grant select, insert, update, delete on public.timetable_stop_import_staging to service_role;

create or replace function public.stage_train_schedule_stop_rows(
  p_actor_id uuid,
  p_schedule_version_code text,
  p_source_key text,
  p_source_reference text,
  p_rows jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_version_id uuid;
  v_version_source_id uuid;
  v_source_id uuid;
  v_authority text;
  v_status text;
  v_stage_id uuid;
  v_row record;
  v_rows integer := 0;
  v_train_id uuid;
  v_train_code text;
  v_train_counts jsonb;
  v_seen text[] := '{}';
  v_key text;
begin
  if p_actor_id is null
    or p_schedule_version_code is null
    or length(trim(p_schedule_version_code)) not between 3 and 100
    or p_source_key is null
    or length(trim(p_source_key)) not between 3 and 100
    or p_source_reference is null
    or length(trim(p_source_reference)) not between 5 and 500
    or p_rows is null
    or jsonb_typeof(p_rows) <> 'array'
    or jsonb_array_length(p_rows) not between 2 and 2000 then
    raise exception using errcode='22023', message='invalid_staging_payload';
  end if;

  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id = p_actor_id and ur.revoked_at is null
      and ur.role in ('super_admin','admin','timetable_editor')
  ) then
    raise exception using errcode='42501', message='timetable_write_permission_required';
  end if;

  select sv.id, sv.source_id, sv.status
    into v_version_id, v_version_source_id, v_status
  from public.schedule_versions sv
  where sv.version_code = trim(p_schedule_version_code);

  if v_version_id is null then
    raise exception using errcode='P0002', message='schedule_version_not_found';
  end if;
  if v_status <> 'draft' then
    raise exception using errcode='23514', message='only_draft_versions_can_be_staged';
  end if;

  select ds.id, ds.authority_level into v_source_id, v_authority
  from public.data_sources ds
  where ds.source_key = trim(p_source_key) and ds.is_active = true;

  if v_source_id is null
    or v_authority not in ('official','authorized_partner')
    or v_source_id is distinct from v_version_source_id then
    raise exception using errcode='42501', message='version_source_mismatch_or_untrusted_source';
  end if;

  if not exists (
    select 1 from public.train_schedules ts
    where ts.schedule_version_id = v_version_id
  ) then
    raise exception using errcode='P0002', message='version_has_no_train_schedules';
  end if;

  for v_row in
    select * from jsonb_to_recordset(p_rows) as x(
      train_code text,
      station_code text,
      station_name_en text,
      station_name_bn text,
      stop_sequence integer,
      arrival_time text,
      departure_time text,
      day_offset smallint,
      halt_minutes smallint,
      distance_from_origin_km numeric
    )
  loop
    v_rows := v_rows + 1;
    if v_row.train_code is null or upper(trim(v_row.train_code)) !~ '^[0-9A-Z-]{1,20}$'
      or v_row.station_code is null or upper(trim(v_row.station_code)) !~ '^[A-Z0-9_-]{2,20}$'
      or v_row.stop_sequence is null or v_row.stop_sequence < 1
      or (nullif(v_row.arrival_time,'') is null and nullif(v_row.departure_time,'') is null)
      or (nullif(v_row.arrival_time,'') is not null and nullif(v_row.arrival_time,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
      or (nullif(v_row.departure_time,'') is not null and nullif(v_row.departure_time,'') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
      or coalesce(v_row.day_offset,0) not between 0 and 2
      or (v_row.halt_minutes is not null and v_row.halt_minutes not between 0 and 1440)
      or (v_row.distance_from_origin_km is not null and v_row.distance_from_origin_km < 0)
      or ((nullif(trim(v_row.station_name_en),'') is null) <> (nullif(trim(v_row.station_name_bn),'') is null)) then
      raise exception using errcode='22023', message='invalid_staged_stop_row';
    end if;

    select t.id, t.train_code into v_train_id, v_train_code
    from public.trains t
    join public.train_schedules ts on ts.train_id = t.id
    where ts.schedule_version_id = v_version_id
      and upper(t.train_code) = upper(trim(v_row.train_code))
      and t.is_active = true;
    if v_train_id is null then
      raise exception using errcode='P0002', message='train_not_in_selected_schedule_version';
    end if;

    v_key := upper(trim(v_row.train_code)) || ':' || v_row.stop_sequence::text;
    if v_key = any(v_seen) then
      raise exception using errcode='22023', message='duplicate_train_stop_sequence';
    end if;
    v_seen := array_append(v_seen, v_key);
  end loop;

  if exists (
    select 1
    from (
      select upper(trim(x.train_code)) as train_code, count(*) as n
      from jsonb_to_recordset(p_rows) as x(train_code text, station_code text,
        station_name_en text, station_name_bn text, stop_sequence integer,
        arrival_time text, departure_time text, day_offset smallint,
        halt_minutes smallint, distance_from_origin_km numeric)
      group by upper(trim(x.train_code))
    ) grouped
    where grouped.n < 2
  ) then
    raise exception using errcode='22023', message='each_train_needs_at_least_two_stops';
  end if;

  insert into public.timetable_stop_import_staging(
    schedule_version_id, source_id, created_by, source_reference, rows, row_count
  ) values (
    v_version_id, v_source_id, p_actor_id, trim(p_source_reference), p_rows, v_rows
  ) returning id into v_stage_id;

  insert into public.admin_audit_logs(actor_id, action, target_table, target_id, metadata)
  values (
    p_actor_id, 'timetable.stops.stage', 'timetable_stop_import_staging', v_stage_id,
    jsonb_build_object(
      'schedule_version_code', trim(p_schedule_version_code),
      'source_key', trim(p_source_key),
      'row_count', v_rows,
      'status', 'pending_review'
    )
  );

  select jsonb_agg(jsonb_build_object('train_code', grouped.train_code, 'stop_rows', grouped.n)
                   order by grouped.train_code)
    into v_train_counts
  from (
    select upper(trim(x.train_code)) as train_code, count(*)::integer as n
    from jsonb_to_recordset(p_rows) as x(train_code text, station_code text,
      station_name_en text, station_name_bn text, stop_sequence integer,
      arrival_time text, departure_time text, day_offset smallint,
      halt_minutes smallint, distance_from_origin_km numeric)
    group by upper(trim(x.train_code))
  ) grouped;

  return jsonb_build_object(
    'staging_id', v_stage_id,
    'schedule_version_code', trim(p_schedule_version_code),
    'rows_staged', v_rows,
    'status', 'pending_review',
    'trains', coalesce(v_train_counts, '[]'::jsonb),
    'publicly_visible', false
  );
end;
$$;

revoke all on function public.stage_train_schedule_stop_rows(uuid,text,text,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.stage_train_schedule_stop_rows(uuid,text,text,text,jsonb)
  to service_role;


create or replace function public.review_train_schedule_stop_staging(
  p_actor_id uuid,
  p_staging_id uuid,
  p_decision text,
  p_review_note text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_row public.timetable_stop_import_staging%rowtype;
begin
  if p_actor_id is null or p_staging_id is null
    or p_decision not in ('approved','rejected')
    or (p_review_note is not null and length(p_review_note) > 1000) then
    raise exception using errcode='22023', message='invalid_review_request';
  end if;

  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id = p_actor_id and ur.revoked_at is null
      and ur.role in ('super_admin','admin')
  ) then
    raise exception using errcode='42501', message='timetable_review_permission_required';
  end if;

  select * into v_row
  from public.timetable_stop_import_staging
  where id = p_staging_id
  for update;

  if not found then
    raise exception using errcode='P0002', message='staging_record_not_found';
  end if;
  if v_row.status <> 'pending_review' then
    raise exception using errcode='23514', message='staging_record_already_reviewed';
  end if;

  update public.timetable_stop_import_staging
  set status = p_decision,
      reviewed_at = now(),
      reviewed_by = p_actor_id,
      review_note = nullif(trim(p_review_note), '')
  where id = p_staging_id;

  insert into public.admin_audit_logs(actor_id, action, target_table, target_id, metadata)
  values (
    p_actor_id,
    case when p_decision = 'approved' then 'timetable.stops.approve_stage' else 'timetable.stops.reject_stage' end,
    'timetable_stop_import_staging',
    p_staging_id,
    jsonb_build_object('decision', p_decision, 'row_count', v_row.row_count,
                       'schedule_version_id', v_row.schedule_version_id,
                       'review_note', nullif(trim(p_review_note), ''))
  );

  return jsonb_build_object(
    'staging_id', p_staging_id,
    'status', p_decision,
    'rows_reviewed', v_row.row_count,
    'publicly_visible', false
  );
end;
$$;

revoke all on function public.review_train_schedule_stop_staging(uuid,uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.review_train_schedule_stop_staging(uuid,uuid,text,text)
  to service_role;
