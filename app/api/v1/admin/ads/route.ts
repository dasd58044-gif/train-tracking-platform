import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const PLACEMENTS = [
  "home_below_routes",
  "train_results_bottom",
  "station_details_bottom",
  "tracking_below_map",
] as const;

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

function isUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function secureHttpsUrl(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.hash;
  } catch {
    return false;
  }
}

function validatePayload(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const placementKey = body.placement_key;
  const label = typeof body.label === "string" ? body.label.trim() : "";
  const image = body.custom_image_url;
  const target = body.custom_target_url;
  const alt = typeof body.custom_alt_text === "string" ? body.custom_alt_text.trim() : "";
  const title = typeof body.custom_title === "string" ? body.custom_title.trim().slice(0, 100) : null;
  const description = typeof body.custom_description === "string" ? body.custom_description.trim().slice(0, 240) : null;
  const startsAt = body.starts_at === "" || body.starts_at == null ? null : body.starts_at;
  const endsAt = body.ends_at === "" || body.ends_at == null ? null : body.ends_at;

  if (
    typeof placementKey !== "string" ||
    !(PLACEMENTS as readonly string[]).includes(placementKey) ||
    label.length < 2 || label.length > 80 ||
    !secureHttpsUrl(image) || !secureHttpsUrl(target) ||
    !alt || alt.length > 180 ||
    (startsAt !== null && (typeof startsAt !== "string" || !Number.isFinite(Date.parse(startsAt)))) ||
    (endsAt !== null && (typeof endsAt !== "string" || !Number.isFinite(Date.parse(endsAt)))) ||
    (startsAt !== null && endsAt !== null && Date.parse(endsAt as string) <= Date.parse(startsAt as string))
  ) return null;

  return {
    placement_key: placementKey,
    provider: "custom" as const,
    label,
    is_enabled: body.is_enabled === true,
    custom_title: title,
    custom_description: description,
    custom_image_url: image,
    custom_target_url: target,
    custom_alt_text: alt,
    starts_at: startsAt,
    ends_at: endsAt,
  };
}

export async function GET() {
  const auth = await requirePermission("ads:manage");
  if (!auth.ok) return auth.response;
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin
    .from("ad_placements")
    .select("*")
    .order("placement_key", { ascending: true });

  if (error) return NextResponse.json({ error: "ads_load_failed" }, { status: 503 });
  return NextResponse.json({ placements: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("ads:manage");
  if (!auth.ok) return auth.response;

  const raw = await request.text();
  if (raw.length > 16_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  const payload = validatePayload(body);
  if (!payload) return NextResponse.json({ error: "invalid_ad_configuration" }, { status: 400 });

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
  const { data, error } = await admin
    .from("ad_placements")
    .insert({ ...payload, created_by: auth.access.userId, updated_by: auth.access.userId })
    .select("id,placement_key,label,is_enabled")
    .single();

  if (error) return NextResponse.json({ error: "ad_save_failed", detail: error.code === "23505" ? "placement_already_configured" : undefined }, { status: error.code === "23505" ? 409 : 503 });
  return NextResponse.json({ placement: data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("ads:manage");
  if (!auth.ok) return auth.response;

  const raw = await request.text();
  if (raw.length > 16_000) return NextResponse.json({ error: "payload_too_large" }, { status: 413 });
  let body: unknown;
  try { body = JSON.parse(raw); } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || !isUuid((body as Record<string, unknown>).id)) {
    return NextResponse.json({ error: "invalid_ad_id" }, { status: 400 });
  }
  const id = (body as Record<string, unknown>).id as string;
  const payload = validatePayload(body);
  if (!payload) return NextResponse.json({ error: "invalid_ad_configuration" }, { status: 400 });

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
  const { data, error } = await admin
    .from("ad_placements")
    .update({ ...payload, updated_by: auth.access.userId, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id,placement_key,label,is_enabled")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "ad_update_failed" }, { status: 503 });
  if (!data) return NextResponse.json({ error: "ad_not_found" }, { status: 404 });
  return NextResponse.json({ placement: data });
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  const auth = await requirePermission("ads:manage");
  if (!auth.ok) return auth.response;

  const id = new URL(request.url).searchParams.get("id");
  if (!isUuid(id)) return NextResponse.json({ error: "invalid_ad_id" }, { status: 400 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin
    .from("ad_placements")
    .update({ is_enabled: false, updated_by: auth.access.userId, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: "ad_disable_failed" }, { status: 503 });
  if (!data) return NextResponse.json({ error: "ad_not_found" }, { status: 404 });
  return NextResponse.json({ disabled: true });
}
