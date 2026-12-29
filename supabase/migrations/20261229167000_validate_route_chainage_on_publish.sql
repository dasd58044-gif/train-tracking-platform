create or replace function public.publish_train_schedule_stop_drafts(p_actor_id uuid,p_train_schedule_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 v_train_id uuid; v_origin_id uuid; v_destination_id uuid; v_route_id uuid;
 v_stop_count integer; v_min_sequence integer; v_max_sequence integer;
 v_first_station uuid; v_last_station uuid; v_source_count integer;
 v_route_rows integer:=0; v_route_published integer:=0;
begin
 if p_actor_id is null or p_train_schedule_id is null then raise exception using errcode='22023',message='invalid_publish_request'; end if;
 if not exists(select 1 from public.user_roles ur where ur.user_id=p_actor_id and ur.revoked_at is null and ur.role in ('super_admin','admin')) then
  raise exception using errcode='42501',message='timetable_publish_permission_required';
 end if;
 select ts.train_id,ts.route_id,t.origin_station_id,t.destination_station_id into v_train_id,v_route_id,v_origin_id,v_destination_id
 from public.train_schedules ts join public.trains t on t.id=ts.train_id join public.schedule_versions sv on sv.id=ts.schedule_version_id
 where ts.id=p_train_schedule_id and ts.is_published=true and t.is_published=true and t.is_active=true and sv.status='published';
 if v_train_id is null then raise exception using errcode='P0002',message='published_schedule_not_found'; end if;
 if exists(select 1 from public.schedule_stops ss where ss.train_schedule_id=p_train_schedule_id and ss.is_published=true) then
  raise exception using errcode='23514',message='schedule_already_has_published_stops';
 end if;
 select count(*)::integer,min(ss.stop_sequence),max(ss.stop_sequence),
  (array_agg(ss.station_id order by ss.stop_sequence))[1],
  (array_agg(ss.station_id order by ss.stop_sequence desc))[1],
  count(distinct ss.source_id)::integer
 into v_stop_count,v_min_sequence,v_max_sequence,v_first_station,v_last_station,v_source_count
 from public.schedule_stops ss where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false;
 if v_stop_count<2 or v_source_count<>1 or v_min_sequence<>1 or v_max_sequence<>v_stop_count then
  raise exception using errcode='23514',message='complete_contiguous_single_source_stop_list_required';
 end if;
 if v_first_station is distinct from v_origin_id or v_last_station is distinct from v_destination_id then
  raise exception using errcode='23514',message='stop_list_endpoints_do_not_match_train';
 end if;
 if exists(select 1 from public.schedule_stops ss join public.data_sources ds on ds.id=ss.source_id
  where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false
  and (ds.is_active=false or ds.authority_level not in ('official','authorized_partner'))) then
  raise exception using errcode='42501',message='official_stop_source_required';
 end if;
 if exists(select 1 from public.schedule_stops ss join public.stations s on s.id=ss.station_id left join public.data_sources ds on ds.id=s.source_id
  where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false
  and (s.source_id is null or ds.id is null or ds.is_active=false or ds.authority_level not in ('official','authorized_partner'))) then
  raise exception using errcode='23514',message='all_stations_need_official_source';
 end if;

 select count(*)::integer into v_route_rows
 from public.route_stations rs join public.schedule_stops ss on ss.station_id=rs.station_id
 where rs.route_id=v_route_id and ss.train_schedule_id=p_train_schedule_id;
 if v_route_rows not in (0,v_stop_count) then raise exception using errcode='23514',message='partial_route_distance_data'; end if;

 if v_route_rows=v_stop_count then
  if exists(
   select 1 from public.route_stations rs join public.schedule_stops ss on ss.station_id=rs.station_id
   where rs.route_id=v_route_id and ss.train_schedule_id=p_train_schedule_id
    and (rs.sequence_no<>ss.stop_sequence or rs.distance_from_origin_km is null)
  ) then raise exception using errcode='23514',message='route_distance_sequence_mismatch'; end if;
  if exists(
   select 1 from (
    select rs.sequence_no,rs.distance_from_origin_km,
      lag(rs.distance_from_origin_km) over(order by rs.sequence_no) as previous_distance
    from public.route_stations rs
    join public.schedule_stops ss on ss.station_id=rs.station_id
    where rs.route_id=v_route_id and ss.train_schedule_id=p_train_schedule_id
   ) ordered_distances
   where previous_distance is not null and distance_from_origin_km<=previous_distance
  ) then raise exception using errcode='23514',message='route_distances_must_increase'; end if;
 end if;

 update public.stations s set is_published=true,verified_at=coalesce(s.verified_at,now()),updated_at=now()
 where s.id in(select ss.station_id from public.schedule_stops ss where ss.train_schedule_id=p_train_schedule_id and ss.is_published=false) and s.is_published=false;
 update public.schedule_stops set is_published=true,verified_at=now(),
  stop_type=case when stop_sequence=1 then 'origin' when stop_sequence=v_stop_count then 'destination' else 'scheduled' end
 where train_schedule_id=p_train_schedule_id and is_published=false;
 update public.route_stations set is_published=true,verified_at=now()
 where route_id=v_route_id and is_published=false
  and station_id in(select ss.station_id from public.schedule_stops ss where ss.train_schedule_id=p_train_schedule_id)
  and exists(select 1 from public.data_sources ds where ds.id=route_stations.source_id and ds.is_active=true and ds.authority_level in ('official','authorized_partner'));
 get diagnostics v_route_published=row_count;
 insert into public.admin_audit_logs(actor_id,action,target_table,target_id,metadata)
 values(p_actor_id,'timetable.stops.publish','schedule_stops',p_train_schedule_id,
  jsonb_build_object('train_id',v_train_id,'stop_count',v_stop_count,'route_station_count',v_route_published));
 return jsonb_build_object('published',true,'stop_count',v_stop_count,'route_station_count',v_route_published);
end; $$;
revoke all on function public.publish_train_schedule_stop_drafts(uuid,uuid) from public,anon,authenticated;
grant execute on function public.publish_train_schedule_stop_drafts(uuid,uuid) to service_role;
