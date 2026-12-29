-- Privacy and trust hardening for passenger-submitted train reports.
-- Reports remain pending until a permitted human reviewer approves them.
-- A pseudonymous reporter hash is not proof of a distinct real-world person.

create or replace function public.submit_passenger_train_report(
  p_train_code text,
  p_station_id uuid,
  p_report_type text,
  p_service_date date,
  p_reporter_hash text
)
returns table(report_id uuid, report_status text, route_verified boolean, quorum_reached boolean)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_train_id uuid;
  v_schedule_id uuid;
  v_route_match boolean := false;
  v_report_id uuid;
begin
  if p_train_code is null
     or pg_catalog.length(pg_catalog.btrim(p_train_code)) < 1
     or pg_catalog.length(pg_catalog.btrim(p_train_code)) > 20
     or p_report_type is null
     or p_report_type not in ('at_station','departed','approaching')
     or p_service_date is null
     or p_service_date not between (current_timestamp at time zone 'Asia/Dhaka')::date - 1
                                  and (current_timestamp at time zone 'Asia/Dhaka')::date + 1
     or p_reporter_hash is null
     or p_reporter_hash !~ '^[0-9a-f]{64}$' then
    raise exception using errcode = '22023', message = 'invalid_report';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('passenger-reporter:' || p_reporter_hash, 0)
  );

  select t.id into v_train_id
  from public.trains t
  where pg_catalog.upper(t.train_code) = pg_catalog.upper(pg_catalog.btrim(p_train_code))
    and t.is_published = true
    and t.is_active = true
  limit 1;

  if v_train_id is null then
    raise exception using errcode = 'P0002', message = 'train_not_found';
  end if;

  if not exists (
    select 1 from public.stations s
    where s.id = p_station_id and s.is_published = true and s.is_active = true
  ) then
    raise exception using errcode = 'P0002', message = 'station_not_found';
  end if;

  if (
    select count(*) from public.passenger_train_reports r
    where r.reporter_hash = p_reporter_hash
      and r.created_at > pg_catalog.now() - interval '1 hour'
  ) >= 5 then
    raise exception using errcode = 'P0001', message = 'report_rate_limited';
  end if;

  if exists (
    select 1 from public.passenger_train_reports r
    where r.reporter_hash = p_reporter_hash
      and r.train_id = v_train_id
      and r.station_id = p_station_id
      and r.report_type = p_report_type
      and r.created_at > pg_catalog.now() - interval '5 minutes'
  ) then
    raise exception using errcode = '23505', message = 'duplicate_recent_report';
  end if;

  select ts.id into v_schedule_id
  from public.train_schedules ts
  join public.schedule_versions sv on sv.id = ts.schedule_version_id
  where ts.train_id = v_train_id
    and ts.is_published = true
    and sv.status = 'published'
    and ts.effective_from <= p_service_date
    and (ts.effective_to is null or ts.effective_to >= p_service_date)
    and ts.operating_days_status = 'known'
    and ts.operating_days is not null
    and (ts.operating_days & (1 << extract(dow from p_service_date)::integer)) <> 0
  order by ts.effective_from desc
  limit 1;

  if v_schedule_id is not null then
    select exists (
      select 1 from public.schedule_stops ss
      where ss.train_schedule_id = v_schedule_id
        and ss.station_id = p_station_id
        and ss.is_published = true
        and ss.verified_at is not null
    ) into v_route_match;
  end if;

  insert into public.passenger_train_reports (
    train_id, train_schedule_id, service_date, station_id, report_type,
    reported_at, reporter_hash, route_match_status, status
  ) values (
    v_train_id, v_schedule_id, p_service_date, p_station_id, p_report_type,
    pg_catalog.now(), p_reporter_hash, v_route_match, 'pending'
  ) returning id into v_report_id;

  return query
  select r.id, r.status, r.route_match_status, false
  from public.passenger_train_reports r
  where r.id = v_report_id;
end;
$function$;

revoke all on function public.submit_passenger_train_report(text, uuid, text, date, text)
  from public, anon, authenticated;
grant execute on function public.submit_passenger_train_report(text, uuid, text, date, text)
  to service_role;

drop view if exists public.public_train_report_consensus;
create view public.public_train_report_consensus as
select
  r.train_id,
  t.train_code,
  t.name_bn as train_name_bn,
  t.name_en as train_name_en,
  r.service_date,
  r.station_id,
  s.station_code,
  s.name_bn as station_name_bn,
  s.name_en as station_name_en,
  r.report_type,
  count(distinct r.reporter_hash)::integer as distinct_report_tokens,
  max(r.reported_at) as last_reported_at,
  max(r.created_at) as last_received_at
from public.passenger_train_reports r
join public.trains t on t.id = r.train_id
join public.stations s on s.id = r.station_id
where r.status = 'verified'
  and r.route_match_status = true
  and r.created_at > pg_catalog.now() - interval '10 minutes'
  and t.is_published = true and t.is_active = true
  and s.is_published = true and s.is_active = true
group by r.train_id, t.train_code, t.name_bn, t.name_en,
         r.service_date, r.station_id, s.station_code, s.name_bn, s.name_en, r.report_type
having count(distinct r.reporter_hash) >= 2;

grant select on public.public_train_report_consensus to anon, authenticated;
comment on view public.public_train_report_consensus is
  'Public aggregate of human-reviewed reports. Distinct report tokens are pseudonymous technical identifiers, not verified real-world identities.';
