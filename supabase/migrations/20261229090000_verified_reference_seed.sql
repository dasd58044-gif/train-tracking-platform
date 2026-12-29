-- Initial verified Bangladesh Railway reference-data batch from WTT No. 54.
-- Source pages currently published by Bangladesh Railway; effective date 2025-03-10.
-- This is an initial batch, not a claim that every train/stop in Bangladesh is imported.
begin;

insert into public.stations
  (station_code,name_en,name_bn,city,station_type,is_demo,is_active,is_published,source_reference,verified_at,source_id)
select v.code,v.en,v.bn,v.city,v.kind,false,true,true,
       'Bangladesh Railway WTT No. 54, effective 2025-03-10',
       now(),(select id from public.data_sources where source_key='br_wtt54_east')
from (values
 ('CTG','Chattogram','চট্টগ্রাম','Chattogram','junction'),
 ('DHAKA','Dhaka','ঢাকা','Dhaka','junction'),
 ('FENI','Feni','ফেনী','Feni','intercity'),
 ('GUNABATI','Gunabati','গুণবতী','Cumilla','intercity'),
 ('LAKSAM','Laksam Junction','লাকসাম জংশন','Cumilla','junction'),
 ('CUMILLA','Cumilla','কুমিল্লা','Cumilla','intercity'),
 ('AKHAURA','Akhaura Junction','আখাউড়া জংশন','Brahmanbaria','junction'),
 ('BRAHMANBARIA','Brahmanbaria','ব্রাহ্মণবাড়িয়া','Brahmanbaria','intercity'),
 ('BHAIRAB','Bhairab Bazar Junction','ভৈরব বাজার জংশন','Kishoreganj','junction'),
 ('AIRPORT','Dhaka Airport','ঢাকা বিমানবন্দর','Dhaka','junction'),
 ('JOYDEBPUR','Joydebpur','জয়দেবপুর','Gazipur','intercity'),
 ('GAFFARGAON','Gafargaon','গফরগাঁও','Mymensingh','intercity'),
 ('MYMENSINGH','Mymensingh','ময়মনসিংহ','Mymensingh','junction'),
 ('PIARPUR','Piarpur','পিয়ারপুর','Jamalpur','intercity'),
 ('JAMALPUR','Jamalpur','জামালপুর','Jamalpur','junction'),
 ('MELANDAHA','Melandaha Bazar','মেলান্দহ বাজার','Jamalpur','intercity'),
 ('ISLAMPUR','Islampur Bazar','ইসলামপুর বাজার','Jamalpur','intercity'),
 ('DEWANGANJ','Dewanganj Bazar','দেওয়ানগঞ্জ বাজার','Jamalpur','intercity'),
 ('SYLHET','Sylhet','সিলেট','Sylhet','junction'),
 ('AZAMPUR','Azampur','আজমপুর','Habiganj','intercity'),
 ('NAYAPARA','Nayapara','নয়াপাড়া','Habiganj','intercity'),
 ('SHAYESTAGANJ','Shayestaganj Junction','শায়েস্তাগঞ্জ জংশন','Habiganj','junction'),
 ('SREEMANGAL','Sreemangal','শ্রীমঙ্গল','Moulvibazar','intercity'),
 ('BHANUGACH','Bhanugach','ভানুগাছ','Moulvibazar','intercity'),
 ('KULAURA','Kulaura Junction','কুলাউড়া জংশন','Moulvibazar','junction'),
 ('MAIJGAON','Maijgaon','মাইজগাঁও','Sylhet','intercity'),
 ('NOAKHALI','Noakhali','নোয়াখালী','Noakhali','junction'),
 ('MAIJDEE','Maijdee Court','মাইজদী কোর্ট','Noakhali','intercity'),
 ('CHOUMUHANI','Chowmuhani','চৌমুহনী','Noakhali','intercity'),
 ('BAJRA','Bajra','বজরা','Noakhali','intercity'),
 ('SONAIMURI','Sonaimuri','সোনাইমুড়ী','Noakhali','intercity'),
 ('NATHERPETUA','Natherpetua','নাথেরপেটুয়া','Cumilla','intercity'),
 ('KASBA','Kasba','কসবা','Brahmanbaria','intercity'),
 ('ASHUGANJ','Ashuganj','আশুগঞ্জ','Brahmanbaria','intercity'),
 ('NARSINGDI','Narsingdi','নরসিংদী','Narsingdi','junction'),
 ('KUMIRA','Kumira','কুমিরা','Chattogram','intercity'),
 ('NANGALKOT','Nangalkot','নাঙ্গলকোট','Cumilla','intercity')
) as v(code,en,bn,city,kind)
on conflict (station_code) do update set
 name_en=excluded.name_en,name_bn=excluded.name_bn,city=excluded.city,
 station_type=excluded.station_type,is_demo=false,is_active=true,is_published=true,
 source_reference=excluded.source_reference,verified_at=excluded.verified_at,source_id=excluded.source_id,updated_at=now();

