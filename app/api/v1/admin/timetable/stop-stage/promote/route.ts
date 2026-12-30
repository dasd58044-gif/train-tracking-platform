import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("timetable:publish");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body) ||
      !isUuid((body as { staging_id?: unknown }).staging_id)) {
    return NextResponse.json({ error: "invalid_promotion_request" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("promote_train_schedule_stop_staging", {
    p_actor_id: auth.access.userId,
    p_staging_id: (body as { staging_id: string }).staging_id,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "schedule_station_or_train_not_found" }, { status: 404 });
    if (error.code === "23514") return NextResponse.json({ error: "staging_or_schedule_not_ready", message: "Staging must be approved and its exact timetable version must be published and current." }, { status: 409 });
    if (error.code === "23505") return NextResponse.json({ error: "published_data_conflict", message: "Existing published station or stop data conflicts. No partial changes were kept." }, { status: 409 });
    return NextResponse.json({ error: "promotion_failed", message: "Promotion failed atomically; no partial rows were kept." }, { status: 503 });
  }

  return NextResponse.json({ promoted: true, result: data }, { status: 200 });
}
