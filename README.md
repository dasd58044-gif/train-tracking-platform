# Train Tracking Platform

A passenger-focused train information and tracking platform, starting with Bangladesh.

## Project direction

- Web first; mobile apps may follow.
- Frontend: Next.js + TypeScript.
- Backend: Laravel REST API.
- Database: PostgreSQL with PostGIS.
- Cache and queues: Redis.
- Maps: MapLibre with an appropriate OpenStreetMap-compatible tile provider.

## Core principles

- Never fabricate live train locations, schedules, or railway data.
- Show the source and freshness of tracking information.
- Use passenger-submitted location only with clear consent and privacy safeguards.
- Keep raw location observations separate from validated live positions.
- Protect secrets and production data; use reviewed changes and staged deployments.

## Planned areas

- Train, station, route, and schedule information
- Dated train runs
- Live tracking with source and confidence indicators
- Passenger reports and verification
- Favourites and notifications
- Administrative tools and audit logs

## Development

The repository foundation and implementation plan will be documented before production features are added. See `docs/architecture.md` when available.

## Status

Early project setup. No official railway data source or live tracking feed is assumed to be available until verified.
