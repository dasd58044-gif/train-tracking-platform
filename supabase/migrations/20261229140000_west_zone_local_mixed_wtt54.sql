begin;
insert into public.stations(station_code,name_en,name_bn,city,station_type,is_demo,is_active,is_published,source_reference,verified_at,source_id)
select v.code,v.en,v.bn,v.city,'unknown',false,true,true,'Bangladesh Railway WTT No. 54 West Zone, effective 2025-03-10',now(),(select id from public.data_sources where source_key='br_wtt54_west')
from (values ('GOALUNDO','Goalundo Ghat','গোয়ালন্দ ঘাট','Goalundo Ghat'),
('PORADAHA','Poradaha','পোড়াদহ','Poradaha'),
('ISHWARDI','Ishwardi','ঈশ্বরদী','Ishwardi'),
('RAJBARI','Rajbari','রাজবাড়ী','Rajbari'),
('PABNA','Pabna','পাবনা','Pabna'),
('CHAPAINAWABGANJ','Chapainawabganj','চাঁপাইনবাবগঞ্জ','Chapainawabganj'),
('ROHANPUR','Rohanpur','রহনপুর','Rohanpur'),
('PARBATIPUR','Parbatipur','পার্বতীপুর','Parbatipur'),
('CHILAHATI','Chilahati','চিলাহাটি','Chilahati'),
('LALMONIRHAT','Lalmonirhat','লালমনিরহাট','Lalmonirhat'),
('RANGPUR','Rangpur','রংপুর','Rangpur'),
('KURIGRAM','Kurigram','কুড়িগ্রাম','Kurigram'),
('RAMNA_BAZAR','Ramna Bazar','রমনা বাজার','Ramna Bazar'),
('PANCHAGARH','Panchagarh','পঞ্চগড়','Panchagarh'),
('BURIMARI','Burimari','বুড়িমারী','Burimari'),
('SANTAHAR','Santahar','সান্তাহার','Santahar'),
('BONARPARA','Bonarpara','বোনারপাড়া','Bonarpara')) as v(code,en,bn,city)
on conflict(station_code) do update set name_en=excluded.name_en,name_bn=excluded.name_bn,city=excluded.city,is_demo=false,is_active=true,is_published=true,source_reference=excluded.source_reference,verified_at=excluded.verified_at,source_id=excluded.source_id,updated_at=now();

