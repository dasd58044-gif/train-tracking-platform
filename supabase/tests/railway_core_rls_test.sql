begin;
select plan(22);

select ok(has_table_privilege('anon', 'public.stations', 'select'),
  'anonymous users can read the public station directory');
select ok(has_table_privilege('anon', 'public.trains', 'select'),
  'anonymous users can read the public train directory');
select ok(not has_table_privilege('anon', 'public.stations', 'insert,update,delete'),
  'anonymous users cannot write station data');
select ok(not has_table_privilege('authenticated', 'public.stations', 'insert,update,delete'),
  'authenticated users cannot write station data');
select ok(not has_table_privilege('anon', 'public.location_observations', 'select,insert,update,delete'),
  'anonymous users cannot access raw tracking observations');
select ok(not has_table_privilege('authenticated', 'public.location_observations', 'select,insert,update,delete'),
  'authenticated users cannot access raw tracking observations');
select ok(not has_table_privilege('anon', 'public.passenger_train_reports', 'select,insert,update,delete'),
  'anonymous users cannot read or write raw passenger reports');
select ok(not has_table_privilege('authenticated', 'public.passenger_train_reports', 'select,insert,update,delete'),
  'authenticated users cannot read or write raw passenger reports');
select ok(has_table_privilege('anon', 'public.public_train_report_consensus', 'select'),
  'anonymous users can read only the aggregated community consensus view');
select ok(not has_function_privilege('anon', 'public.submit_passenger_train_report(text,uuid,text,date,text)', 'execute'),
  'anonymous users cannot directly call the privileged report submission RPC');
select ok(has_function_privilege('service_role', 'public.submit_passenger_train_report(text,uuid,text,date,text)', 'execute'),
  'the server-side service role can call the protected report submission RPC');

select ok(not has_function_privilege('authenticated', 'public.submit_passenger_train_report(text,uuid,text,date,text)', 'execute'),
  'authenticated users cannot directly call the privileged report submission RPC');
select ok(exists (
  select 1 from information_schema.columns
  where table_schema='public' and table_name='public_train_report_consensus'
    and column_name='distinct_report_tokens'
), 'the public consensus view labels pseudonymous report tokens accurately');
select ok(not exists (
  select 1 from information_schema.columns
  where table_schema='public' and table_name='public_train_report_consensus'
    and column_name='reporter_hash'
), 'the public consensus view never exposes raw reporter hashes');
select ok(position('automatically verified' in lower(pg_get_functiondef(
  'public.submit_passenger_train_report(text,uuid,text,date,text)'::regprocedure
))) = 0, 'passenger reports are not automatically verified by matching pseudonymous hashes');

select ok(not has_table_privilege('anon', 'public.tracking_sources', 'select,insert,update,delete'),
  'anonymous users cannot access tracking source configuration');
select ok(not has_table_privilege('anon', 'public.route_stations', 'insert,update,delete'),
  'anonymous users cannot modify route stops');
select ok(not has_table_privilege('anon', 'public.schedule_stops', 'insert,update,delete'),
  'anonymous users cannot modify timetable stops');
select ok(not has_table_privilege('anon', 'public.data_sources', 'select,insert,update,delete'),
  'anonymous users cannot access internal source configuration');
select ok(not has_table_privilege('authenticated', 'public.import_batches', 'select,insert,update,delete'),
  'authenticated users cannot access import batch internals');

insert into public.data_sources (source_key, source_name, source_type, authority_level)
values ('rls-test-source', 'RLS test source', 'internal', 'unverified');
insert into public.stations (station_code, name_en, name_bn, source_id, verified_at, is_demo, is_published)
select 'RLS-TEST-UNPUBLISHED', 'Unpublished Test Station', 'অপ্রকাশিত পরীক্ষা স্টেশন', id, now(), false, false
from public.data_sources where source_key = 'rls-test-source';
insert into public.stations (station_code, name_en, name_bn, source_id, verified_at, is_demo, is_published)
select 'RLS-TEST-PUBLISHED', 'Published Test Station', 'প্রকাশিত পরীক্ষা স্টেশন', id, now(), false, true
from public.data_sources where source_key = 'rls-test-source';

set local role anon;
select is(
  (select count(*)::integer from public.stations where station_code = 'RLS-TEST-UNPUBLISHED'),
  0,
  'anonymous users cannot see unpublished stations'
);
select is(
  (select count(*)::integer from public.stations where station_code = 'RLS-TEST-PUBLISHED'),
  1,
  'anonymous users can see explicitly published stations'
);
reset role;

delete from public.stations where station_code in ('RLS-TEST-UNPUBLISHED','RLS-TEST-PUBLISHED');
delete from public.data_sources where source_key = 'rls-test-source';

select * from finish();
rollback;
