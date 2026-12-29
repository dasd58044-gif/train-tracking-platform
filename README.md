# TrainBondhu

A Bengali-first, passenger-focused train information website for Bangladesh. TrainBondhu is an independent information project and is **not** Bangladesh Railway or an authorized ticketing/live-tracking service.

## Current technology

- Next.js App Router + TypeScript + React
- Supabase PostgreSQL for train, station, timetable, tracking, role, audit and ad-placement data
- Supabase Auth with server-side role/permission checks for admin pages
- MapLibre GL for map rendering
- Vercel for hosting and GitHub Actions for CI

The current repository does not contain a separate Laravel API or Redis service. The API routes are implemented in the Next.js application and use Supabase.

## Implemented areas

- Bengali homepage and train search
- Station directory and station details
- Train and station data backed by Supabase
- Tracking interface that only displays fresh, verified, public position records
- ETA calculation guarded by verified rail-chainage and rolling-speed requirements
- Admin authentication shell, role/permission model, audit-related database structures
- Timetable-stop import/review workflow
- Structured custom ad placements (not an AdSense integration)
- Seven Bengali travel guides with source notes, internal links, FAQs and structured metadata
- About, Terms, Privacy, Disclaimer, Editorial Policy, Corrections, Copyright and Contact pages

## Important operational limitations

- No authorized Bangladesh Railway GPS/TTMS feed is connected. The website must not claim that live train tracking is available.
- The database currently has no schedule-stop rows. Stop-by-stop route search, full timetable display and schedule-based tracking cannot be considered complete until verified stop data is imported.
- Passenger community reporting is disabled by default. Do not enable it until privacy, retention, moderation, abuse controls and legal review are complete.
- Custom ad slots are placeholders for clearly labelled direct placements. They are not Google AdSense code.
- Legal/policy pages are drafts and must remain noindex until the responsible operator, contact details, actual data flows and local legal review are completed.
- No invented train, station, stop, timetable, GPS or ETA data may be published.

## Development

Run npm install, npm run test, npm run typecheck, npm run build and npm run dev as appropriate.

## Release process

1. Make changes on a feature branch.
2. Run tests, TypeScript and production build through GitHub Actions.
3. Review the database migration against the exact intended Supabase project and its live schema.
4. Verify the Vercel deployment references the intended merge commit before calling it live.
5. Keep production secrets server-side; never commit credentials or expose service-role keys in NEXT_PUBLIC_* variables.

## Production domain

https://train-tracking-platform.vercel.app/
