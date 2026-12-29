# Authorized live tracking ingestion

## Current state

No Bangladesh Railway GPS/TTMS integration is connected. The endpoint below is an adapter boundary only; it does not create a right to access TTMS or any third-party feed. Obtain written authorization and a documented feed contract before enabling a source.

## Server configuration

Set these server-only deployment variables:

- `SUPABASE_SECRET_KEY`: Supabase secret key used only by server-side ingestion.
- `TRACKING_INGEST_SECRET`: at least 32 random characters, shared securely with the authorized feed provider.

Never use a `NEXT_PUBLIC_` prefix for either secret. Rotate the HMAC secret if it is exposed.

## Request

Send `POST /api/v1/internal/tracking/ingest` with JSON content type.

Required headers:

- `x-railbondhu-timestamp`: Unix timestamp in seconds.
- `x-railbondhu-signature`: lowercase/uppercase hex HMAC-SHA256 of `<timestamp>.<exact-raw-request-body>`, using `TRACKING_INGEST_SECRET`.

The timestamp must be within 120 seconds of server time. The body is limited to 8 KiB. Duplicate event IDs are rejected.

Example body shape (use real authorized identifiers and source values only):

```json
{
  "tracking_source_id": "00000000-0000-4000-8000-000000000001",
  "train_run_id": "00000000-0000-4000-8000-000000000002",
  "external_event_id": "provider-event-unique-id",
  "latitude": 24.000000,
  "longitude": 89.000000,
  "accuracy_m": 20,
  "speed_kmh": 55,
  "track_progress_km": 123.4,
  "observed_at": "2026-12-29T00:00:00.000Z",
  "confidence": 0.98
}
```

The example coordinates and identifiers are placeholders, not a real train position.

## Server-side checks

The database function accepts events only when:

1. The tracking source is active and explicitly authorized.
2. The linked data source is active and marked official or authorized partner.
3. A non-empty permission reference is recorded for the source.
4. The train run, train, schedule and timetable version are published and the run is not cancelled/completed.
5. The observation timestamp is fresh and within the accepted clock-skew window.
6. Coordinates, speed, confidence and route chainage pass range checks.
7. The map-matched chainage is within the published directional route.

The raw observation and current public position are written transactionally. Rolling speed is derived from two recent, verified map-matched chainage observations from the same source/run. If progress regresses, speed becomes unavailable rather than producing a misleading ETA. The current position advances only when the incoming observation is newer.

## Passenger ETA behavior

The public tracking API is:

`GET /api/v1/tracking/trains?stationId=<published-station-uuid>`

It returns only fresh public positions permitted by RLS. The target station must be in the train's published schedule. Each directional train service must use a route whose chainage starts at that service's origin; inbound and outbound directions must not share reversed chainage. ETA is calculated from remaining rail-chainage divided by verified rolling speed, plus known scheduled halts before the target station. It is deliberately unavailable when chainage, speed or freshness is missing. The web page refreshes the selected station every 15 seconds.

No passenger GPS is collected by this integration.

## Map display

The passenger tracking page uses MapLibre GL JS with a configurable style URL. The default MVP basemap is OpenFreeMap Liberty; it is a separate tile/style service, not the source of train positions. Map tiles and train telemetry are independent systems. The map includes provider attribution. OpenFreeMap is a practical early basemap, but it does not provide an SLA; keep the style URL configurable and select a contracted provider before relying on it for a high-availability commercial launch.


## Passenger community reporting

The train detail page exposes a station-based report form. It does not collect passenger GPS or continuous device location. The report is accepted into a private moderation queue and is never treated as an official railway position.

- `POST /api/v1/tracking/reports` accepts a published train, published station, report type and explicit first-hand-observation confirmation.
- The server derives a short-lived reporter key using HMAC-SHA256 over the platform client IP and user-agent, keyed by the server-only Supabase secret key. The raw IP is not stored.
- The database limits a reporter key to five reports per hour and rejects a duplicate train/station/type report from the same key for five minutes.
- Reports are initially pending. A report is route-matched only if the selected station exists in that train's published, verified schedule stops for the selected service date.
- Two distinct reporter keys must report the same train, service date, station and event type within ten minutes before the matching reports are automatically marked verified.
- An authorized tracking reviewer may reject a report or approve a route-matched report. The review is written to the admin audit log. A reviewer cannot approve a report if published verified stop data is missing.
- `GET /api/v1/tracking/reports?trainCode=<code>` exposes only an aggregated view with at least two independent, recent, route-matched reports. Raw reporter hashes and individual pending reports are never exposed.
- The admin review queue is available at `/admin/tracking-reports` to users with `tracking:verify`.

### Current data dependency

The current database has 99 published stations but no published `schedule_stops` records. Therefore community reports can be collected into the private pending queue, but they cannot yet become public verified live updates. Import and verify the train-specific station sequence and times before activating public station consensus. This limitation is intentional; a train must not be shown at a station that is not proven to be on its route.

### Operational caveats

IP-plus-user-agent HMAC is an abuse-control signal, not proof of a unique human. Shared networks may cause false rate-limit collisions, and changing networks or browsers can evade the limit. For a larger public launch, add verified user accounts or a privacy-preserving CAPTCHA/attestation provider and monitor abuse. Do not describe this as strong identity verification.
