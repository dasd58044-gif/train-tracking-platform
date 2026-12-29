-- Safe official timetable stop import: draft-only ingestion followed by a separate privileged publish step.
create or replace function public.import_train_schedule_stop_drafts(
  p_actor_id uuid,
  p_source_key text,
  p_source_reference text,
  p_rows jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_source_id uuid;
  v_source_level text;
  v_row record;
  v_train_id uuid;
  v_schedule_id uuid;
  v_route_id uuid;
  v_station_id uuid;
  v_arrival time;
  v_departure time;
  v_rows integer := 0;
  v_new_stations integer := 0;
  v_schedule_ids uuid[] := '{}';
  v_batch_id uuid;
  v_summary jsonb;
begin
  if p_actor_id is null or p_source_key is null or p_source_reference is null
     or length(trim(p_source_reference)) < 5 or length(p_source_reference) > 500
     or p_rows is null or jsonb_typeof(p_rows) <> 'array'
     or jsonb_array_length(p_rows) < 2 or jsonb_array_length(p_rows) > 2000 then
    raise exception using errcode='22023',message='invalid_import_payload';
  end if;

  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id=p_actor_id and ur.revoked_at is null
      and ur.role in ('super_admin','admin','timetable_editor')
  ) then
    raise exception using errcode='42501',message='timetable_write_permission_required';
  end if;

  select ds.id,ds.authority_level into v_source_id,v_source_level
  from public.data_sources ds
  where ds.source_key=trim(p_source_key) and ds.is_active=true;
  if v_source_id is null or v_source_level not in ('official','authorized_partner') then
    raise exception using errcode='42501',message='official_or_authorized_source_required';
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
       or (nullif(v_row.arrival_time,'') is not null and nullif(v_row.arrival_time,'') !~ '^[0-2][0-9]:[0-5][0-9]$')
       or (nullif(v_row.departure_time,'') is not null and nullif(v_row.departure_time,'') !~ '^[0-2][0-9]:[0-5][0-9]$')
       or coalesce(v_row.day_offset,0) not between 0 and 2
       or (v_row.halt_minutes is not null and v_row.halt_minutes not between 0 and 1440)
       or (v_row.distance_from_origin_km is not null and v_row.distance_from_origin_km < 0) then
      raise exception using errcode='22023',message='invalid_stop_row';
    end if;

    select t.id,ts.id,ts.route_id into v_train_id,v_schedule_id,v_route_id
    from public.trains t
    join public.train_schedules ts on ts.train_id=t.id
    join public.schedule_versions sv on sv.id=ts.schedule_version_id
    where upper(t.train_code)=upper(trim(v_row.train_code))
      and t.is_published=true and t.is_active=true
      and ts.is_published=true and sv.status='published'
      and ts.effective_from<=current_date and (ts.effective_to is null or ts.effective_to>=current_date)
      and ts.operating_days_status='known'
    order by ts.effective_from desc
    limit 1;
    if v_schedule_id is null then
      raise exception using errcode='P0002',message='published_train_schedule_not_found';
    end if;

    select s.id into v_station_id from public.stations s
    where upper(s.station_code)=upper(trim(v_row.station_code))
    limit 1;

    if v_station_id is null then
      if coalesce(length(trim(v_row.station_name_en)),0)=0 or coalesce(length(trim(v_row.station_name_bn)),0)=0 then
        raise exception using errcode='P0002',message='new_station_requires_bilingual_names';
      end if;
      insert into public.stations(station_code,name_en,name_bn,source_id,source_reference,is_active,is_published)
      values(upper(trim(v_row.station_code)),trim(v_row.station_name_en),trim(v_row.station_name_bn),
        v_source_id,trim(p_source_reference),true,false)
      returning id into v_station_id;
      v_new_stations := v_new_stations + 1;
    end if;

    if exists (
      select 1 from public.schedule_stops ss
      where ss.train_schedule_id=v_schedule_id
        and (ss.stop_sequence=v_row.stop_sequence or ss.station_id=v_station_id)
        and ss.is_published=true
    ) then
      raise exception using errcode='23505',message='published_stop_conflict';
    end if;

    v_arrival := nullif(v_row.arrival_time,'')::time;
    v_departure := nullif(v_row.departure_time,'')::time;

    insert into public.schedule_stops as existing(
      train_schedule_id,station_id,stop_sequence,arrival_time,departure_time,day_offset,
      halt_minutes,source_id,is_published,verified_at
    ) values (
      v_schedule_id,v_station_id,v_row.stop_sequence,v_arrival,v_departure,
      coalesce(v_row.day_offset,0),v_row.halt_minutes,v_source_id,false,null
    )
    on conflict (train_schedule_id,stop_sequence) do update
      set station_id=excluded.station_id,
          arrival_time=excluded.arrival_time,
          departure_time=excluded.departure_time,
          day_offset=excluded.day_offset,
          halt_minutes=excluded.halt_minutes,
          source_id=excluded.source_id,
          is_published=false,
          verified_at=null
      where existing.is_published=false;

    if v_row.distance_from_origin_km is not null then
      insert into public.route_stations as existing_route(
        route_id,station_id,sequence_no,distance_from_origin_km,source_id,is_published,verified_at
      ) values (
        v_route_id,v_station_id,v_row.stop_sequence,v_row.distance_from_origin_km,v_source_id,false,null
      )
      on conflict (route_id,sequence_no) do update
        set station_id=excluded.station_id,
            distance_from_origin_km=excluded.distance_from_origin_km,
            source_id=excluded.source_id,
            is_published=false,
            verified_at=null
        where existing_route.is_published=false;
    end if;

    if not (v_schedule_id = any(v_schedule_ids)) then
      v_schedule_ids := array_append(v_schedule_ids,v_schedule_id);
    end if;
  end loop;

  insert into public.import_batches(source_id,dataset_type,status,rows_seen,rows_accepted,imported_at,notes)
  values(v_source_id,'schedules','imported',v_rows,v_rows,now(),left(trim(p_source_reference),500))
  returning id into v_batch_id;

  select jsonb_agg(jsonb_build_object(
    'schedule_id',x.schedule_id,
    'train_code',x.train_code,
    'stop_count',x.stop_count
  ) order by x.train_code)
  into v_summary
  from (
    select ts.id as schedule_id,t.train_code,count(ss.id)::integer as stop_count
    from unnest(v_schedule_ids) ids(schedule_id)
    join public.train_schedules ts on ts.id=ids.schedule_id
    join public.trains t on t.id=ts.train_id
    join public.schedule_stops ss on ss.train_schedule_id=ts.id and ss.is_published=false
    group by ts.id,t.train_code
  ) x;

  return jsonb_build_object(
    'batch_id',v_batch_id,
    'rows_seen',v_rows,
    'rows_accepted',v_rows,
    'new_station_drafts',v_new_stations,
    'schedules',coalesce(v_summary,'[]'::jsonb)
  );
