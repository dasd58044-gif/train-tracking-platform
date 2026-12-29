# Official train stop-list import

## Access

- Import and draft review require `timetable:write`.
- Publication requires `timetable:publish`.
- Workspace: `/admin/timetable/stops`.

## CSV columns

Required:
- `train_code`: published train number.
- `station_code`: unique station code. Existing published stations may be reused.
- `stop_sequence`: 1-based sequence from origin to destination.
- `arrival_time` and `departure_time`: `HH:MM`; at least one must be present.

For a station not yet in the directory, also supply both `station_name_en` and `station_name_bn`. It is created as an unpublished station draft. Optional:
- `day_offset`: 0, 1 or 2 for overnight journeys.
- `halt_minutes`: scheduled halt.
- `distance_from_origin_km`: verified rail-chainage for ETA calculations. If distance is omitted, ETA remains unavailable.

Example header:

```csv
train_code,station_code,station_name_en,station_name_bn,stop_sequence,arrival_time,departure_time,day_offset,halt_minutes,distance_from_origin_km
```

## Workflow

1. Choose the official East or West WTT-54 source and enter its exact document reference/effective date.
2. Upload a UTF-8 CSV. The browser previews the first rows before sending.
3. The server validates the whole batch in one database transaction. Invalid rows roll back the entire import.
4. Stops and any new stations are stored as drafts; they are not public.
5. An administrator reviews each train's complete sequence and publishes it separately.
6. Publication requires one official source, contiguous sequence numbers starting at 1, the published train's exact origin and destination as first/last stops, and official/authorized provenance for every station.
7. If route distances are supplied, they must cover every stop or none. Partial chainage is rejected to prevent misleading ETA.

The import uses only active sources with `authority_level` equal to `official` or `authorized_partner`. Do not use community-scraped data as an official source. Preserve the source PDF, effective date, and any correction notice for each import.
