-- Follow-up hardening: explicit deny policies, provenance checks and FK indexes.

alter table public.station_aliases
  add column if not exists verified_at timestamptz;

alter table public.station_aliases
  add constraint station_aliases_publish_verified_check
  check (not is_published or (source_id is not null and verified_at is not null));

drop policy if exists "Public can read published station aliases" on public.station_aliases;
create policy "Public can read published station aliases"
  on public.station_aliases for select to anon, authenticated
  using (
    is_published = true and verified_at is not null
    and exists (
      select 1 from public.stations s
      where s.id = station_id and (s.is_demo = true or s.is_published = true)
    )
  );

drop policy if exists "Public can read published train runs" on public.train_runs;
create policy "Public can read published train runs"
  on public.train_runs for select to anon, authenticated
  using (
    is_published = true
    and exists (select 1 from public.trains t where t.id = train_id and (t.is_demo = true or t.is_published = true))
    and exists (
      select 1
      from public.train_schedules ts
      join public.schedule_versions sv on sv.id = ts.schedule_version_id
      where ts.id = train_schedule_id
        and ts.is_published = true
        and sv.status = 'published'
    )
  );

create policy "Deny client access to data sources"
  on public.data_sources for all to anon, authenticated
  using (false) with check (false);
create policy "Deny client access to import batches"
  on public.import_batches for all to anon, authenticated
  using (false) with check (false);
create policy "Deny client access to tracking sources"
  on public.tracking_sources for all to anon, authenticated
  using (false) with check (false);
create policy "Deny client access to raw location observations"
  on public.location_observations for all to anon, authenticated
  using (false) with check (false);

create index if not exists fare_rules_destination_station_idx on public.fare_rules(destination_station_id);
create index if not exists fare_rules_source_idx on public.fare_rules(source_id);
create index if not exists live_positions_observation_idx on public.live_positions(location_observation_id);
create index if not exists railway_zones_source_idx on public.railway_zones(source_id);
create index if not exists route_stations_source_idx on public.route_stations(source_id);
create index if not exists routes_source_idx on public.routes(source_id);
create index if not exists schedule_stops_source_idx on public.schedule_stops(source_id);
create index if not exists schedule_versions_source_idx on public.schedule_versions(source_id);
create index if not exists station_aliases_source_idx on public.station_aliases(source_id);
create index if not exists stations_source_idx on public.stations(source_id);
create index if not exists tracking_sources_source_idx on public.tracking_sources(source_id);
create index if not exists train_route_assignments_source_idx on public.train_route_assignments(source_id);
create index if not exists train_runs_status_source_idx on public.train_runs(status_source_id);
create index if not exists train_runs_schedule_idx on public.train_runs(train_schedule_id);
create index if not exists train_schedules_version_idx on public.train_schedules(schedule_version_id);
create index if not exists train_schedules_source_idx on public.train_schedules(source_id);
create index if not exists train_schedules_train_idx on public.train_schedules(train_id);
create index if not exists trains_destination_station_idx on public.trains(destination_station_id);
create index if not exists trains_origin_station_idx on public.trains(origin_station_id);
create index if not exists trains_source_idx on public.trains(source_id);
