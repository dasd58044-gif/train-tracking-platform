-- Three dedicated homepage sponsor positions directly below the train search.
alter table public.ad_placements
  drop constraint if exists ad_placements_placement_key_check;

alter table public.ad_placements
  add constraint ad_placements_placement_key_check
  check (placement_key in (
    'home_below_search_1',
    'home_below_search_2',
    'home_below_search_3',
    'home_below_routes',
    'train_results_bottom',
    'station_details_bottom',
    'tracking_below_map'
  ));

comment on constraint ad_placements_placement_key_check on public.ad_placements is
  'Supported safe custom ad placements, including three compact homepage slots below train search.';
