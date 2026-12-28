-- Supabase smoke-test schema for the Bangladesh train platform.
-- All inserted records are synthetic DEMO fixtures, not real railway data.
-- Safe to re-run: tables, policies and fixture rows are idempotent.

create table if not exists public.stations (
  id uuid primary key default gen_random_uuid(),
  station_code text not null unique,
  name_en text not null,
  name_bn text not null,
  city text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.trains (
  id uuid primary key default gen_random_uuid(),
  train_code text not null unique,
  name_en text not null,
  name_bn text not null,
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.stations enable row level security;
alter table public.trains enable row level security;

drop policy if exists "Public can read demo stations" on public.stations;
create policy "Public can read demo stations"
  on public.stations for select
  to anon, authenticated
  using (is_demo = true);

drop policy if exists "Public can read demo trains" on public.trains;
create policy "Public can read demo trains"
  on public.trains for select
  to anon, authenticated
  using (is_demo = true);

-- No public INSERT/UPDATE/DELETE policies are created.
insert into public.stations (station_code, name_en, name_bn, city, is_demo)
values
  ('DEMO-DHK', 'Demo Dhaka Station', 'ডেমো ঢাকা স্টেশন', 'Dhaka', true),
  ('DEMO-CTG', 'Demo Chattogram Station', 'ডেমো চট্টগ্রাম স্টেশন', 'Chattogram', true),
  ('DEMO-RJH', 'Demo Rajshahi Station', 'ডেমো রাজশাহী স্টেশন', 'Rajshahi', true)
on conflict (station_code) do update set
  name_en = excluded.name_en,
  name_bn = excluded.name_bn,
  city = excluded.city,
  is_demo = true;

insert into public.trains (train_code, name_en, name_bn, is_demo)
values
  ('DEMO-701', 'Demo Intercity 701', 'ডেমো আন্তঃনগর ৭০১', true),
  ('DEMO-702', 'Demo Intercity 702', 'ডেমো আন্তঃনগর ৭০২', true)
on conflict (train_code) do update set
  name_en = excluded.name_en,
  name_bn = excluded.name_bn,
  is_demo = true;

-- Verification result: should return 3 station rows and 2 train rows.
select 'stations' as table_name, count(*) as demo_rows
from public.stations where is_demo = true
union all
select 'trains' as table_name, count(*) as demo_rows
from public.trains where is_demo = true;