insert into public.trains
 (train_code,name_en,name_bn,train_type,railway_region,origin_station_id,destination_station_id,is_demo,is_active,is_published,source_reference,verified_at,source_id)
select v.code,v.en,v.bn,'intercity','east',
 (select id from public.stations where station_code=v.origin),
 (select id from public.stations where station_code=v.dest),
 false,true,true,'Bangladesh Railway WTT No. 54, effective 2025-03-10',now(),
 (select id from public.data_sources where source_key='br_wtt54_east')
from (values
 ('703','Mahanagar Godhuli','মহানগর গোধূলী','CTG','DHAKA'),
 ('704','Mahanagar Provati','মহানগর প্রভাতী','DHAKA','CTG'),
 ('707','Tista Express','তিস্তা এক্সপ্রেস','DHAKA','DEWANGANJ'),
 ('708','Tista Express','তিস্তা এক্সপ্রেস','DEWANGANJ','DHAKA'),
 ('709','Parabat Express','পারাবত এক্সপ্রেস','DHAKA','SYLHET'),
 ('710','Parabat Express','পারাবত এক্সপ্রেস','SYLHET','DHAKA'),
 ('711','Upakul Express','উপকূল এক্সপ্রেস','NOAKHALI','DHAKA'),
 ('712','Upakul Express','উপকূল এক্সপ্রেস','DHAKA','NOAKHALI'),
 ('717','Jayantika Express','জয়ন্তিকা এক্সপ্রেস','DHAKA','SYLHET'),
 ('718','Jayantika Express','জয়ন্তিকা এক্সপ্রেস','SYLHET','DHAKA'),
 ('719','Paharika Express','পাহাড়িকা এক্সপ্রেস','CTG','SYLHET'),
 ('720','Paharika Express','পাহাড়িকা এক্সপ্রেস','SYLHET','CTG')
) as v(code,en,bn,origin,dest)
on conflict (train_code) do update set
 name_en=excluded.name_en,name_bn=excluded.name_bn,train_type=excluded.train_type,
 railway_region=excluded.railway_region,origin_station_id=excluded.origin_station_id,
 destination_station_id=excluded.destination_station_id,is_demo=false,is_active=true,
 is_published=true,source_reference=excluded.source_reference,verified_at=excluded.verified_at,
 source_id=excluded.source_id,updated_at=now();

insert into public.routes
 (route_code,name_en,name_bn,railway_region,gauge_type,is_active,is_published,source_id,source_reference,verified_at)
select 'TRAIN-'||t.train_code,t.name_en||' route',t.name_bn||' রুট','east','dual',true,true,
 t.source_id,t.source_reference,now()
from public.trains t where t.train_code in ('703','704','707','708','709','710','711','712','717','718','719','720')
on conflict (route_code) do update set name_en=excluded.name_en,name_bn=excluded.name_bn,
 is_published=true,source_id=excluded.source_id,source_reference=excluded.source_reference,verified_at=now();

insert into public.schedule_versions
 (version_code,timetable_number,scope_key,effective_from,status,is_current,source_id,source_reference,verified_at)
values ('BR-WTT54-EAST-2025-03-10','54','east','2025-03-10','published',true,
 (select id from public.data_sources where source_key='br_wtt54_east'),
 'Bangladesh Railway official East Zone timetable page; WTT No. 54',now())
