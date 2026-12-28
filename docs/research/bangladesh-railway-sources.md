# Bangladesh Railway source research (initial)

Research checked: 2026-12-29.

## Primary official sources
- Bangladesh Railway portal: https://railway.gov.bd/
  - Provides separate links for all-train timetable, East Zone timetable, West Zone timetable, international passenger timetable, station/coach reservation-charge information, East/West fare lists and e-ticket portal.
  - The portal showed a notice dated 2026-12-24 changing advance ticket purchase timing; operational notices must be checked before publishing booking guidance.
- All-train timetable landing page: https://railway.gov.bd/pages/static-pages/691997d5933eb65569ddf8e2
  - Portal page updated 2026-06-11; links the East and West timetables.
- East Zone timetable page: https://railway.gov.bd/pages/static-pages/691997bf933eb65569ddec51
  - Working Timetable No. 54, effective 2025-03-10; portal content last updated 2025-03-12. The linked 8-page PDF separates intercity services, proposed services, mail/commuter services, stop-by-stop times and weekly-off-day information. The blank off-day cells must remain unknown until verified.
- West Zone timetable page: https://railway.gov.bd/pages/static-pages/691997b8933eb65569dde71d
  - Working Timetable No. 54, effective 2025-03-10; portal content last updated 2025-03-12. The linked 15-page PDF includes intercity, mail/commuter, local/mixed service lists, stop-level timing tables and station-wise departure/arrival information. Its summary table reports 64 domestic + 6 international intercity services, 70 mail/commuter, 37 local/mixed and 19 goods/PNV services (196 total across categories); do not mistake this total for 196 passenger trains.
- TTMS description: https://railway.gov.bd/sites/default/files/files/railway.portal.gov.bd/page/234e838d_1b7e_4290_b5a7_e38abe133def/TTMS01.pdf
  - Official document describes a GPS/GPRS-based Train Tracking & Monitoring System launched 2014-01-16 and an SMS information service using 16318. This is historical documentation, not proof of a current public API or permission for third-party access.
- Bangladesh Railway Information Book 2022: https://objectstorage.ap-dcc-gazipur-1.oraclecloud15.com/n/axvjbnqprylg/b/V2Ministry/o/office-mor/2024/12/14fc2a0124104478a9047df65e474221.pdf
  - Historical network/statistical reference; not current operational timetable.
- Official e-ticket portal: https://eticket.railway.gov.bd/
  - Booking/payment is operated on the official portal. Third-party ticketing must wait for formal authorization/API/contract.

## Supplementary open mapping references (not authoritative timetable data)
- OpenStreetMap data is ODbL open data with attribution requirements: https://www.openstreetmap.org/copyright
- OSM standard tile service has limited capacity, best-effort availability and no SLA. It requires attribution, caching and compliant usage: https://operations.osmfoundation.org/policies/tiles/
- A community-created Bangladesh passenger route map reports 48 routes and 164 train services, with track geometry and station positions derived from OpenStreetMap and service/stop lists sourced from the Bangladesh Railway e-ticket Train Information page in Dec 2026: https://commons.wikimedia.org/wiki/File:Bangladesh_Railway_passenger_routes_map.svg
  - Treat as a cross-check only. Verify all route, station, service and gauge data against current official source files before import.

## Import plan
1. Preserve the exact official East and West WTT-54 PDFs as source artefacts. Extract every train number, name, weekly off day, origin/destination and intermediate stop/time, retaining PDF page and table coordinates for audit.
2. Normalize Bengali and English station spellings into canonical station IDs, preserving aliases.
3. Compare all services with latest official notices and ticketing train-information output.
4. Build an import preview with source page, effective date, row-level validation and exception report.
5. Import only after a human data review; keep the original source, checksum, import batch and superseded timetable versions.
6. Import official fare tables separately; do not calculate a price from distance or a stale PDF.

## Product opportunities
- Journey planner: autocomplete, date-aware services, direct/connecting journeys, clear weekly off-day handling, overnight arrival.
- Train detail: stop timeline, scheduled arrival/departure, fare classes, service notices, source and last-verified time.
- Station detail: platform/station amenities only when sourced, nearby access directions, station contacts from official directory.
- Live map: official GPS if authorized; otherwise clear “live data unavailable” state. Never interpolate scheduled time into a fake live marker.
- Passenger map: show the viewer's own location locally after browser permission; never make their precise location public.
- Booking: official outbound ticket link now; partner API only after written authorization.


## Free-tier and commercial-use checks
- Vercel Hobby terms: https://vercel.com/legal/terms — personal/non-commercial use only. Do not assume it is suitable for the eventual commercial platform.
- Cloudflare Pages limits: https://developers.cloudflare.com/pages/platform/limits/ — Free includes up to 500 builds/month, one concurrent build, 20,000 files/site and 100 custom domains/project. Static asset requests are unlimited according to Pages Functions pricing: https://developers.cloudflare.com/pages/functions/pricing/
- Cloudflare Workers Free limits: https://developers.cloudflare.com/workers/platform/limits/ — 100,000 requests/day and 10 ms CPU per invocation. Full Next.js SSR compatibility must be benchmarked.
- Cloudflare currently recommends vinext for new Next.js on Workers, but the docs identify it as beta; the existing project is Next.js 15.5.7. Evaluate OpenNext compatibility or static export before migrating deployment.
- Free-tier choice must be based on commercial-use terms, not only the $0 price. Supabase Free quotas and pause/backup limitations must also be monitored.


## Important interpretation from WTT-54
- East and West are separate timetable sections; do not assume the same train number range or stop pattern applies across both.
- A train number identifies a directional service. Paired numbers (for example, an up and down service) must remain separate service records.
- The PDFs include intercity, mail/commuter and local/mixed categories; do not build the data model around intercity-only service.
- Stop lists and times are distinct from the route corridor. One route can have multiple directional services and different stopping patterns.
- Overnight arrivals require a day offset, not a negative/incorrect time calculation.
- The weekly-off-day column is sometimes blank. Store the operating-day state as unknown until a source explicitly establishes the service calendar; never interpret a blank as “runs every day”.
- West WTT-54's summary counts include goods/PNV services; passenger search must filter service categories and must not show freight services as passenger trains.
