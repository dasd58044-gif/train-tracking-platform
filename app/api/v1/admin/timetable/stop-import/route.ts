import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("timetable:write");
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 1_500_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "invalid_import_payload" }, { status: 400 });
  }
  const body = payload as { source_key?: unknown; source_reference?: unknown; rows?: unknown };
  if (
    typeof body.source_key !== "string" ||
    !["br_wtt54_east", "br_wtt54_west"].includes(body.source_key) ||
    typeof body.source_reference !== "string" ||
    body.source_reference.trim().length < 5 ||
    body.source_reference.length > 500 ||
    !Array.isArray(body.rows) ||
    body.rows.length < 2 ||
    body.rows.length > 2000
  ) {
    return NextResponse.json({ error: "invalid_import_payload" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("import_train_schedule_stop_drafts", {
    p_actor_id: auth.access.userId,
    p_source_key: body.source_key,
    p_source_reference: body.source_reference.trim(),
    p_rows: body.rows,
  });

  if (error) {
    if (error.code === "42501") return NextResponse.json({ error: "source_or_permission_denied", message: "শুধু অনুমোদিত সরকারি উৎস ও Timetable Editor ব্যবহার করতে পারবেন।" }, { status: 403 });
    if (error.code === "P0002") return NextResponse.json({ error: "train_or_station_not_found", message: "কোনো ট্রেনের প্রকাশিত সময়সূচি বা স্টেশন পাওয়া যায়নি। স্টেশন কোড ও ট্রেন নম্বর পরীক্ষা করুন।" }, { status: 404 });
    if (error.code === "23505") return NextResponse.json({ error: "published_conflict", message: "এই স্টপেজের প্রকাশিত ডেটার সঙ্গে সংঘর্ষ হয়েছে। বিদ্যমান প্রকাশিত তথ্য পরিবর্তন করা হয়নি।" }, { status: 409 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_stop_row", message: "CSV-এর কোনো সারিতে ভুল সময়, স্টেশন কোড বা স্টপেজ নম্বর রয়েছে।" }, { status: 400 });
    return NextResponse.json({ error: "timetable_import_failed", message: "ডেটা ইমপোর্ট সম্পন্ন হয়নি। কোনো আংশিক পরিবর্তন রাখা হয়নি।" }, { status: 503 });
  }

  return NextResponse.json({ imported: true, result: data }, { status: 201 });
}
