import { createHmac } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabasePublicServerClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

// Community reporting stays disabled until the operator has completed privacy,
// retention, moderation and legal review and explicitly enables it.
const communityReportsEnabled = process.env.COMMUNITY_REPORTS_ENABLED === "true";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

function bangladeshDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function reporterHash(request: NextRequest) {
  const secret = process.env.SUPABASE_SECRET_KEY;
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || request.headers.get("x-real-ip")?.trim();
  if (!secret || !ip) return null;
  const userAgent = (request.headers.get("user-agent") ?? "unknown").slice(0, 256);
  return createHmac("sha256", secret).update(`${ip}| ${userAgent}`).digest("hex");
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export async function GET(request: NextRequest) {
  if (!communityReportsEnabled) {
    return NextResponse.json({ reports: [], dataStatus: "disabled", message: "কমিউনিটি রিপোর্ট ফিচার বর্তমানে চালু নেই।" });
  }
  const trainCode = new URL(request.url).searchParams.get("trainCode")?.trim().slice(0, 20);
  if (!trainCode) return NextResponse.json({ error: "train_code_required" }, { status: 400 });
  const supabase = createSupabasePublicServerClient();
  if (!supabase) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await supabase
    .from("public_train_report_consensus")
    .select("train_code,train_name_bn,train_name_en,service_date,station_id,station_code,station_name_bn,station_name_en,report_type,distinct_report_tokens,last_reported_at,last_received_at")
    .eq("train_code", trainCode.toUpperCase())
    .eq("service_date", bangladeshDate())
    .order("last_received_at", { ascending: false })
    .limit(20);

  if (error) return NextResponse.json({ error: "report_consensus_unavailable" }, { status: 503 });
  return NextResponse.json({ reports: data ?? [], dataStatus: data?.length ? "community_confirmed" : "no_confirmed_reports" });
}

export async function POST(request: NextRequest) {
  if (!communityReportsEnabled) {
    return NextResponse.json({ error: "community_reporting_disabled" }, { status: 503 });
  }
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2048) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });

  let body: unknown;
  try {
    const rawBody = await request.text();
    if (rawBody.length > 2048) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid_report" }, { status: 400 });
  }

  const payload = body as { train_code?: unknown; station_id?: unknown; report_type?: unknown; confirmed_observation?: unknown };
  if (
    typeof payload.train_code !== "string" ||
    !/^[0-9A-Za-z-]{1,20}$/.test(payload.train_code.trim()) ||
    !isUuid(payload.station_id) ||
    !["at_station", "departed", "approaching"].includes(String(payload.report_type)) ||
    payload.confirmed_observation !== true
  ) {
    return NextResponse.json({ error: "invalid_report", message: "ট্রেন, স্টেশন ও রিপোর্টের তথ্য যাচাই করুন।" }, { status: 400 });
  }

  const hash = reporterHash(request);
  if (!hash) {
    return NextResponse.json({ error: "reporting_unavailable", message: "নিরাপদ রিপোর্টিং কনফিগার করা নেই।" }, { status: 503 });
  }
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin.rpc("submit_passenger_train_report", {
    p_train_code: payload.train_code.trim(),
    p_station_id: payload.station_id,
    p_report_type: payload.report_type,
    p_service_date: bangladeshDate(),
    p_reporter_hash: hash,
  });

  if (error) {
    if (error.code === "P0002") return NextResponse.json({ error: "train_or_station_not_found" }, { status: 404 });
    if (error.code === "P0001") return NextResponse.json({ error: "report_rate_limited", message: "এক ঘণ্টায় সর্বোচ্চ ৫টি রিপোর্ট দেওয়া যাবে।" }, { status: 429 });
    if (error.code === "23505") return NextResponse.json({ error: "duplicate_recent_report", message: "এই ট্রেন ও স্টেশনের জন্য আপনার সাম্প্রতিক রিপোর্ট আছে।" }, { status: 409 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_report" }, { status: 400 });
    return NextResponse.json({ error: "report_submission_failed" }, { status: 503 });
  }

  const result = Array.isArray(data) ? data[0] : data;
  return NextResponse.json({
    accepted: true,
    report: result,
    message: result?.quorum_reached
      ? "রিপোর্টটি গ্রহণ করা হয়েছে। প্রকাশের আগে দায়িত্বপ্রাপ্ত পর্যালোচকের যাচাই প্রয়োজন।"
      : result?.route_verified
        ? "রিপোর্টটি গ্রহণ করা হয়েছে। এটি এখনো প্রকাশিত বা যাচাইকৃত নয়।"
        : "রিপোর্ট গ্রহণ করা হয়েছে, তবে এই ট্রেনের যাচাইকৃত স্টপেজ তালিকা না থাকায় এখনো লাইভ হিসেবে প্রকাশ করা যাবে না।",
  }, { status: 202 });
}
