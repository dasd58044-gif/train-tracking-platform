import { NextResponse, type NextRequest } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { isRole } from "@/lib/auth/permissions";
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
  const auth = await requirePermission("roles:manage");
  if (!auth.ok) return auth.response;

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "service_unavailable", message: "Server-side Supabase secret key is not configured." },
      { status: 503 },
    );
  }

  const { data, error } = await admin
    .from("user_roles")
    .select("id,user_id,role,granted_by,created_at,revoked_at,revoked_by,reason")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: "database_error" }, { status: 503 });
  }

  return NextResponse.json({ roles: data ?? [] });
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  const auth = await requirePermission("roles:manage");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = body as { user_id?: unknown; role?: unknown; reason?: unknown };
  if (!isUuid(payload.user_id) || typeof payload.role !== "string" || !isRole(payload.role)) {
    return NextResponse.json({ error: "invalid_role_assignment" }, { status: 400 });
  }
  if (payload.user_id === auth.access.userId) {
    return NextResponse.json({ error: "self_assignment_not_allowed" }, { status: 400 });
  }

  const reason = typeof payload.reason === "string" ? payload.reason.trim().slice(0, 500) : null;
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  // The database function independently verifies super_admin and writes the audit row
  // in the same transaction as the role assignment.
  const { data: roleId, error } = await admin.rpc("admin_grant_role", {
    p_actor_id: auth.access.userId,
    p_user_id: payload.user_id,
    p_role: payload.role,
    p_reason: reason,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "role_already_assigned" }, { status: 409 });
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: "invalid_role_assignment" }, { status: 400 });
    }
    return NextResponse.json({ error: "role_assignment_failed" }, { status: 503 });
  }

  return NextResponse.json({ role_assignment_id: roleId }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  const auth = await requirePermission("roles:manage");
  if (!auth.ok) return auth.response;

  const roleId = new URL(request.url).searchParams.get("id");
  if (!isUuid(roleId)) {
    return NextResponse.json({ error: "invalid_role_id" }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  // Revocation and audit logging are atomic; the database also prevents removing
  // the final active super administrator, including concurrent requests.
  const { data, error } = await admin.rpc("admin_revoke_role", {
    p_actor_id: auth.access.userId,
    p_role_id: roleId,
  });

  if (error) {
    if (error.code === "P0002") return NextResponse.json({ error: "role_not_found" }, { status: 404 });
    if (error.code === "23514") return NextResponse.json({ error: "last_super_admin_protected" }, { status: 409 });
    if (error.code === "42501") return NextResponse.json({ error: "forbidden" }, { status: 403 });
    if (error.code === "22023") return NextResponse.json({ error: "invalid_role_id" }, { status: 400 });
    return NextResponse.json({ error: "role_revocation_failed" }, { status: 503 });
  }

  return NextResponse.json({ revoked: data === true });
}