# Backend Architecture Decision: Next.js Modular Monolith

**Status:** Accepted for the initial public release  
**Date:** 2026-12-29  
**Decision:** Use Next.js App Router for both the passenger-facing web application and the initial server-side backend/admin application. Do not introduce a separate Laravel service in the first release.

## Context

The project already uses Next.js, TypeScript, Supabase PostgreSQL, and Vercel Preview deployments. Adding a second application framework now would add another runtime, deployment pipeline, API boundary, authentication integration, and operational surface before the product has real railway data or meaningful traffic.

Next.js supports a Backend-for-Frontend pattern through Route Handlers and server-side functions. This is sufficient for the initial directory, timetable, journey-search, admin CRUD, moderation, and controlled import workflows, provided that request handlers remain short-lived and all sensitive authorization is checked server-side.

## Initial production stack

- **Web + admin UI:** Next.js App Router + TypeScript.
- **Backend/API:** Next.js Route Handlers under `/api/v1`, Server Actions for same-app mutations, and server-only domain services.
- **Identity:** Supabase Auth.
- **Database:** Supabase PostgreSQL with RLS.
- **Authorization:** server-side role/permission checks in a central Data Access Layer, plus least-privilege database policies. UI visibility is not authorization.
- **Validation:** schema validation at every public and admin boundary; strict DTOs; normalized error responses.
- **Background work:** short tasks only in request handlers. Long-running imports, PDF extraction, notifications, and scheduled reconciliation must use a managed job/worker mechanism, not a long-running HTTP request.
- **Maps:** MapLibre with a licensed, configurable tile provider.
- **Observability:** structured logs, request IDs, error reporting, health checks, and audit logs for admin actions.

## Initial RBAC and tracking implementation

The first admin security layer uses Supabase Auth cookie sessions with `@supabase/ssr`, a server-only permission guard, and a database-backed role assignment table. Roles are read under a per-user RLS policy; role writes are unavailable to browser clients. The privileged server API uses a server-only Supabase secret key and database functions that atomically mutate roles and append audit records. The final active super administrator is protected against concurrent revocation. Admin roles must be bootstrapped through the trusted SQL Editor.

The initial role set is `super_admin`, `admin`, `timetable_editor`, `tracking_operator`, `data_reviewer`, and `support_agent`. Every protected page and API route must enforce permission server-side; UI visibility is not an authorization boundary.

Station-specific live tracking is designed around a verified public live position, a published directional schedule, route station chainage, and a rolling speed derived from recent verified observations. ETA must never use straight-line GPS distance. If map-matched rail progress, a fresh position, or a usable speed is unavailable, the API returns an unavailable ETA rather than inventing one. The live API only exposes positions already allowed by the public RLS policy and filters out observations older than ten minutes.

## Suggested application modules

```text
app/
  (public)/
  admin/
  api/v1/
lib/
  auth/
  dal/
  domain/
    stations/
    trains/
    routes/
    timetables/
    fares/
    tracking/
    imports/
  validation/
  observability/
```

Keep business rules out of page components and route files. Route Handlers should parse and validate requests, call domain services, and return DTOs. Server Components should read directly through the server-side data-access layer rather than making an HTTP request back into the same app.

## Security requirements

1. Never expose Supabase service-role credentials to browser code.
2. Use the public/publishable key only where intended; RLS must protect all client-accessible tables.
3. Verify the user's session and role in every privileged Route Handler and Server Action. Do not rely only on middleware/proxy, layout checks, or hidden buttons.
4. Admin roles must be granted by a trusted server-side process, not by public signup or client-submitted metadata.
5. Use a central server-only DAL and return only fields needed by each page/API response.
6. Rate-limit login, search, report submission, and admin mutation endpoints.
7. Add CSRF/origin protections where cookie-authenticated mutation endpoints require them.
8. Log privileged changes in audit_logs; never log credentials, tokens, or precise passenger location.
9. Use separate Preview/Staging and Production environments and database projects when available.
10. Do not publish any railway data until its source, effective date, validation state, and freshness are known.

## Why not Laravel yet?

Laravel is excellent for mature domain-heavy APIs, queue workers, scheduling, policies, and long-running background processing. However, introducing it now would mean maintaining PHP runtime and deployment, a separate API, cross-service authentication, CORS/session decisions, and two codebases. The current product has not yet demonstrated a workload that requires this separation.

## When to add Laravel or a dedicated worker

Revisit the decision if one or more measurable triggers occur:

- Timetable/PDF imports and reconciliation need durable long-running workers, retries, batching, and operational dashboards beyond managed jobs.
- Notification fan-out or data ingestion requires sustained queue throughput and independent worker scaling.
- Multiple clients (web, Android, iOS, external partners) need a stable API with independent release cycles.
- Realtime ingestion or high-frequency train telemetry needs a dedicated always-on service.
- The Next.js host's request duration, concurrency, memory, or runtime constraints are repeatedly reached.
- A separate backend team or service boundary becomes operationally useful.

If only background jobs become necessary, add a worker/queue service first; do not automatically rewrite the entire backend in Laravel.

## Deployment caveat

Use a Node.js runtime or a hosting adapter that has been verified for the Next.js features actually used. Static export is not suitable for this architecture because admin sessions, Route Handlers with mutations, and server-side authorization require a runtime. Confirm commercial hosting terms before a public commercial launch.

## Consequences

- Faster development and one primary codebase for the initial release.
- Shared TypeScript types and validation between UI and API.
- Fewer deployments and fewer cross-service failure modes.
- The team must enforce modular boundaries to prevent a monolithic, tangled codebase.
- Long-running work must be offloaded rather than performed inside a request.
- Laravel remains a future option, not a mandatory prerequisite.
