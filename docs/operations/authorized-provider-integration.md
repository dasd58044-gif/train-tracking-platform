# Authorized railway provider integration

## Why this adapter exists

The application can connect to an authorized railway provider without exposing its API credential to the browser. The provider URL, API key and authorization settings are read only by a Node.js route handler from server-side Vercel Environment Variables.

The public Bangladesh Railway TTMS material describes the service and its SMS output, but it is not a current third-party API specification or an access grant. Do not point this integration at private TTMS endpoints, reverse-engineer undocumented services, or use an unofficial booking endpoint as a substitute for written permission.

## Vercel Environment Variables

Set these in Project Settings → Environment Variables. Add them to Preview and Production only when their corresponding credentials and source permissions are valid.

- `RAILWAY_PROVIDER_API_URL`: exact HTTPS positions endpoint.
- `RAILWAY_PROVIDER_API_KEY`: provider-issued credential.
- `RAILWAY_PROVIDER_AUTH_HEADER`: optional header name; defaults to `Authorization`.
- `RAILWAY_PROVIDER_AUTH_SCHEME`: optional scheme; defaults to `Bearer`. Set blank only if the provider requires a raw key.
- `RAILWAY_PROVIDER_ALLOWED_HOSTS`: comma-separated exact hostnames allowed for outbound requests. Redirects are rejected.
- `RAILWAY_TRACKING_SOURCE_ID`: UUID of the authorized, active tracking_sources row created after permission is recorded.
- `CRON_SECRET`: separate random secret (at least 32 characters) used to protect the sync route.
- `SUPABASE_SECRET_KEY`: server-only Supabase secret key; never prefix with `NEXT_PUBLIC_`.

Never commit actual values or send them through a public issue, chat, screenshot or client-side variable.

## Provider response contract

The first adapter expects JSON in this normalized shape. A provider-specific mapper must be implemented from the provider's approved API specification if the actual payload differs.

```json
{
  "events": [
    {
      "train_code": "705",
      "service_date": "2026-12-29",
      "external_event_id": "provider-unique-event-id",
      "latitude": 25.0,
      "longitude": 89.0,
      "track_progress_km": 120.5,
      "observed_at": "2026-12-29T08:30:00Z",
      "accuracy_m": 25,
      "speed_kmh": 62,
      "confidence": 0.98
    }
  ]
}
```

- `train_code` must match a published train service.
- `service_date` must match a published train run.
- `track_progress_km` must be provider-supplied/map-matched chainage for the correct directional route. Do not derive it from straight-line GPS distance.
- Each event must be fresh (maximum 10 minutes old) and not materially future-dated.
- Events for unknown or unpublished trains/runs are skipped.
- The database independently checks that the tracking source is authorized, active and tied to an official/authorized-partner data source.
- The database rejects duplicate events and only advances a position with a newer observation.

## Triggering synchronization

Call `GET /api/v1/internal/provider/sync` or `POST /api/v1/internal/provider/sync` from a trusted scheduler with:

```
Authorization: Bearer <CRON_SECRET>
```

The route fetches at most 1 MB from the allowlisted HTTPS host, rejects redirects, applies an 8-second timeout, accepts at most 100 events per request, and returns aggregate accepted/skipped counts. It never returns the provider credential.

Configure a scheduler at the interval permitted by the hosting plan and provider contract. A one-minute polling interval must not be assumed; honour the provider's rate limits and the railway's agreement. If the provider supports signed push webhooks, prefer the existing signed ingestion endpoint instead.

## Current activation state

The route is code-complete as a normalized adapter, but it remains inactive until a real authorized provider endpoint, schema mapping, source permission record, train timetable/run data and server environment variables are supplied. A provider API key alone is not enough to establish authorization or interpret undocumented fields.