insert into public.trains(train_code,name_en,name_bn,train_type,railway_region,origin_station_id,destination_station_id,is_demo,is_active,is_published,source_reference,verified_at,source_id)
select v.code,v.en,v.bn,'local','west',(select id from public.stations where station_code=v.origin),(select id from public.stations where station_code=v.dest),false,true,true,'Bangladesh Railway WTT No. 54 West Zone local/mixed list, effective 2025-03-10',now(),(select id from public.data_sources where source_key='br_wtt54_west')
from (values ('505','Local','লোকাল','PORADAHA','GOALUNDO','12:00','15:30'),
('506','Local','লোকাল','GOALUNDO','PORADAHA','07:30','11:15'),
('507','Local','লোকাল','PORADAHA','RAJBARI','20:00','22:20'),
('508','Local','লোকাল','GOALUNDO','PORADAHA','15:50','19:15'),
('511','Mixed','মিশ্র','GOALUNDO','ISHWARDI','21:30','05:00'),
('512','Mixed','মিশ্র','ISHWARDI','RAJBARI','22:30','03:50'),
('513','Local','লোকাল','RAJBARI','GOALUNDO','06:15','07:00'),
('515','Local','লোকাল','RAJBARI','GOALUNDO','20:15','21:00'),
('541','Local','লোকাল','ISHWARDI','PARBATIPUR','08:15','17:15'),
('542','Local','লোকাল','PARBATIPUR','ISHWARDI','11:40','21:20'),
('585','Local','লোকাল','CHAPAINAWABGANJ','ROHANPUR','22:15','23:50'),
('591','Mixed','মিশ্র','PARBATIPUR','CHILAHATI','00:00','03:40'),
('592','Mixed','মিশ্র','CHILAHATI','PARBATIPUR','07:30','10:40'),
('411','Local','লোকাল','LALMONIRHAT','PARBATIPUR','05:00','07:30'),
('412','Local','লোকাল','PARBATIPUR','LALMONIRHAT','10:15','12:30'),
('413','Mixed','মিশ্র','LALMONIRHAT','PARBATIPUR','22:30','01:55'),
('414','Mixed','মিশ্র','PARBATIPUR','LALMONIRHAT','21:30','01:10'),
('415','Local','লোকাল','RAMNA_BAZAR','RANGPUR','12:10','15:25'),
('416','Local','লোকাল','RANGPUR','KURIGRAM','15:55','17:20'),
('421','Local','লোকাল','KURIGRAM','PARBATIPUR','17:40','20:40'),
('422','Local','লোকাল','PARBATIPUR','RAMNA_BAZAR','07:00','11:50'),
('431','Local','লোকাল','PARBATIPUR','PANCHAGARH','10:00','14:45'),
('432','Mixed','মিশ্র','PANCHAGARH','PARBATIPUR','10:00','22:40'),
('433','Mixed','মিশ্র','PARBATIPUR','PANCHAGARH','00:00','08:00'),
('434','Local','লোকাল','PANCHAGARH','PARBATIPUR','16:00','19:40'),
('451','Mixed','মিশ্র','LALMONIRHAT','BURIMARI','04:30','09:25'),
('452','Mixed','মিশ্র','BURIMARI','LALMONIRHAT','11:40','17:10'),
('453','Local','লোকাল','LALMONIRHAT','BURIMARI','13:05','16:15'),
('454','Local','লোকাল','BURIMARI','LALMONIRHAT','17:00','19:50'),
('455','Local','লোকাল','LALMONIRHAT','BURIMARI','20:40','23:30'),
('456','Local','লোকাল','BURIMARI','LALMONIRHAT','06:00','08:25'),
('461','Local','লোকাল','LALMONIRHAT','PARBATIPUR','08:50','11:20'),
('462','Local','লোকাল','PARBATIPUR','LALMONIRHAT','18:20','20:30'),
('481','Local','লোকাল','SANTAHAR','LALMONIRHAT','10:40','17:55'),
('482','Local','লোকাল','LALMONIRHAT','SANTAHAR','05:20','13:10'),
('491','Local','লোকাল','SANTAHAR','BONARPARA','18:40','22:10'),
('492','Local','লোকাল','BONARPARA','SANTAHAR','07:00','10:20')) as v(code,en,bn,origin,dest,dep,arr)
on conflict(train_code) do update set name_en=excluded.name_en,name_bn=excluded.name_bn,train_type='local',railway_region='west',origin_station_id=excluded.origin_station_id,destination_station_id=excluded.destination_station_id,is_demo=false,is_active=true,is_published=true,source_reference=excluded.source_reference,verified_at=excluded.verified_at,source_id=excluded.source_id,updated_at=now();

insert into public.routes(route_code,name_en,name_bn,railway_region,gauge_type,is_active,is_published,source_id,source_reference,verified_at)
select 'TRAIN-'||t.train_code,t.name_en||' route',t.name_bn||' রুট','west','dual',true,true,t.source_id,t.source_reference,now()
from public.trains t where t.railway_region='west' and t.train_type='local'
on conflict(route_code) do update set name_en=excluded.name_en,name_bn=excluded.name_bn,is_published=true,source_id=excluded.source_id,source_reference=excluded.source_reference,verified_at=now();

insert into public.train_route_assignments(train_id,route_id,direction_code,effective_from,source_id,is_published,verified_at)
select t.id,r.id,t.train_code,'2025-03-10',t.source_id,true,now()
from public.trains t join public.routes r on r.route_code='TRAIN-'||t.train_code
where t.railway_region='west' and t.train_type='local'
on conflict(train_id,route_id,effective_from) do update set is_published=true,verified_at=now();

