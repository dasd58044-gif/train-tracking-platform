import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function verifySignature(rawBody: string, timestampHeader: string | null, signatureHeader: string | null) {
  const secret = process.env.TRACKING_INGEST_SECRET;
  if (!secret || secret.length < 32 || !timestampHeader || !signatureHeader) return false;

  const timestamp = Number(timestampHeader);
  if (!Number.isInteger(timestamp) || Math.abs(Date.now() / 1000 - timestamp) > 120) return false;

  const expected = createHmac("sha256", secret).update(`${timestampHeader}.${rawBody}`).digest();
  const supplied = Buffer.from(signatureHeader, "hex");
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function finiteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export async function POST(request: NextRequest) {
  const secret = process.env.TRACKING_INGEST_SECRET;
  const admin = createSupabaseAdminClient();
  if (!secret || secret.length < 32 || !admin) {
    return NextResponse.json({ error: "ingestion_not_configured" }, { status: 503 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 8192) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });

  const rawBody = await request.text();
  if (rawBody.length > 8192) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });

  if (!verifySignature(
    rawBody,
    request.headers.get("x-railbondhu-timestamp"),
    request.headers.get("x-railbondhu-signature"),
  )) {
    return NextResponse.json({ error: "invalid_signature" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_tracking_payload" }, { status: 400 });
  }

  const payload = body as {
    tracking_source_id?: unknown;
    train_run_id?: unknown;
    external_event_id?: unknown;
    latitude?: unknown;
    longitude?: unknown;
    accuracy_m?: unknown;
    speed_kmh?: unknown;
    track_progress_km?: unknown;
    observed_at?: unknown;
    confidence?: unknown;
  };

  if (
    !isUuid(payload.tracking_source_id) ||
    !isUuid(payload.train_run_id) ||
    typeof payload.external_event_id !== "string" ||
    payload.external_event_id.trim().length < 1 ||
    payload.external_event_id.length > 200 ||
    !finiteNumber(payload.latitude) || payload.latitude < -90 || payload.latitude > 90 ||
    !finiteNumber(payload.longitude) || payload.longitude < -180 || payload.longitude > 180 ||
    !finiteNumber(payload.track_progress_km) || payload.track_progress_km < 0 ||
    (payload.accuracy_m !== undefined && payload.accuracy_m !== null &&
      (!finiteNumber(payload.accuracy_m) || payload.accuracy_m < 0)) ||
    (payload.speed_kmh !== undefined && payload.speed_kmh !== null &&
      (!finiteNumber(payload.speed_kmh) || payload.speed_kmh < 0 || payload.speed_kmh > 180)) ||
    (payload.confidence !== undefined && payload.confidence !== null &&
      (!finiteNumber(payload.confidence) || payload.confidence < 0 || payload.confidence > 1)) ||
    typeof payload.observed_at !== "string" ||
    !Number.isFinite(Date.parse(payload.observed_at))
  ) {
    return NextResponse.json({ error: "invalid_tracking_payload" }, { status: 400 });
  }

  const observedAt = new Date(payload.observed_at);
  if (observedAt.getTime() < Date.now() - 10 * 60 * 1000 ||
      observedAt.getTime() > Date.now() + 2 * 60 * 1000) {
    return NextResponse.json({ error: "observation_outside_live_window" }, { status: 400 });
  }

  const { data, error } = await admin.rpc("ingest_verified_train_position", {
    p_tracking_source_id: payload.tracking_source_id,
    p_train_run_id: payload.train_run_id,
    p_external_event_id: payload.external_event_id.trim(),
    p_latitude: payload.latitude,
    p_longitude: payload.longitude,
    p_accuracy_m: payload.accuracy_m ?? null,
    p_speed_kmh: payload.speed_kmh ?? null,
    p_track_progress_km: payload.track_progress_km,
    p_observed_at: observedAt.toISOString(),
    p_confidence: payload.confidence ?? null,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "source_or_run_not_authorized" }, { status: 403 });
    if (error.code === "23505") return NextResponse.json({ error: "duplicate_event" }, { status: 409 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_tracking_event" }, { status: 400 });
    return NextResponse.json({ error: "tracking_ingestion_failed" }, { status: 503 });
  }

  return NextResponse.json({ accepted: true, result: data }, { status: 202 });
}