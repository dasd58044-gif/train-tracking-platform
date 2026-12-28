# Implementation Roadmap

## Phase 0 — Verify foundations
- Confirm repository access, branch strategy, and project conventions.
- Verify official railway data sources, reuse permissions, and update frequency.
- Agree on the first release's train and station coverage.

## Phase 1 — Domain and API design
- Finalize train, train-run, station, route, schedule, and source models.
- Define API response formats, validation, pagination, and error conventions.
- Define data freshness and provenance labels.
- Review privacy and abuse controls for user-submitted reports.

## Phase 2 — Website MVP
- Build responsive Next.js pages for train search, station information, route details, and service notices.
- Build Laravel read APIs and protected administrative APIs.
- Add PostgreSQL migrations, seed only clearly marked demo fixtures, and automated tests.

## Phase 3 — Tracking
- Integrate only verified and permitted data sources.
- Store immutable observations and derive a freshness-aware live position.
- Add confidence labels, stale-data handling, monitoring, and audit logs.
- Add consent-based user reports only after moderation and privacy controls are ready.

## Phase 4 — Production readiness
- Add CI checks, staging deployment, backups, monitoring, rate limits, security review, and rollback procedures.
- Require human approval for production releases.
- Measure performance and accessibility.

## Phase 5 — Mobile clients
- Build Android/iOS clients against the stable versioned API.
- Add push notifications with user controls and clear notification preferences.

## Release gates
Do not describe a train as live-tracked until a real, permitted source is integrated and its freshness is visible. Do not launch public passenger location sharing without opt-in, abuse prevention, and privacy review.
