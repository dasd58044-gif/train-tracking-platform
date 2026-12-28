# Agent and Contributor Instructions

## Project
Build a reliable train-information and tracking platform. The first release is a responsive website; future Android and iOS apps will consume the same versioned API.

## Architecture
- Frontend: Next.js with TypeScript.
- Backend (initial production architecture): Next.js App Router as a modular monolith using Route Handlers, Server Actions, and a server-only Data Access Layer. Supabase Auth + PostgreSQL are the managed identity/database services.
- Do not add Laravel for the initial release. Keep domain modules and API contracts framework-independent so a dedicated Laravel/service backend can be extracted later if measurable workload or operational requirements justify it.
- Database: PostgreSQL; use PostGIS only where geospatial queries require it.
- Cache and background jobs: begin with Supabase/Postgres-backed mechanisms or a managed queue only when needed; do not run long jobs inside request handlers. Add Redis/worker infrastructure only when workload requires it.
- Maps: MapLibre with a tile provider whose terms permit the intended use.
- API prefix: /api/v1.
- Keep frontend, domain services, data-access layer, and API contracts independently testable even while deployed as one Next.js application.

## Non-negotiable data integrity
- Never invent train schedules, station facts, service status, or live train coordinates.
- Record the source, observation time, and confidence for every tracking observation.
- Distinguish scheduled information from live information.
- Mark stale, estimated, user-reported, and officially sourced data clearly.
- Passenger location sharing must be opt-in, revocable, and privacy-preserving.
- Do not expose a passenger's identity or precise personal location to other users.
- Do not treat an unverified crowd report as confirmed railway data.

## Engineering rules
- Use stable, supported dependency versions; document important version choices.
- Validate all API input and authorize privileged operations server-side.
- Keep secrets out of source control. Use environment variables and committed .env.example files with placeholders only.
- Add automated tests for business logic, API validation, authorization, and data freshness.
- Database changes must use reversible/documented migrations where practical.
- Document API behavior and any assumptions.
- Use accessible, responsive UI patterns and clear loading, empty, and error states.
- Do not add fake production data. Clearly label fixtures and seed data as demo-only.
- Never commit directly to main when a branch/PR workflow is available.
- Never deploy to production or run destructive production database operations without explicit human approval.
- Do not add production credentials to AI-agent environments.

## Before declaring work complete
1. Run relevant formatters, linters, type checks, and tests.
2. Report exactly what ran and whether it passed.
3. Note migrations, configuration, and manual setup still required.
4. Summarize changed files and any known limitations.
