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
  if (!admin) {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
  }

  const { data: existing, error: lookupError } = await admin
    .from("user_roles")
    .select("id")
    .eq("user_id", payload.user_id)
    .eq("role", payload.role)
    .is("revoked_at", null)
    .maybeSingle();

  if (lookupError) return NextResponse.json({ error: "database_error" }, { status: 503 });
  if (existing) return NextResponse.json({ error: "role_already_assigned" }, { status: 409 });

  const { data: assignment, error: insertError } = await admin
    .from("user_roles")
    .insert({
      user_id: payload.user_id,
      role: payload.role,
      granted_by: auth.access.userId,
      reason,
    })
    .select("id,user_id,role,granted_by,created_at")
    .single();

  if (insertError || !assignment) {
    return NextResponse.json({ error: "role_assignment_failed" }, { status: 503 });
  }

  const { error: auditError } = await admin.from("admin_audit_logs").insert({
    actor_id: auth.access.userId,
    action: "role.grant",
    target_table: "user_roles",
    target_id: assignment.id,
    metadata: { target_user_id: payload.user_id, role: payload.role, reason },
  });

  if (auditError) {
    // Fail closed: remove the assignment if its audit record cannot be persisted.
    await admin.from("user_roles").delete().eq("id", assignment.id);
    return NextResponse.json({ error: "audit_write_failed" }, { status: 503 });
  }

  return NextResponse.json({ role: assignment }, { status: 201 });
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

  const { data: assignment, error: lookupError } = await admin
    .from("user_roles")
    .select("id,user_id,role")
    .eq("id", roleId)
    .is("revoked_at", null)
    .maybeSingle();

  if (lookupError) return NextResponse.json({ error: "database_error" }, { status: 503 });
  if (!assignment) return NextResponse.json({ error: "role_not_found" }, { status: 404 });
  if (assignment.user_id === auth.access.userId) {
    return NextResponse.json({ error: "self_revocation_not_allowed" }, { status: 400 });
  }

  if (assignment.role === "super_admin") {
    const { count, error: countError } = await admin
      .from("user_roles")
      .select("id", { count: "exact", head: true })
      .eq("role", "super_admin")
      .is("revoked_at", null);
    if (countError) return NextResponse.json({ error: "database_error" }, { status: 503 });
    if ((count ?? 0) <= 1) {
      return NextResponse.json({ error: "last_super_admin_protected" }, { status: 409 });
    }
  }

  const { error: revokeError } = await admin
    .from("user_roles")
    .update({ revoked_at: new Date().toISOString(), revoked_by: auth.access.userId })
    .eq("id", roleId)
    .is("revoked_at", null);

  if (revokeError) return NextResponse.json({ error: "role_revocation_failed" }, { status: 503 });

  const { error: auditError } = await admin.from("admin_audit_logs").insert({
    actor_id: auth.access.userId,
    action: "role.revoke",
    target_table: "user_roles",
    target_id: roleId,
    metadata: { target_user_id: assignment.user_id, role: assignment.role },
  });

  if (auditError) {
    // Do not silently hide an unaudited privileged change.
    return NextResponse.json({ error: "audit_write_failed_manual_review_required" }, { status: 503 });
  }

  return NextResponse.json({ revoked: true });
}