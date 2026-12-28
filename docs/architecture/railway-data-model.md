# Railway data model and architecture

## Product boundary
This platform is an independent passenger information product. It is not represented as an official Bangladesh Railway service. Official data and authorized live feeds are clearly attributed.

## Domain model
- `railway_zones`: East/West or other administrative groupings, only after source verification.
- `stations`: canonical station record, Bangla/English name, division/district, optional coordinates, gauge/operational metadata.
- `station_aliases`: spelling variants and language aliases for search.
- `trains`: directional passenger service identifiers (for example, outbound and return train numbers are separate records), not locomotive fleet assets.
- `routes` + `route_stations`: ordered track/station sequence, independent of any one train.
- `train_route_assignments`: time-bounded relationship between a train service and route.
- `schedule_versions`: immutable timetable publication/version record.
- `train_schedules` + `schedule_stops`: service calendar and stop-by-stop arrival/departure time. Overnight movement is represented with `day_offset`; weekly operating days use a 7-bit mask (Monday is bit 0 through Sunday bit 6).
- `fare_rules`: origin/destination/class and validity interval, with taxes/fees separated.
- `data_sources` + `import_batches`: source provenance, import history, checksums and validation.
- `tracking_sources`, `train_runs`, `location_observations`, `live_positions`: future live-data pipeline. Observations are append-only evidence; live_positions is a verified, current projection.

## Data quality rules
1. Never promote an unverified row to public data.
2. Keep a source reference, fetched/imported time and effective date/version.
3. Timetable schedule and actual movement are different datasets.
4. A stale position is not displayed as live. The initial public policy expires positions after 10 minutes; this can be tuned per source cadence.
5. Train numbers in opposite directions are distinct services.
6. A route's ordered stations must be verified from the effective timetable; a line on a map is not proof that a train stops there.
7. Keep original source files and import checksums outside the public API; do not store credentials in source records.

## Mapping
- MapLibre GL JS is the rendering layer.
- OpenStreetMap-derived vector/raster tiles may be used only with a provider whose licence, attribution and commercial-use terms match the product. The public OSM standard tile service is best-effort and has no SLA; it is not an unlimited production tile backend.
- Use a provider adapter/configuration so tile hosts can be changed without rewriting map components.
- Satellite imagery is a separate licensed imagery layer (not supplied by OpenStreetMap). Add it only after choosing a provider whose imagery licence permits the app's use.
- Station coordinates and route geometry must have source and confidence metadata. Where route geometry is incomplete, show a dashed/approximate line or no line rather than inventing track geometry.

## Live train and passenger map
- Official TTMS / operator data is preferred, subject to written permission and a documented integration contract.
- Do not scrape a private app, infer train positions from timetables, or present interpolated coordinates as GPS.
- If no official feed is available, an opt-in passenger-reported signal may be evaluated later, but it must be labelled community-reported, aggregated, rate-limited, abuse-resistant and privacy-preserving. It must not expose passenger identity or exact personal location.
- Passenger device location is used only after explicit consent, for the selected trip and a short retention window. Users can stop sharing at any time; no background tracking by default.
- A map may show the user's own device location locally without uploading it.

## Security baseline
- RLS enabled for every exposed table.
- Explicit table grants; public clients have SELECT only on intended public datasets.
- All writes/imports/admin actions go through a trusted server or controlled operator workflow.
- Never expose service-role credentials in browser code.
- Keep location observations and source/import metadata private.
- Validate all values server-side; audit privileged edits; apply rate limits at the API edge.
- Use staged migrations, backups and rollback plans before production changes.

## Ticketing boundary
- Until Bangladesh Railway authorizes an API/partner flow, show official ticket purchase as an outbound link only.
- Do not collect passenger payment or booking data, claim seat availability, or issue tickets without a written integration agreement and an approved payment/booking flow.
