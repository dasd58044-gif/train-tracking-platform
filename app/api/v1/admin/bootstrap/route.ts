import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return Boolean(origin && origin === new URL(request.url).origin);
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "invalid_origin" }, { status: 403 });
  }

  const expectedEmail = process.env.INITIAL_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!expectedEmail) {
    return NextResponse.json(
      { error: "bootstrap_not_configured", message: "Initial administrator allowlist is not configured." },
      { status: 503 },
    );
  }

  let supabase;
  try {
    supabase = await createSupabaseServerClient();
  } catch {
    return NextResponse.json({ error: "auth_unavailable" }, { status: 503 });
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user?.id || !user.email || !user.email_confirmed_at) {
    return NextResponse.json({ error: "verified_sign_in_required" }, { status: 401 });
  }

  if (user.email.trim().toLowerCase() !== expectedEmail) {
    return NextResponse.json({ error: "not_allowlisted" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "server_configuration_missing" }, { status: 503 });
  }

  const { data, error } = await admin.rpc("bootstrap_first_super_admin", {
    p_user_id: user.id,
    p_email: user.email,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json({ error: "already_bootstrapped" }, { status: 409 });
    }
    if (error.code === "42501") {
      return NextResponse.json({ error: "identity_not_verified" }, { status: 403 });
    }
    if (error.code === "22023") {
      return NextResponse.json({ error: "invalid_bootstrap_request" }, { status: 400 });
    }
    return NextResponse.json({ error: "bootstrap_failed" }, { status: 503 });
  }

  return NextResponse.json({ success: true, role_assignment_id: data }, { status: 201 });
}
