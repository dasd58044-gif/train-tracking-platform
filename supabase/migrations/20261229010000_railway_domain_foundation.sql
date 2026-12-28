-- Core Bangladesh Railway domain model.
-- Additive only: preserves the existing demo fixtures and does not import unverified railway data.
-- Public clients receive SELECT on published reference/schedule data only.
-- All writes remain server-side (service role / future trusted backend).

create table if not exists public.railway_zones (
  id uuid primary key default gen_random_uuid(),
  zone_code text not null unique,
  name_en text not null,
  name_bn text not null,
  is_published boolean not null default false,
  source_id uuid,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.data_sources (
  id uuid primary key default gen_random_uuid(),
  source_key text not null unique,
  source_name text not null,
  source_type text not null check (source_type in ('government','operator','open_data','community','internal')),
  source_url text,
  licence_notes text,
  authority_level text not null default 'unverified'
    check (authority_level in ('official','authorized_partner','open_data','community','unverified')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.stations
  add column if not exists zone_id uuid references public.railway_zones(id) on delete restrict,
  add column if not exists division text,
  add column if not exists district text,
  add column if not exists station_type text not null default 'unknown'
    check (station_type in ('junction','intercity','local','halt','freight','unknown')),
  add column if not exists latitude numeric(9,6)
    check (latitude is null or latitude between -90 and 90),
  add column if not exists longitude numeric(9,6)
    check (longitude is null or longitude between -180 and 180),
  add column if not exists is_active boolean not null default true,
  add column if not exists is_published boolean not null default false,
  add column if not exists source_reference text,
  add column if not exists verified_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists source_id uuid references public.data_sources(id) on delete restrict;

alter table public.trains
  add column if not exists train_type text not null default 'unknown'
    check (train_type in ('intercity','commuter','mail','local','international','special','unknown')),
  add column if not exists railway_region text
    check (railway_region is null or railway_region in ('east','west','international','other')),
  add column if not exists origin_station_id uuid references public.stations(id) on delete restrict,
  add column if not exists destination_station_id uuid references public.stations(id) on delete restrict,
  add column if not exists is_active boolean not null default true,
  add column if not exists is_published boolean not null default false,
  add column if not exists source_reference text,
  add column if not exists verified_at timestamptz,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists source_id uuid references public.data_sources(id) on delete restrict;

alter table public.railway_zones
  add constraint railway_zones_source_id_fkey
  foreign key (source_id) references public.data_sources(id) on delete restrict;

-- Seed official source metadata only; this does not imply the linked timetable is current.
insert into public.data_sources
  (source_key, source_name, source_type, source_url, licence_notes, authority_level, is_active)
values
  ('br_portal', 'Bangladesh Railway official portal', 'government',
   'https://railway.gov.bd/', 'Official public information portal; verify notices before use.', 'official', true),
  ('br_wtt54_east', 'Bangladesh Railway Working Timetable No. 54 - East Zone', 'government',
   'https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-railway/2024/12/667d364484f84ac7b06d7e8e8804b2c9.pdf',
   'Effective 2025-03-10; historical timetable snapshot, verify later notices.', 'official', true),
  ('br_wtt54_west', 'Bangladesh Railway Working Timetable No. 54 - West Zone', 'government',
   'https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-railway/2024/12/59b5aa56840546f1a05b0741b8cca044.pdf',
   'Effective 2025-03-10; historical timetable snapshot, verify later notices.', 'official', true),
  ('br_fares_east', 'Bangladesh Railway official East Zone fare information', 'government',
   'https://railway.gov.bd/pages/static-pages/691997c0933eb65569dde2f3', 'Fare page requires latest revision check before import.', 'official', true),
  ('br_fares_west', 'Bangladesh Railway official West Zone fare information', 'government',
   'https://railway.gov.bd/pages/static-pages/691997c1933eb65569dde2f4', 'Fare page requires latest revision check before import.', 'official', true),
  ('br_ttms_historical', 'Bangladesh Railway historical TTMS information document', 'government',
   'https://railway.gov.bd/sites/default/files/files/railway.portal.gov.bd/page/234e838d_1b7e_4290_b5a7_e38abe133def/TTMS01.pdf',
   'Historical system description only; not a current public API or third-party access grant.', 'official', false)
on conflict (source_key) do update set
  source_name = excluded.source_name,
  source_type = excluded.source_type,
  source_url = excluded.source_url,
  licence_notes = excluded.licence_notes,
  authority_level = excluded.authority_level,
  is_active = excluded.is_active,
  updated_at = now();

create table if not exists public.import_batches (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.data_sources(id) on delete restrict,
  dataset_type text not null check (dataset_type in ('stations','trains','routes','schedules','fares','tracking')),
  source_version text,
  source_published_at timestamptz,
  fetched_at timestamptz not null default now(),
  imported_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending','validated','imported','rejected','failed')),
  rows_seen integer not null default 0 check (rows_seen >= 0),
  rows_accepted integer not null default 0 check (rows_accepted >= 0),
  checksum_sha256 text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.station_aliases (
  id uuid primary key default gen_random_uuid(),
  station_id uuid not null references public.stations(id) on delete cascade,
  alias text not null,
  language_code text not null default 'bn',
  source_id uuid references public.data_sources(id) on delete restrict,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  unique (station_id, alias, language_code),
  check (not is_published or source_id is not null)
);

create table if not exists public.routes (
  id uuid primary key default gen_random_uuid(),
  route_code text not null unique,
  name_en text not null,
  name_bn text not null,
  railway_region text check (railway_region is null or railway_region in ('east','west','international','other')),
  gauge_type text not null default 'unknown'
    check (gauge_type in ('broad','metre','dual','unknown')),
  is_active boolean not null default true,
  is_published boolean not null default false,
  source_id uuid references public.data_sources(id) on delete restrict,
  source_reference text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.route_stations (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references public.routes(id) on delete cascade,
  station_id uuid not null references public.stations(id) on delete restrict,
  sequence_no integer not null check (sequence_no > 0),
  distance_from_origin_km numeric(8,2) check (distance_from_origin_km is null or distance_from_origin_km >= 0),
  is_passenger_stop boolean not null default true,
  source_id uuid not null references public.data_sources(id) on delete restrict,
  is_published boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (route_id, sequence_no),
  check (not is_published or verified_at is not null),
  unique (route_id, station_id)
);

create table if not exists public.train_route_assignments (
  id uuid primary key default gen_random_uuid(),
  train_id uuid not null references public.trains(id) on delete restrict,
  route_id uuid not null references public.routes(id) on delete restrict,
  direction_code text,
  effective_from date not null,
  effective_to date,
  source_id uuid not null references public.data_sources(id) on delete restrict,
  is_published boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (not is_published or verified_at is not null),
  check (effective_to is null or effective_to >= effective_from),
  unique (train_id, route_id, effective_from)
);

create table if not exists public.schedule_versions (
  id uuid primary key default gen_random_uuid(),
  version_code text not null unique,
  timetable_number text,
  scope_key text not null default 'national',
  effective_from date not null,
  effective_to date,
  status text not null default 'draft' check (status in ('draft','published','superseded','withdrawn')),
  is_current boolean not null default false,
  source_id uuid references public.data_sources(id) on delete restrict,
  source_reference text,
  source_published_at timestamptz,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from),
  check (not is_current or status = 'published')
);

create table if not exists public.train_schedules (
  id uuid primary key default gen_random_uuid(),
  train_id uuid not null references public.trains(id) on delete restrict,
  route_id uuid not null references public.routes(id) on delete restrict,
  schedule_version_id uuid not null references public.schedule_versions(id) on delete restrict,
  operating_days smallint check (operating_days is null or operating_days between 1 and 127),
  operating_days_status text not null default 'unknown' check (operating_days_status in ('known','unknown')),
  departure_time time,
  arrival_time time,
  is_published boolean not null default false,
  effective_from date not null,
  effective_to date,
  source_id uuid references public.data_sources(id) on delete restrict,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from),
  check ((operating_days_status = 'known' and operating_days is not null) or (operating_days_status = 'unknown' and operating_days is null)),
  check (not is_published or (source_id is not null and verified_at is not null and operating_days_status = 'known'))
);

create table if not exists public.schedule_stops (
  id uuid primary key default gen_random_uuid(),
  train_schedule_id uuid not null references public.train_schedules(id) on delete cascade,
  station_id uuid not null references public.stations(id) on delete restrict,
  stop_sequence integer not null check (stop_sequence > 0),
  arrival_time time,
  departure_time time,
  day_offset smallint not null default 0 check (day_offset between 0 and 2),
  halt_minutes smallint check (halt_minutes is null or halt_minutes >= 0),
  stop_type text not null default 'scheduled'
    check (stop_type in ('origin','destination','scheduled','pass_through')),
  source_id uuid not null references public.data_sources(id) on delete restrict,
  is_published boolean not null default false,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (train_schedule_id, stop_sequence),
  check (not is_published or verified_at is not null),
  unique (train_schedule_id, station_id),
  check (arrival_time is not null or departure_time is not null)
);

create table if not exists public.fare_rules (
  id uuid primary key default gen_random_uuid(),
  origin_station_id uuid not null references public.stations(id) on delete restrict,
  destination_station_id uuid not null references public.stations(id) on delete restrict,
  class_code text not null,
  class_name_en text,
  class_name_bn text,
  base_fare numeric(10,2) not null check (base_fare >= 0),
  vat_amount numeric(10,2) not null default 0 check (vat_amount >= 0),
  service_charge numeric(10,2) not null default 0 check (service_charge >= 0),
  currency_code char(3) not null default 'BDT',
  effective_from date not null,
  effective_to date,
  is_published boolean not null default false,
  source_id uuid references public.data_sources(id) on delete restrict,
  source_reference text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  check (origin_station_id <> destination_station_id),
  check (effective_to is null or effective_to >= effective_from),
  unique (origin_station_id, destination_station_id, class_code, effective_from)
);

create table if not exists public.tracking_sources (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.data_sources(id) on delete restrict,
  integration_type text not null check (integration_type in ('official_gps','authorized_api','operator_feed','sms_gateway','staff_report','passenger_report')),
  permission_reference text,
  is_authorized boolean not null default false,
  is_active boolean not null default false,
  polling_interval_seconds integer check (polling_interval_seconds is null or polling_interval_seconds > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.train_runs (
  id uuid primary key default gen_random_uuid(),
  train_schedule_id uuid references public.train_schedules(id) on delete restrict,
  train_id uuid not null references public.trains(id) on delete restrict,
  service_date date not null,
  run_status text not null default 'scheduled'
    check (run_status in ('scheduled','boarding','running','delayed','completed','cancelled','unknown')),
  status_source_id uuid references public.data_sources(id) on delete restrict,
  status_observed_at timestamptz,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (train_id, service_date),
  check (not is_published or train_schedule_id is not null)
);

create table if not exists public.location_observations (
  id uuid primary key default gen_random_uuid(),
  train_run_id uuid not null references public.train_runs(id) on delete cascade,
  tracking_source_id uuid not null references public.tracking_sources(id) on delete restrict,
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  accuracy_m numeric(9,2) check (accuracy_m is null or accuracy_m >= 0),
  speed_kmh numeric(7,2) check (speed_kmh is null or speed_kmh >= 0),
  heading_degrees numeric(6,2) check (heading_degrees is null or heading_degrees >= 0 and heading_degrees < 360),
  observed_at timestamptz not null,
  received_at timestamptz not null default now(),
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  verification_state text not null default 'unverified'
    check (verification_state in ('unverified','pending','verified','rejected')),
  external_event_id text,
  created_at timestamptz not null default now(),
  unique (tracking_source_id, external_event_id)
);

create table if not exists public.live_positions (
  train_run_id uuid primary key references public.train_runs(id) on delete cascade,
  location_observation_id uuid not null references public.location_observations(id) on delete restrict,
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  speed_kmh numeric(7,2) check (speed_kmh is null or speed_kmh >= 0),
  heading_degrees numeric(6,2) check (heading_degrees is null or heading_degrees >= 0 and heading_degrees < 360),
  observed_at timestamptz not null,
  received_at timestamptz not null default now(),
  confidence numeric(4,3) check (confidence is null or confidence between 0 and 1),
  is_verified boolean not null default false,
  visibility text not null default 'private' check (visibility in ('private','public')),
  updated_at timestamptz not null default now()
);

-- Published records must carry provenance and an explicit verification timestamp.
alter table public.railway_zones
  add constraint railway_zones_publish_provenance_check
  check (not is_published or (source_id is not null and verified_at is not null));
alter table public.stations
  add constraint stations_publish_provenance_check
  check (not is_published or (source_id is not null and verified_at is not null));
alter table public.trains
  add constraint trains_publish_provenance_check
  check (not is_published or (source_id is not null and verified_at is not null));
alter table public.routes
  add constraint routes_publish_provenance_check
  check (not is_published or (source_id is not null and verified_at is not null));
alter table public.schedule_versions
  add constraint schedule_versions_publish_provenance_check
  check (status <> 'published' or (source_id is not null and verified_at is not null));
alter table public.fare_rules
  add constraint fare_rules_publish_provenance_check
  check (not is_published or (source_id is not null and verified_at is not null));

create unique index if not exists schedule_versions_one_current_per_scope_idx
  on public.schedule_versions(scope_key) where is_current = true;
create index if not exists import_batches_source_fetched_idx on public.import_batches(source_id, fetched_at desc);
create index if not exists stations_zone_idx on public.stations(zone_id);
create index if not exists stations_name_en_idx on public.stations using btree (lower(name_en));
create index if not exists stations_name_bn_idx on public.stations using btree (name_bn);
create index if not exists trains_region_active_idx on public.trains(railway_region, is_active);
create index if not exists route_stations_station_idx on public.route_stations(station_id);
create index if not exists train_route_assignments_route_idx on public.train_route_assignments(route_id, effective_from, effective_to);
create index if not exists train_schedules_search_idx on public.train_schedules(route_id, schedule_version_id, effective_from, effective_to);
create index if not exists schedule_stops_station_idx on public.schedule_stops(station_id);
create index if not exists fare_rules_lookup_idx on public.fare_rules(origin_station_id, destination_station_id, class_code, effective_from, effective_to);
create index if not exists train_runs_service_date_idx on public.train_runs(service_date, run_status);
create index if not exists location_observations_run_observed_idx on public.location_observations(train_run_id, observed_at desc);
create index if not exists live_positions_observed_idx on public.live_positions(observed_at desc);

-- Every exposed table has RLS and explicit least-privilege grants.
alter table public.railway_zones enable row level security;
alter table public.stations enable row level security;
alter table public.trains enable row level security;
alter table public.data_sources enable row level security;
alter table public.import_batches enable row level security;
alter table public.station_aliases enable row level security;
alter table public.routes enable row level security;
alter table public.route_stations enable row level security;
alter table public.train_route_assignments enable row level security;
alter table public.schedule_versions enable row level security;
alter table public.train_schedules enable row level security;
alter table public.schedule_stops enable row level security;
alter table public.fare_rules enable row level security;
alter table public.tracking_sources enable row level security;
alter table public.train_runs enable row level security;
alter table public.location_observations enable row level security;
alter table public.live_positions enable row level security;

revoke all on table public.railway_zones, public.stations, public.trains,
  public.data_sources, public.import_batches, public.station_aliases,
  public.routes, public.route_stations, public.train_route_assignments,
  public.schedule_versions, public.train_schedules, public.schedule_stops,
  public.fare_rules, public.tracking_sources, public.train_runs,
  public.location_observations, public.live_positions
from anon, authenticated;

grant all on table public.railway_zones, public.stations, public.trains,
  public.data_sources, public.import_batches, public.station_aliases,
  public.routes, public.route_stations, public.train_route_assignments,
  public.schedule_versions, public.train_schedules, public.schedule_stops,
  public.fare_rules, public.tracking_sources, public.train_runs,
  public.location_observations, public.live_positions
 to service_role;

grant select on table public.railway_zones, public.stations, public.trains,
  public.station_aliases, public.routes, public.route_stations,
  public.train_route_assignments, public.schedule_versions,
  public.train_schedules, public.schedule_stops, public.fare_rules,
  public.train_runs, public.live_positions
to anon, authenticated;

drop policy if exists "Public can read demo stations" on public.stations;
create policy "Public can read published or demo stations"
  on public.stations for select to anon, authenticated
  using (is_demo = true or is_published = true);

drop policy if exists "Public can read demo trains" on public.trains;
create policy "Public can read published or demo trains"
  on public.trains for select to anon, authenticated
  using (is_demo = true or is_published = true);

create policy "Public can read published zones"
  on public.railway_zones for select to anon, authenticated
  using (is_published = true);

create policy "Public can read published station aliases"
  on public.station_aliases for select to anon, authenticated
  using (is_published = true and exists (
    select 1 from public.stations s
    where s.id = station_id and (s.is_demo = true or s.is_published = true)
  ));

create policy "Public can read published routes"
  on public.routes for select to anon, authenticated
  using (is_published = true);

create policy "Public can read stops on published routes"
  on public.route_stations for select to anon, authenticated
  using (
    is_published = true and verified_at is not null
    and exists (select 1 from public.routes r where r.id = route_id and r.is_published = true)
    and exists (select 1 from public.stations s where s.id = station_id and (s.is_demo = true or s.is_published = true))
  );

create policy "Public can read published train route assignments"
  on public.train_route_assignments for select to anon, authenticated
  using (
    is_published = true and verified_at is not null
    and exists (select 1 from public.trains t where t.id = train_id and (t.is_demo = true or t.is_published = true))
    and exists (select 1 from public.routes r where r.id = route_id and r.is_published = true)
  );

create policy "Public can read published schedule versions"
  on public.schedule_versions for select to anon, authenticated
  using (status = 'published');

create policy "Public can read published train schedules"
  on public.train_schedules for select to anon, authenticated
  using (
    is_published = true
    and exists (select 1 from public.schedule_versions v where v.id = schedule_version_id and v.status = 'published')
    and exists (select 1 from public.trains t where t.id = train_id and (t.is_demo = true or t.is_published = true))
    and exists (select 1 from public.routes r where r.id = route_id and r.is_published = true)
  );

create policy "Public can read stops for published schedules"
  on public.schedule_stops for select to anon, authenticated
  using (
    exists (
      select 1 from public.train_schedules ts
      join public.schedule_versions sv on sv.id = ts.schedule_version_id
      where ts.id = train_schedule_id and ts.is_published = true and sv.status = 'published'
    )
    and is_published = true and verified_at is not null
    and exists (select 1 from public.stations s where s.id = station_id and (s.is_demo = true or s.is_published = true))
  );

-- No client-side INSERT/UPDATE/DELETE policies are intentionally created.

/*REMOVE_DUPLICATE*/
    )
    and exists (select 1 from public.stations s where s.id = station_id and (s.is_demo = true or s.is_published = true))
  );

create policy "Public can read current published fares"
  on public.fare_rules for select to anon, authenticated
  using (
    is_published = true
    and effective_from <= current_date
    and (effective_to is null or effective_to >= current_date)
    and exists (select 1 from public.stations s where s.id = origin_station_id and (s.is_demo = true or s.is_published = true))
    and exists (select 1 from public.stations s where s.id = destination_station_id and (s.is_demo = true or s.is_published = true))
  );

create policy "Public can read published train runs"
  on public.train_runs for select to anon, authenticated
  using (
    is_published = true
    and exists (select 1 from public.trains t where t.id = train_id and (t.is_demo = true or t.is_published = true))
  );

create policy "Public can read verified fresh public train positions"
  on public.live_positions for select to anon, authenticated
  using (
    visibility = 'public'
    and is_verified = true
    and observed_at >= now() - interval '10 minutes'
    and exists (select 1 from public.train_runs tr where tr.id = train_run_id and tr.is_published = true)
    and exists (
      select 1
      from public.location_observations lo
      join public.tracking_sources ts on ts.id = lo.tracking_source_id
      join public.data_sources ds on ds.id = ts.source_id
      where lo.id = location_observation_id
        and lo.train_run_id = live_positions.train_run_id
        and lo.verification_state = 'verified'
        and ts.is_authorized = true
        and ts.is_active = true
        and ds.authority_level in ('official','authorized_partner')
    )
  );

-- No client-side INSERT/UPDATE/DELETE policies are intentionally created.
