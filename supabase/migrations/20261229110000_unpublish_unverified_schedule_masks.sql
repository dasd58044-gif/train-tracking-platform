-- The initial seed used provisional weekly-day bitmasks without sufficient source-level verification.
-- Keep train identities searchable, but do not publish guessed schedule days/times as authoritative.
begin;
update public.train_schedules
set is_published=false, operating_days_status='unknown', operating_days=null
where schedule_version_id in (
  select id from public.schedule_versions
  where version_code='BR-WTT54-EAST-2025-03-10'
);
update public.schedule_versions
set status='draft', is_current=false
where version_code='BR-WTT54-EAST-2025-03-10';
commit;
