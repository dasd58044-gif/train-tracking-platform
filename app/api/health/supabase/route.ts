import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return NextResponse.json(
      { ok: false, stage: "configuration", message: "Supabase environment variables are missing." },
      { status: 503 },
    );
  }

  const supabase = createClient(url, key);
  const { data, error } = await supabase
    .from("trains")
    .select("id")
    .eq("is_published", true)
    .eq("is_active", true)
    .limit(1);

  if (error) {
    console.error("supabase_health_query_failed", {
      code: error.code ?? null,
      status: error.status ?? null,
      message: error.message?.slice(0, 240) ?? null,
    });
    return NextResponse.json(
      {
        ok: false,
        stage: "database_query",
        errorCode: error.code ?? "unknown",
        message: "Supabase query failed. Check the connected project and public read permissions.",
      },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    stage: "database_query",
    message: "Supabase connection and published-train read succeeded.",
    publishedTrainReadable: (data?.length ?? 0) > 0,
  });
}
