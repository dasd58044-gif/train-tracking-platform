import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { validateStagedStopRows } from "@/lib/timetable/staging-validation";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

export async function GET() {
  const auth = await requirePermission("timetable:write");
  if (!auth.ok) return auth.response;
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const [versionsResult, stagesResult] = await Promise.all([
    admin.from("schedule_versions")
      .select("id,version_code,scope_key,effective_from,effective_to,status,is_current,data_sources!inner(source_key,source_name)")
      .eq("status", "draft")
      .order("effective_from", { ascending: false })
      .limit(50),
    admin.from("timetable_stop_import_staging")
      .select("id,schedule_version_id,source_id,source_reference,row_count,rows,status,created_at,reviewed_at,review_note,schedule_versions!inner(version_code,status,is_current,effective_from,effective_to),data_sources!inner(source_key,source_name)")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  if (versionsResult.error || stagesResult.error) {
    return NextResponse.json({ error: "staging_records_unavailable" }, { status: 503 });
  }

  return NextResponse.json({
    draft_versions: versionsResult.data ?? [],
    staging_records: stagesResult.data ?? [],
    public_visibility: false,
  });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  const auth = await requirePermission("timetable:write");
  if (!auth.ok) return auth.response;

  let payload: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 1_500_000) {
      return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    }
    payload = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json({ error: "invalid_staging_payload" }, { status: 400 });
  }

  const body = payload as {
    schedule_version_code?: unknown;
    source_key?: unknown;
    source_reference?: unknown;
    rows?: unknown;
  };

  if (
    typeof body.schedule_version_code !== "string" ||
    body.schedule_version_code.trim().length < 3 ||
    body.schedule_version_code.length > 100 ||
    typeof body.source_key !== "string" ||
    !["br_wtt54_east", "br_wtt54_west"].includes(body.source_key) ||
    typeof body.source_reference !== "string" ||
    body.source_reference.trim().length < 5 ||
    body.source_reference.length > 500 ||
    !Array.isArray(body.rows) ||
    body.rows.length < 2 ||
    body.rows.length > 2000
  ) {
    return NextResponse.json({ error: "invalid_staging_payload" }, { status: 400 });
  }

  const rowValidationError = validateStagedStopRows(body.rows);
  if (rowValidationError) {
    return NextResponse.json({ error: rowValidationError }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
  }

  const { data, error } = await admin.rpc("stage_train_schedule_stop_rows", {
    p_actor_id: auth.access.userId,
    p_schedule_version_code: body.schedule_version_code.trim(),
    p_source_key: body.source_key,
    p_source_reference: body.source_reference.trim(),
    p_rows: body.rows,
  });

  if (error) {
    if (error.code === "42501") {
      return NextResponse.json(
        { error: "source_or_permission_denied", message: "শুধু অনুমোদিত সরকারি উৎস ও Timetable Editor ব্যবহার করতে পারবেন।" },
        { status: 403 },
      );
    }
    if (error.code === "P0002") {
      return NextResponse.json(
        { error: "schedule_or_train_not_found", message: "নির্বাচিত Draft timetable version বা তার কোনো train পাওয়া যায়নি।" },
        { status: 404 },
      );
    }
    if (error.code === "22023") {
      return NextResponse.json(
        { error: "invalid_stop_rows", message: "CSV-এর stop sequence, station code, সময় বা row grouping যাচাই করুন।" },
        { status: 400 },
      );
    }
    if (error.code === "23514") {
      return NextResponse.json(
        { error: "staging_validation_failed", message: "শুধু Draft version-এর stop data staging করা যাবে।" },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: "staging_failed", message: "Staging সম্পন্ন হয়নি; কোনো public timetable data পরিবর্তন করা হয়নি।" },
      { status: 503 },
    );
  }

  return NextResponse.json({ staged: true, result: data }, { status: 201 });
}