on conflict (version_code) do update set status='published',is_current=true,verified_at=now();

insert into public.train_route_assignments
 (train_id,route_id,direction_code,effective_from,source_id,is_published,verified_at)
select t.id,r.id,t.train_code,'2025-03-10',t.source_id,true,now()
from public.trains t join public.routes r on r.route_code='TRAIN-'||t.train_code
where t.train_code in ('703','704','707','708','709','710','711','712','717','718','719','720')
on conflict (train_id,route_id,effective_from) do update set is_published=true,verified_at=now();

insert into public.train_schedules
 (train_id,route_id,schedule_version_id,operating_days,operating_days_status,departure_time,arrival_time,is_published,effective_from,source_id,verified_at)
select t.id,r.id,sv.id,v.days,'known',v.dep::time,v.arr::time,true,'2025-03-10',t.source_id,now()
from (values
 ('703',127,'15:00','20:45'),('704',127,'07:45','13:35'),
 ('707',125,'07:30','12:50'),('708',125,'15:00','20:30'),
 ('709',125,'06:30','13:00'),('710',125,'16:00','22:40'),
 ('711',119,'06:00','11:20'),('712',123,'15:10','20:40'),
 ('717',123,'11:15','19:00'),('718',111,'12:00','19:15'),
 ('719',125,'07:50','15:55'),('720',119,'10:30','18:55')
) as v(code,days,dep,arr)
join public.trains t on t.train_code=v.code
join public.routes r on r.route_code='TRAIN-'||t.train_code
join public.schedule_versions sv on sv.version_code='BR-WTT54-EAST-2025-03-10'
on conflict do nothing;

-- Four clearly labelled sample creatives; replace/disable from Admin > Ads.
insert into public.ad_placements
 (placement_key,provider,label,is_enabled,custom_title,custom_description,custom_image_url,custom_target_url,custom_alt_text)
values
 ('home_below_routes','custom','ডেমো বিজ্ঞাপন · হোম',true,'RailBondhu স্পনসর স্পেস','এটি পরীক্ষামূলক বিজ্ঞাপন; কোনো অর্থপ্রদত্ত প্রচারণা নয়।','https://placehold.co/1200x280/png?text=RailBondhu+Demo+Ad+1','https://example.com/','ডেমো বিজ্ঞাপন ১'),
 ('train_results_bottom','custom','ডেমো বিজ্ঞাপন · ট্রেন অনুসন্ধান',true,'ট্রেন অনুসন্ধান স্পনসর স্পেস','এটি পরীক্ষামূলক বিজ্ঞাপন; অ্যাডমিন থেকে পরিবর্তনযোগ্য।','https://placehold.co/1200x280/png?text=RailBondhu+Demo+Ad+2','https://example.com/','ডেমো বিজ্ঞাপন ২'),
 ('station_details_bottom','custom','ডেমো বিজ্ঞাপন · স্টেশন',true,'স্টেশন তথ্য স্পনসর স্পেস','এটি পরীক্ষামূলক বিজ্ঞাপন; অ্যাডমিন থেকে পরিবর্তনযোগ্য।','https://placehold.co/1200x280/png?text=RailBondhu+Demo+Ad+3','https://example.com/','ডেমো বিজ্ঞাপন ৩'),
 ('tracking_below_map','custom','ডেমো বিজ্ঞাপন · ট্র্যাকিং',true,'লাইভ ট্র্যাকিং স্পনসর স্পেস','এটি পরীক্ষামূলক বিজ্ঞাপন; অ্যাডমিন থেকে পরিবর্তনযোগ্য।','https://placehold.co/1200x280/png?text=RailBondhu+Demo+Ad+4','https://example.com/','ডেমো বিজ্ঞাপন ৪')
on conflict (placement_key) do update set
 label=excluded.label,is_enabled=true,custom_title=excluded.custom_title,
 custom_description=excluded.custom_description,custom_image_url=excluded.custom_image_url,
 custom_target_url=excluded.custom_target_url,custom_alt_text=excluded.custom_alt_text,updated_at=now();

commit;
