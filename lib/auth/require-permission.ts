import "server-only";

import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  permissionsForRoles,
  type Permission,
  isRole,
  type Role,
} from "@/lib/auth/permissions";

export type AdminAccess = {
  userId: string;
  email: string | null;
  roles: Role[];
  permissions: Permission[];
};

export type PermissionResult =
  | { ok: true; access: AdminAccess }
  | { ok: false; response: NextResponse };

export async function requirePermission(
  permission: Permission,
): Promise<PermissionResult> {
  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "service_unavailable", message: "Authentication is not configured." },
        { status: 503 },
      ),
    };
  }

  // getUser() verifies the user with Supabase Auth; do not trust cookie contents alone.
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "unauthorized", message: "Sign-in is required." },
        { status: 401 },
      ),
    };
  }

  // RLS allows a signed-in user to read only their own role assignments.
  const { data: roleRows, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .is("revoked_at", null);

  if (roleError || !roleRows) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "authorization_unavailable", message: "Could not verify access permissions." },
        { status: 503 },
      ),
    };
  }

  const roles = roleRows.map((row) => row.role).filter(isRole);
  const permissions = permissionsForRoles(roles);

  if (!permissions.includes(permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "forbidden", message: "You do not have permission to perform this action." },
        { status: 403 },
      ),
    };
  }

  return {
    ok: true,
    access: {
      userId: user.id,
      email: user.email ?? null,
      roles,
      permissions,
    },
  };
}

export async function getCurrentAdminAccess(): Promise<
  | { authenticated: false }
  | { authenticated: true; access: AdminAccess }
> {
  const result = await requirePermission("dashboard:read");
  if (result.ok) return { authenticated: true, access: result.access };
  if (result.response.status === 401) return { authenticated: false };

  // A signed-in passenger without an admin role is authenticated but not an admin.
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { authenticated: false };
    return {
      authenticated: true,
      access: { userId: user.id, email: user.email ?? null, roles: [], permissions: [] },
    };
  } catch {
    return { authenticated: false };
  }
}