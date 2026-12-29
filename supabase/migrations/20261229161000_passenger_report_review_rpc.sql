create or replace function public.review_passenger_train_report(
  p_actor_id uuid,
  p_report_id uuid,
  p_status text,
  p_review_note text default null
)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_report public.passenger_train_reports%rowtype;
begin
  if p_actor_id is null or p_report_id is null or p_status not in ('verified','rejected') then
    raise exception using errcode='22023',message='invalid_review';
  end if;

  if not exists (
    select 1 from public.user_roles ur
    where ur.user_id=p_actor_id
      and ur.revoked_at is null
      and ur.role in ('super_admin','admin','tracking_operator')
  ) then
    raise exception using errcode='42501',message='tracking_review_permission_required';
  end if;

  select * into v_report from public.passenger_train_reports
  where id=p_report_id and status='pending' for update;
  if not found then raise exception using errcode='P0002',message='report_not_pending'; end if;

  if p_status='verified' and not v_report.route_match_status then
    raise exception using errcode='23514',message='published_verified_schedule_stop_required';
  end if;

  update public.passenger_train_reports
  set status=p_status,
      reviewed_by=p_actor_id,
      reviewed_at=now(),
      review_note=left(coalesce(p_review_note,''),500),
      updated_at=now()
  where id=p_report_id;

  insert into public.admin_audit_logs(actor_id,action,target_table,target_id,metadata)
  values(p_actor_id,'tracking.passenger_report.'||p_status,'passenger_train_reports',p_report_id,
    jsonb_build_object('train_id',v_report.train_id,'station_id',v_report.station_id,
      'service_date',v_report.service_date,'report_type',v_report.report_type,
      'route_match_status',v_report.route_match_status));

  return true;
end;
$$;

revoke all on function public.review_passenger_train_report(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.review_passenger_train_report(uuid,uuid,text,text) to service_role;
