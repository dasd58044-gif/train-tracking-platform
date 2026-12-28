# Core Data Model — Draft

This is a logical model for review before database migrations are written.

## Reference entities
- `railways`: operator/authority metadata.
- `stations`: stable station identity, verified name, code, optional verified coordinates.
- `trains`: stable service identity and operator reference.
- `routes`: named route/service pattern.
- `route_stations`: ordered station membership for a route.
- `schedules`: planned arrival/departure values, effective dates, and source reference.

## Dated operation
- `train_runs`: one dated operating instance of a train service, linked to a train and schedule/route where known.
- A train service and a train run are different concepts. Never store a day's current position directly on the stable train record.

## Tracking provenance
- `tracking_sources`: source type, verification state, terms/permission notes, and operational metadata.
- `location_observations`: append-only raw observation with train_run, source, coordinates/status, observed_at, received_at, validation result, and confidence inputs.
- `live_positions`: selected current position per train_run, derived from accepted observations; include source, observed_at, calculated_at, confidence, and freshness.
- `location_reports`: user-submitted reports, kept separate from official observations.
- `report_verifications`: moderation/verification actions with actor, decision, timestamp, and audit reference.

## User and platform
- `users`, `favourites`, `notifications`
- `advertisements`, `ad_placements`
- `audit_logs`, `system_settings`

## Integrity and privacy requirements
1. Preserve source and timestamps for every observation.
2. Raw observations are not overwritten when a newer observation arrives.
3. A derived live position must reference the observation that produced it.
4. Reject invalid coordinates and implausible time ordering; document validation policy before enabling ingestion.
5. Keep user-submitted reports distinct from official data.
6. Minimize personal data. Do not expose user identity or a passenger's precise personal location in public APIs.
7. Add indexes for train_run/time lookup, station search, route ordering, and geospatial queries after workload review.
8. Define retention and deletion rules before storing any personal or location-linked data.

## Open design decisions
- Official railway identifiers and available data formats.
- Whether multiple operators/railways are in scope.
- Schedule versioning and effective-date rules.
- Location observation retention period.
- Confidence scoring and freshness thresholds.
- Exact role model for administrators and moderators.

No production migrations should be generated until these decisions are reviewed against real, permitted source data.
