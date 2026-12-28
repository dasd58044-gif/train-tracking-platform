import "server-only";

import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

type ProviderEvent = {
  train_code: string;
  service_date: string;
  external_event_id: string;
  latitude: number;
  longitude: number;
  track_progress_km: number;
  observed_at: string;
  accuracy_m?: number | null;
  speed_kmh?: number | null;
  confidence?: number | null;
};

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function isNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isEvent(value: unknown): value is ProviderEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const event = value as Record<string, unknown>;
  return typeof event.train_code === "string" &&
    /^[A-Za-z0-9_-]{1,24}$/.test(event.train_code) &&
    typeof event.service_date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(event.service_date) &&
    typeof event.external_event_id === "string" &&
    event.external_event_id.trim().length > 0 &&
    event.external_event_id.length <= 200 &&
    isNumber(event.latitude) && event.latitude >= -90 && event.latitude <= 90 &&
    isNumber(event.longitude) && event.longitude >= -180 && event.longitude <= 180 &&
    isNumber(event.track_progress_km) && event.track_progress_km >= 0 &&
    typeof event.observed_at === "string" && Number.isFinite(Date.parse(event.observed_at)) &&
    (event.accuracy_m == null || (isNumber(event.accuracy_m) && event.accuracy_m >= 0)) &&
    (event.speed_kmh == null || (isNumber(event.speed_kmh) && event.speed_kmh >= 0 && event.speed_kmh <= 180)) &&
    (event.confidence == null || (isNumber(event.confidence) && event.confidence >= 0 && event.confidence <= 1));
}

function providerUrl() {
  const raw = process.env.RAILWAY_PROVIDER_API_URL;
  const allowedHosts = (process.env.RAILWAY_PROVIDER_ALLOWED_HOSTS ?? "")
    .split(",").map((host) => host.trim().toLowerCase()).filter(Boolean);
  if (!raw || allowedHosts.length === 0) return null;

  try {
    const url = new URL(raw);
    if (
      url.protocol !== "https:" ||
      url.username || url.password || url.hash ||
      !allowedHosts.includes(url.hostname.toLowerCase()) ||
      url.hostname === "localhost" ||
      url.hostname.endsWith(".local") ||
      /^\d{1,3}(\.\d{1,3}){3}$/.test(url.hostname)
    ) return null;
    return url;
  } catch {
    return null;
  }
}

async function syncProvider(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization") ?? "";
  if (!cronSecret || cronSecret.length < 32 || !safeEqual(authorization, `Bearer ${cronSecret}`)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const url = providerUrl();
  const apiKey = process.env.RAILWAY_PROVIDER_API_KEY;
  const sourceId = process.env.RAILWAY_TRACKING_SOURCE_ID;
  const admin = createSupabaseAdminClient();

  if (!url || !apiKey || !sourceId || !isUuid(sourceId) || !admin) {
    return NextResponse.json({ error: "provider_not_configured" }, { status: 503 });
  }

  const headerName = process.env.RAILWAY_PROVIDER_AUTH_HEADER ?? "Authorization";
  const authScheme = process.env.RAILWAY_PROVIDER_AUTH_SCHEME ?? "Bearer";
  if (!/^[A-Za-z0-9-]{1,64}$/.test(headerName) || /^(host|content-length|cookie|origin)$/i.test(headerName)) {
    return NextResponse.json({ error: "invalid_provider_auth_configuration" }, { status: 503 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        [headerName]: authScheme ? `${authScheme} ${apiKey}` : apiKey,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return NextResponse.json({ error: "provider_unreachable" }, { status: 502 });
  }

  if (!upstream.ok) {
    return NextResponse.json({ error: "provider_request_failed", provider_status: upstream.status }, { status: 502 });
  }

  const contentType = upstream.headers.get("content-type") ?? "";
  const contentLength = Number(upstream.headers.get("content-length") ?? 0);
  if (!contentType.toLowerCase().includes("application/json") || contentLength > 1_000_000) {
    return NextResponse.json({ error: "invalid_provider_response" }, { status: 502 });
  }

  const raw = await upstream.text();
  if (raw.length > 1_000_000) return NextResponse.json({ error: "provider_response_too_large" }, { status: 502 });

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_provider_json" }, { status: 502 });
  }

  const events = parsed && typeof parsed === "object" && !Array.isArray(parsed)
    ? (parsed as { events?: unknown }).events
    : null;
  if (!Array.isArray(events) || events.length > 100 || !events.every(isEvent)) {
    return NextResponse.json({ error: "provider_schema_mismatch" }, { status: 502 });
  }

  let accepted = 0;
  let skipped = 0;
  for (const event of events) {
    const observedAt = new Date(event.observed_at);
    if (observedAt.getTime() < Date.now() - 10 * 60_000 || observedAt.getTime() > Date.now() + 2 * 60_000) {
      skipped += 1;
      continue;
    }

    const { data: train } = await admin
      .from("trains")
      .select("id")
      .eq("train_code", event.train_code)
      .eq("is_published", true)
      .maybeSingle();
    if (!train) {
      skipped += 1;
      continue;
    }

    const { data: run } = await admin
      .from("train_runs")
      .select("id,train_schedule_id,run_status,train_schedules!inner(is_published,schedule_versions!inner(status))")
      .eq("train_id", train.id)
      .eq("service_date", event.service_date)
      .eq("is_published", true)
      .maybeSingle();

    if (!run || !run.train_schedule_id || !["scheduled", "boarding", "running", "delayed"].includes(run.run_status)) {
      skipped += 1;
      continue;
    }

    const { data, error } = await admin.rpc("ingest_verified_train_position", {
      p_tracking_source_id: sourceId,
      p_train_run_id: run.id,
      p_external_event_id: event.external_event_id,
      p_latitude: event.latitude,
      p_longitude: event.longitude,
      p_accuracy_m: event.accuracy_m ?? null,
      p_speed_kmh: event.speed_kmh ?? null,
      p_track_progress_km: event.track_progress_km,
      p_observed_at: observedAt.toISOString(),
      p_confidence: event.confidence ?? null,
    });

    if (error || !data) {
      skipped += 1;
    } else {
      accepted += 1;
    }
  }

  return NextResponse.json({ success: true, received: events.length, accepted, skipped, synced_at: new Date().toISOString() });
}

export async function GET(request: NextRequest) {
  return syncProvider(request);
}

export async function POST(request: NextRequest) {
  return syncProvider(request);
}
