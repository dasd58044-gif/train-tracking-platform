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
- `train_schedules` + `schedule_stops`: service calendar and stop-by-stop arrival/departure time. Overnight movement is represented with `day_offset`; weekly operating days use a nullable 7-bit mask (Monday is bit 0 through Sunday bit 6) plus an explicit known/unknown status. A blank weekly-off field in a source is not silently interpreted as daily operation.
- `fare_rules`: origin/destination/class and validity interval, with taxes/fees separated.
- `data_sources` + `import_batches`: source provenance, import history, checksums and validation.
- `tracking_sources`, `train_runs`, `location_observations`, `live_positions`: future live-data pipeline. Observations are append-only evidence; live_positions is a verified, current projection.

## Initial database seed

The foundation migration registers four official source records (the Bangladesh Railway portal, East and West WTT-54 PDFs, and the historical TTMS document). These are source metadata only. No real station, train, route, timetable, fare, or live-position rows have been imported or published yet. WTT-54 is an effective-2025 timetable snapshot and must be reconciled with later notices before operational use.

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
- MapLibre GL JS is the open-source renderer. OpenFreeMap is the preferred initial OSM-derived tile candidate: its published FAQ says commercial use is allowed and its public instance has no request cap, but it has no SLA or personalized support. Keep the tile/style URL configurable and provide a provider fallback.
- Do not use the public OpenStreetMap standard tile endpoint as an unlimited production backend. Its capacity is limited and best-effort; follow its caching and attribution policy.
- OSM data is ODbL open data, including commercial use, with visible attribution and share-alike obligations for derived databases. Keep licensing notes with imported datasets.
- Use a provider adapter/configuration so tile hosts can be changed without rewriting map components.
- Satellite imagery is a separate licensed imagery layer (not supplied by OpenStreetMap). Do not assume free satellite tiles can be reused commercially: Esri's general website/service terms restrict external commercial reuse unless separately authorized. Add imagery only after confirming the exact provider's current licence and terms.
- Station coordinates and route geometry must have source and confidence metadata. Where route geometry is incomplete, show a dashed/approximate line or no line rather than inventing track geometry.

## Live train and passenger map
- Official TTMS / operator data is preferred, subject to written permission and a documented integration contract. Bangladesh Railway's historical TTMS document describes GPS/GPRS tracking and the 16318 SMS information service, but it is not a current public API specification or third-party data permission.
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


## Free-tier deployment policy
- Vercel Hobby is limited by Vercel's terms to personal or non-commercial use. Do not use it for the commercial service once the platform is operated as a business.
- MapTiler Cloud Free is for testing/prototyping and non-commercial use; do not use it as the production map source for a commercial product.
- Candidate zero-cost commercial-capable path: static Next.js export on Cloudflare Pages Free plus Supabase Free, after verifying the static-export compatibility of each feature. Cloudflare Workers Free can host future API routes but has a 100,000 requests/day and 10 ms CPU limit, so benchmark before moving SSR or realtime workloads there.
- Keep a deployment adapter boundary and avoid binding core domain logic to Vercel-only features.
- Free tiers have no contractual uptime guarantee; document that limitation and upgrade only when measured traffic, reliability or compliance needs justify it.
