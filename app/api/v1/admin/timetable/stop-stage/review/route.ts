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
    if (raw.length > 8_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_review_request" }, { status: 400 });
  }
  const input = body as { staging_id?: unknown; decision?: unknown; review_note?: unknown };
  if (
    !isUuid(input.staging_id) ||
    (input.decision !== "approved" && input.decision !== "rejected") ||
    (input.review_note !== undefined && input.review_note !== null &&
      (typeof input.review_note !== "string" || input.review_note.length > 1000))
  ) {
    return NextResponse.json({ error: "invalid_review_request" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("review_train_schedule_stop_staging", {
    p_actor_id: auth.access.userId,
    p_staging_id: input.staging_id,
    p_decision: input.decision,
    p_review_note: typeof input.review_note === "string" ? input.review_note.trim() : null,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "staging_record_not_found" }, { status: 404 });
    if (error.code === "23514") return NextResponse.json({ error: "already_reviewed" }, { status: 409 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_review_request" }, { status: 400 });
    return NextResponse.json({ error: "review_failed" }, { status: 503 });
  }

  return NextResponse.json({ reviewed: true, result: data });
}
