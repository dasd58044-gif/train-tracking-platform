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
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body) || !isUuid((body as { schedule_id?: unknown }).schedule_id)) {
    return NextResponse.json({ error: "invalid_publish_request" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("publish_train_schedule_stop_drafts", {
    p_actor_id: auth.access.userId,
    p_train_schedule_id: (body as { schedule_id: string }).schedule_id,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "forbidden", message: "প্রকাশের জন্য Admin অনুমতি প্রয়োজন।" }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "schedule_not_found" }, { status: 404 });
    if (error.code === "23514") return NextResponse.json({ error: "schedule_validation_failed", message: "স্টপেজের শুরু/শেষ, ধারাবাহিকতা বা স্টেশন উৎস যাচাই হয়নি।" }, { status: 409 });
    return NextResponse.json({ error: "publish_failed" }, { status: 503 });
  }

  return NextResponse.json({ published: true, result: data });
}