insert into public.train_schedules(train_id,route_id,schedule_version_id,operating_days,operating_days_status,departure_time,arrival_time,is_published,effective_from,source_id,verified_at)
select t.id,r.id,sv.id,null,'unknown',v.dep::time,v.arr::time,false,'2025-03-10',t.source_id,now()
from (values ('505','Local','লোকাল','PORADAHA','GOALUNDO','12:00','15:30'),
('506','Local','লোকাল','GOALUNDO','PORADAHA','07:30','11:15'),
('507','Local','লোকাল','PORADAHA','RAJBARI','20:00','22:20'),
('508','Local','লোকাল','GOALUNDO','PORADAHA','15:50','19:15'),
('511','Mixed','মিশ্র','GOALUNDO','ISHWARDI','21:30','05:00'),
('512','Mixed','মিশ্র','ISHWARDI','RAJBARI','22:30','03:50'),
('513','Local','লোকাল','RAJBARI','GOALUNDO','06:15','07:00'),
('515','Local','লোকাল','RAJBARI','GOALUNDO','20:15','21:00'),
('541','Local','লোকাল','ISHWARDI','PARBATIPUR','08:15','17:15'),
('542','Local','লোকাল','PARBATIPUR','ISHWARDI','11:40','21:20'),
('585','Local','লোকাল','CHAPAINAWABGANJ','ROHANPUR','22:15','23:50'),
('591','Mixed','মিশ্র','PARBATIPUR','CHILAHATI','00:00','03:40'),
('592','Mixed','মিশ্র','CHILAHATI','PARBATIPUR','07:30','10:40'),
('411','Local','লোকাল','LALMONIRHAT','PARBATIPUR','05:00','07:30'),
('412','Local','লোকাল','PARBATIPUR','LALMONIRHAT','10:15','12:30'),
('413','Mixed','মিশ্র','LALMONIRHAT','PARBATIPUR','22:30','01:55'),
('414','Mixed','মিশ্র','PARBATIPUR','LALMONIRHAT','21:30','01:10'),
('415','Local','লোকাল','RAMNA_BAZAR','RANGPUR','12:10','15:25'),
('416','Local','লোকাল','RANGPUR','KURIGRAM','15:55','17:20'),
('421','Local','লোকাল','KURIGRAM','PARBATIPUR','17:40','20:40'),
('422','Local','লোকাল','PARBATIPUR','RAMNA_BAZAR','07:00','11:50'),
('431','Local','লোকাল','PARBATIPUR','PANCHAGARH','10:00','14:45'),
('432','Mixed','মিশ্র','PANCHAGARH','PARBATIPUR','10:00','22:40'),
('433','Mixed','মিশ্র','PARBATIPUR','PANCHAGARH','00:00','08:00'),
('434','Local','লোকাল','PANCHAGARH','PARBATIPUR','16:00','19:40'),
('451','Mixed','মিশ্র','LALMONIRHAT','BURIMARI','04:30','09:25'),
('452','Mixed','মিশ্র','BURIMARI','LALMONIRHAT','11:40','17:10'),
('453','Local','লোকাল','LALMONIRHAT','BURIMARI','13:05','16:15'),
('454','Local','লোকাল','BURIMARI','LALMONIRHAT','17:00','19:50'),
('455','Local','লোকাল','LALMONIRHAT','BURIMARI','20:40','23:30'),
('456','Local','লোকাল','BURIMARI','LALMONIRHAT','06:00','08:25'),
('461','Local','লোকাল','LALMONIRHAT','PARBATIPUR','08:50','11:20'),
('462','Local','লোকাল','PARBATIPUR','LALMONIRHAT','18:20','20:30'),
('481','Local','লোকাল','SANTAHAR','LALMONIRHAT','10:40','17:55'),
('482','Local','লোকাল','LALMONIRHAT','SANTAHAR','05:20','13:10'),
('491','Local','লোকাল','SANTAHAR','BONARPARA','18:40','22:10'),
('492','Local','লোকাল','BONARPARA','SANTAHAR','07:00','10:20')) as v(code,en,bn,origin,dest,dep,arr)
join public.trains t on t.train_code=v.code
join public.routes r on r.route_code='TRAIN-'||t.train_code
join public.schedule_versions sv on sv.version_code='BR-WTT54-WEST-2025-03-10'
on conflict do nothing;
commit;