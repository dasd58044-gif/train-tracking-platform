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
    .from("stations")
    .select("id")
    .eq("is_demo", true)
    .limit(1);

  if (error) {
    return NextResponse.json(
      { ok: false, stage: "database_query", message: "Supabase query failed. Check that the migration ran and RLS permits demo reads." },
      { status: 503 },
    );
  }

  return NextResponse.json({
    ok: true,
    stage: "database_query",
    message: "Supabase connection and demo-row read succeeded.",
    demoStationReadable: (data?.length ?? 0) > 0,
  });
}
