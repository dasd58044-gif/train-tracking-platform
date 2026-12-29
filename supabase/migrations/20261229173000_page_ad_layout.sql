-- One shared middle-of-content ad plus one existing bottom placement per page.
alter table public.ad_placements
  drop constraint if exists ad_placements_placement_key_check;

alter table public.ad_placements
  add constraint ad_placements_placement_key_check
  check (placement_key in (
    'content_middle',
    'home_below_search_1',
    'home_below_search_2',
    'home_below_search_3',
    'home_below_routes',
    'train_results_bottom',
    'station_details_bottom',
    'tracking_below_map'
  ));

insert into public.ad_placements
  (placement_key, provider, label, is_enabled, custom_title, custom_description, custom_image_url, custom_target_url, custom_alt_text)
values
  ('content_middle','custom','সব পেজ · মাঝামাঝি বিজ্ঞাপন',true,'স্পনসরশিপের সুযোগ','এটি ডেমো প্লেসহোল্ডার—প্রকৃত বিজ্ঞাপন নয়। অ্যাডমিন থেকে আসল বিজ্ঞাপনের ছবি ও লিংক বসাতে হবে।','https://placehold.co/1200x280/png?text=Sponsored+Content','https://train-tracking-platform.vercel.app/','RailBondhu demo middle ad')
on conflict (placement_key) do update set
  is_enabled=true,
  label=excluded.label,
  updated_at=now();

update public.ad_placements
set is_enabled=false, updated_at=now()
where placement_key in ('home_below_search_1','home_below_search_2','home_below_search_3');
