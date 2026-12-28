create table if not exists public.ad_placements (
  id uuid primary key default gen_random_uuid(),
  placement_key text not null unique check (placement_key in (
    'home_below_routes',
    'train_results_bottom',
    'station_details_bottom',
    'tracking_below_map'
  )),
  provider text not null default 'custom' check (provider = 'custom'),
  label text not null check (char_length(label) between 2 and 80),
  is_enabled boolean not null default false,
  custom_title text,
  custom_description text,
  custom_image_url text not null check (custom_image_url ~ '^https://'),
  custom_target_url text not null check (custom_target_url ~ '^https://'),
  custom_alt_text text not null check (nullif(btrim(custom_alt_text), '') is not null),
  starts_at timestamptz,
  ends_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint ad_placements_valid_schedule check (
    starts_at is null or ends_at is null or ends_at > starts_at
  )
);

create index if not exists ad_placements_active_schedule_idx
  on public.ad_placements(placement_key, starts_at, ends_at)
  where is_enabled = true;

alter table public.ad_placements enable row level security;
revoke all on table public.ad_placements from anon, authenticated;
grant select on table public.ad_placements to anon, authenticated;
grant all on table public.ad_placements to service_role;

create policy "Public can read currently active ad placements"
  on public.ad_placements for select to anon, authenticated
  using (
    is_enabled = true
    and (starts_at is null or starts_at <= now())
    and (ends_at is null or ends_at > now())
  );

comment on table public.ad_placements is
  'Safe, structured custom ad placement configuration. Arbitrary HTML/JavaScript and third-party ad account integrations are not stored or rendered.';