end;
$$;

create or replace function public.publish_train_schedule_stop_drafts(
  p_actor_id uuid,
  p_train_schedule_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_train_id uuid;
  v_origin_id uuid;
  v_destination_id uuid;
  v_route_id uuid;
  v_stop_count integer;
  v_first_station uuid;
  v_last_station uuid;
  v_source_count integer;
  v_station_count integer;
  v_route_count integer := 0;
begin
  if p_actor_id is null or p_train_schedule_id is null then
    raise exception using errcode='22023',message='invalid_publish_request';
  end if;

  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id=p_actor_id and ur.revoked_at is null
      and ur.role in ('super_admin','admin')
  ) then
    raise exception using errcode='42501',message='timetable_publish_permission_required';
  end if;

  select ts.train_id,ts.route_id,t.origin_station_id,t.destination_station_id
  into v_train_id,v_route_id,v_origin_id,v_destination_id
  from public.train_schedules ts
  join public.trains t on t.id=ts.train_id
  join public.schedule_versions sv on sv.id=ts.schedule_version_id
  where ts.id=p_train_schedule_id and ts.is_published=true
    and t.is_published=true and t.is_active=true and sv.status='published';
  if v_train_id is null then raise exception using errcode='P0002',message='published_schedule_not_found'; end if;

  select count(*)::integer,
    (array_agg(ss.station_id order by ss.stop_sequence))[1],
    (array_agg(ss.station_id order by ss.stop_sequence desc))[1],
    count(distinct ss.source_id)::integer
  into v_stop_count,v_first_station,v_last_station,v_source_count
  from public.schedule_stops ss
  where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false;

  if v_stop_count < 2 or v_source_count <> 1 then
    raise exception using errcode='23514',message='complete_single_source_stop_list_required';
  end if;

  if v_first_station is distinct from v_origin_id or v_last_station is distinct from v_destination_id then
    raise exception using errcode='23514',message='stop_list_endpoints_do_not_match_train';
  end if;

  if exists (
    select 1 from public.schedule_stops ss
    join public.data_sources ds on ds.id=ss.source_id
    where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false
      and ds.is_active=true and ds.authority_level not in ('official','authorized_partner')
  ) then
    raise exception using errcode='42501',message='official_stop_source_required';
  end if;

  if exists (
    select 1 from public.schedule_stops ss
    join public.stations s on s.id=ss.station_id
    left join public.data_sources ds on ds.id=s.source_id
    where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false
      and (s.source_id is null or ds.id is null or ds.is_active=false
        or ds.authority_level not in ('official','authorized_partner'))
  ) then
    raise exception using errcode='23514',message='all_stations_need_official_source';
  end if;

  update public.stations s
  set is_published=true,verified_at=coalesce(s.verified_at,now()),updated_at=now()
  where s.id in (
    select ss.station_id from public.schedule_stops ss
    where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false
  ) and s.is_published=false;

  update public.schedule_stops
  set is_published=true,verified_at=now()
  where train_schedule_id=p_train_schedule_id and is_published=false;

  update public.route_stations
  set is_published=true,verified_at=now()
  where route_id=v_route_id and is_published=false
    and exists (
      select 1 from public.data_sources ds
      where ds.id=route_stations.source_id and ds.is_active=true
        and ds.authority_level in ('official','authorized_partner')
    );
  get diagnostics v_route_count = row_count;

  insert into public.admin_audit_logs(actor_id,action,target_table,target_id,metadata)
  values(p_actor_id,'timetable.stops.publish','schedule_stops',p_train_schedule_id,
    jsonb_build_object('train_id',v_train_id,'stop_count',v_stop_count,'route_station_count',v_route_count));

  return jsonb_build_object('published',true,'stop_count',v_stop_count,'route_station_count',v_route_count);
end;
$$;

revoke all on function public.import_train_schedule_stop_drafts(uuid,text,text,jsonb) from public,anon,authenticated;
revoke all on function public.publish_train_schedule_stop_drafts(uuid,uuid) from public,anon,authenticated;
grant execute on function public.import_train_schedule_stop_drafts(uuid,text,text,jsonb) to service_role;
grant execute on function public.publish_train_schedule_stop_drafts(uuid,uuid) to service_role;
