# Initial Architecture

## Product scope
The initial product is a responsive train information website for Bangladesh. Mobile applications are a later phase and should reuse the same backend API.

## System boundaries

```text
Web browser
   |
   v
Next.js + TypeScript
   |
   v
Laravel REST API (/api/v1)
   |             |
   v             v
PostgreSQL     Redis
   |
   +-- stations, routes, trains, schedules
   +-- dated train runs
   +-- tracking sources and raw observations
   +-- selected live positions and audit history

Future Android/iOS clients ---> same Laravel REST API
```

## Core domain concepts
- Railway: operator or railway authority.
- Station: a named station with verified location and identifiers.
- Train: a stable service identity, not a particular day's movement.
- Route: an ordered sequence of stations.
- Route station: a station's position and scheduled timing on a route.
- Train run: one dated instance of a train service.
- Tracking source: an official feed, approved device, or user-report channel.
- Location observation: immutable raw position or status observation with source and observed-at time.
- Live position: the currently selected position derived from observations, with freshness and confidence metadata.

## Data principles
Store raw observations separately from the selected live position. Preserve provenance and timestamps so that a later process can reject bad or stale observations without losing the audit trail. A train's live position must never be represented as official unless it came from a verified official source.

## Initial API areas
- `GET /api/v1/trains`
- `GET /api/v1/trains/{train}`
- `GET /api/v1/stations`
- `GET /api/v1/stations/{station}`
- `GET /api/v1/routes/search`
- `GET /api/v1/live/trains`
- `GET /api/v1/live/trains/{trainRun}`

Administrative write endpoints will require authentication, role-based authorization, validation, and audit logging. Tracking-ingestion endpoints will be added only after source authenticity and abuse controls are designed.

## Initial entity inventory
railways, stations, trains, routes, route_stations, schedules, train_runs, tracking_sources, location_observations, live_positions, location_reports, report_verifications, users, favourites, notifications, advertisements, ad_placements, audit_logs, system_settings.

This is a planning inventory, not a final migration specification. Relationships, constraints, indexes, retention, and access rules must be reviewed before implementation.

## Realtime and maps
Use Redis-backed queues/cache where appropriate. Add realtime broadcasting only after the polling/API contract and update frequency are defined. MapLibre is the proposed map renderer; select a tile provider after reviewing attribution, usage limits, and licensing.

## Key external dependency
Reliable official railway schedules and live tracking feeds are not assumed to be available. Data access, permission, coverage, and update frequency must be verified before promising live tracking functionality.
