# API Contract — Draft v1

Base path: `/api/v1`

This document defines the first read-only public API shape. It is a contract draft; endpoints must not return fabricated railway data.

## Conventions
- JSON responses use UTF-8.
- Timestamps use ISO 8601 with timezone.
- IDs are stable opaque identifiers.
- List endpoints support `page` and `per_page`; enforce a server-side maximum page size.
- Return consistent validation and not-found errors.
- Public endpoints must be rate-limited.
- Do not expose internal source credentials or passenger identity/location.

## Train discovery
### GET /trains
Optional query parameters: `q`, `railway_id`, `page`, `per_page`.

Returns a paginated list of train services. Search must not imply that a train is currently operating.

### GET /trains/{train}
Returns stable train-service details and references to its routes/schedules.

## Stations
### GET /stations
Optional query parameters: `q`, `page`, `per_page`.

### GET /stations/{station}
Returns verified station details. Coordinates may be omitted when not verified.

## Route search
### GET /routes/search
Required query parameters: `origin_station_id`, `destination_station_id`; optional `travel_date`.

Returns matching route/schedule options only when verified schedule data exists. Do not infer availability or ticket inventory.

## Live tracking
### GET /live/trains
Optional query parameters: `train_run_id`, `updated_since`, `page`, `per_page`.

### GET /live/trains/{trainRun}
Returns the latest selected position for a dated train run, if one is available.

Suggested position fields:
- `latitude`, `longitude`
- `observed_at`
- `received_at`
- `source_type` and public-safe `source_label`
- `confidence`
- `freshness`: `fresh`, `aging`, `stale`, or `unavailable`
- `is_official`

If there is no trustworthy observation, return an explicit unavailable state; never synthesize coordinates.

## Error shape
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request could not be validated.",
    "details": {}
  }
}
```

## Future protected areas
Administrative endpoints, observation ingestion, report moderation, and account endpoints require authentication, authorization, validation, abuse controls, and audit logging. They are intentionally not specified as public write APIs yet.
