# TrainBondhu — Current Architecture

## Product scope

TrainBondhu is a Bengali-first train information website for Bangladesh. It is an independent project, not Bangladesh Railway, an authorized ticket seller, or an official live-tracking service.

## Implemented system

~~~text
Passenger browser
       |
       v
Next.js App Router + TypeScript (Vercel)
       |
       +---- Server Components / route handlers
       |                 |
       |                 v
       |           Supabase Auth + PostgreSQL
       |
       +---- Admin UI
       |       |
       |       +-- server-side role/permission checks
       |       +-- reviewed timetable workflows
       |       +-- audit-related records
       |
       +---- MapLibre client map
               |
               +-- displays only fresh, verified, public positions
~~~

There is no separate Laravel API or Redis service in the current deployed architecture. The HTTP API is implemented in Next.js route handlers. Do not document Laravel/Redis as deployed dependencies unless they are actually added.

## Main domain entities

The Supabase schema includes stations, trains, railway zones, data sources, import batches, station aliases, routes, route stations, train schedules, schedule versions, schedule stops, train runs, tracking sources, location observations, live positions, passenger reports, user roles, audit logs and ad placements.

## Data integrity and publication

- Keep provenance (source_id, source reference, verification timestamps and import batches) with imported records.
- Separate raw location observations from selected live positions.
- A public live position must be verified, explicitly public and fresh.
- Never calculate a rail ETA from straight-line GPS distance.
- ETA requires trusted rail-chainage and positive rolling speed derived from verified observations.
- Timetable-derived estimates, demo data and passenger reports must never be described as official GPS positions.
- Unknown operating-day masks and unverified stop sequences must not be published as confirmed data.

## Current data limitations

The current database inspection found:
- 102 station records (99 active and published)
- 183 train records (181 active and published)
- 181 route records
- 181 train-schedule records (78 published)
- 0 schedule-stop records
- 4 data-source records (3 active)

These are a point-in-time operational snapshot, not a guarantee that the database has complete national coverage. In particular, the absence of schedule stops prevents complete stop-by-stop route and timetable functionality.

## Tracking boundary

No authorized GPS/TTMS feed is currently connected. The tracking interface should return an honest empty/no-feed state until an authorized source is configured and validated. Community reporting remains disabled by default and must not be enabled until privacy notice, consent where required, retention/deletion, moderation, abuse prevention, correction handling and legal review are complete.

## Admin security

- Authenticate with Supabase Auth.
- Enforce role permissions on the server for every sensitive action; hiding a button is not authorization.
- Keep Supabase service-role/secret credentials server-side only.
- Use least privilege, MFA where available, and audit sensitive administrative changes.
- Review migrations against the exact target project and back up production before schema changes.

## External dependencies

- Official/publicly authorized railway data is required for authoritative schedules and live tracking.
- MapLibre requires a tile/style provider; review attribution, availability, usage limits and licensing.
- Vercel build/deployment availability is subject to the account's current limits.

## Release gates

A release is complete only when GitHub Actions passes tests, TypeScript and production build; the exact database migration has been reviewed and applied to the intended project if needed; Vercel has a READY production deployment for the intended commit; and legal, privacy, data-source and content checks are complete.
