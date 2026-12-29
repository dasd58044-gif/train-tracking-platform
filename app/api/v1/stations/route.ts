import { NextResponse, type NextRequest } from "next/server";
import { createSupabasePublicServerClient } from "@/lib/supabase/public-server";

export const dynamic = "force-dynamic";

function sanitize(value: string) {
  return value.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().slice(0, 80);
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const query = sanitize(url.searchParams.get("q") ?? "");
  const supabase = createSupabasePublicServerClient();

  if (!supabase) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  let requestQuery = supabase.from("stations")
    .select("id,station_code,name_en,name_bn,city,division,district,latitude,longitude")
    .eq("is_published", true)
    .eq("is_active", true)
    .order("name_en")
    .limit(200);

  if (query) {
    requestQuery = requestQuery.or(
      `name_en.ilike.%${query}%,name_bn.ilike.%${query}%,station_code.ilike.%${query}%`
    );
  }

  const { data, error } = await requestQuery;
  if (error) return NextResponse.json({ error: "station_lookup_failed" }, { status: 503 });

  return NextResponse.json({
    stations: data ?? [],
    dataStatus: (data?.length ?? 0) > 0 ? "published_stations_available" : "no_published_stations",
  });
}