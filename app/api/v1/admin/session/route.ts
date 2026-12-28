import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await requirePermission("dashboard:read");
  if (!result.ok) return result.response;

  return NextResponse.json({
    user: { id: result.access.userId, email: result.access.email },
    roles: result.access.roles,
    permissions: result.access.permissions,
  });
}