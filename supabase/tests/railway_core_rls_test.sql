begin;
select plan(10);

select ok(
  has_table_privilege('anon', 'public.stations', 'select'),
  'anonymous users can read the public station directory'
);
select ok(
  has_table_privilege('anon', 'public.trains', 'select'),
  'anonymous users can read the public train directory'
);
select ok(
  not has_table_privilege('anon', 'public.stations', 'insert,update,delete'),
  'anonymous users cannot write station data'
);
select ok(
  not has_table_privilege('authenticated', 'public.stations', 'insert,update,delete'),
  'authenticated users cannot write station data'
);
select ok(
  not has_table_privilege('anon', 'public.location_observations', 'select,insert,update,delete'),
  'anonymous users cannot access raw tracking observations'
);
select ok(
  not has_table_privilege('authenticated', 'public.location_observations', 'select,insert,update,delete'),
  'authenticated users cannot access raw tracking observations'
);
select ok(
  not has_table_privilege('anon', 'public.data_sources', 'select,insert,update,delete'),
  'anonymous users cannot access internal source configuration'
);
select ok(
  not has_table_privilege('authenticated', 'public.import_batches', 'select,insert,update,delete'),
  'authenticated users cannot access import batch internals'
);

insert into public.stations (station_code, name_en, name_bn, is_demo, is_published)
values ('RLS-TEST-UNPUBLISHED', 'Unpublished Test Station', 'অপ্রকাশিত পরীক্ষা স্টেশন', false, false);
set local role anon;
select is(
  (select count(*)::integer from public.stations where station_code = 'RLS-TEST-UNPUBLISHED'),
  0,
  'anonymous users cannot see unpublished stations'
);
reset role;
delete from public.stations where station_code = 'RLS-TEST-UNPUBLISHED';

select * from finish();
rollback;
