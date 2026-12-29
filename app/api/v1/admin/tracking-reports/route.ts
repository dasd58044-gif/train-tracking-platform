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

export async function GET() {
  const auth = await requirePermission("tracking:verify");
  if (!auth.ok) return auth.response;
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin
    .from("passenger_train_reports")
    .select("id,service_date,report_type,reported_at,route_match_status,status,created_at,trains!inner(train_code,name_bn,name_en),stations!inner(station_code,name_bn,name_en)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(200);

  if (error) return NextResponse.json({ error: "report_queue_unavailable" }, { status: 503 });
  return NextResponse.json({ reports: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("tracking:verify");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_review" }, { status: 400 });
  }
  const payload = body as { report_id?: unknown; status?: unknown; note?: unknown };
  if (!isUuid(payload.report_id) || !["verified", "rejected"].includes(String(payload.status))) {
    return NextResponse.json({ error: "invalid_review" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("review_passenger_train_report", {
    p_actor_id: auth.access.userId,
    p_report_id: payload.report_id,
    p_status: payload.status,
    p_review_note: typeof payload.note === "string" ? payload.note.slice(0, 500) : null,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "report_not_pending" }, { status: 404 });
    if (error.code === "23514") return NextResponse.json({ error: "verified_schedule_stop_required", message: "যাচাইকৃত স্টপেজ ডেটা ছাড়া রিপোর্টটি Live হিসেবে অনুমোদন করা যাবে না।" }, { status: 409 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_review" }, { status: 400 });
    return NextResponse.json({ error: "report_review_failed" }, { status: 503 });
  }

  return NextResponse.json({ reviewed: data === true, status: payload.status });
}
