import { NextResponse } from "next/server";
import { requirePermission } from "@/lib/auth/require-permission";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await requirePermission("timetable:write");
  if (!auth.ok) return auth.response;
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ error: "service_unavailable" }, { status: 503 });

  const { data, error } = await admin
    .from("schedule_stops")
    .select("id,train_schedule_id,station_id,stop_sequence,arrival_time,departure_time,day_offset,halt_minutes,stations!inner(station_code,name_bn,name_en),train_schedules!inner(id,train_id,trains!inner(train_code,name_bn,name_en))")
    .eq("is_published", false)
    .order("train_schedule_id", { ascending: true })
    .order("stop_sequence", { ascending: true })
    .limit(2000);

  if (error) return NextResponse.json({ error: "draft_stops_unavailable" }, { status: 503 });

  const groups = new Map<string, {
    schedule_id: string;
    train_code: string;
    train_name_bn: string;
    train_name_en: string;
    stops: Array<Record<string, unknown>>;
  }>();

  for (const row of data ?? []) {
    const schedule = Array.isArray(row.train_schedules) ? row.train_schedules[0] : row.train_schedules;
    const train = schedule && (Array.isArray(schedule.trains) ? schedule.trains[0] : schedule.trains);
    const station = Array.isArray(row.stations) ? row.stations[0] : row.stations;
    if (!schedule || !train || !station) continue;
    const key = row.train_schedule_id;
    if (!groups.has(key)) groups.set(key, {
      schedule_id: key,
      train_code: train.train_code,
      train_name_bn: train.name_bn,
      train_name_en: train.name_en,
      stops: [],
    });
    groups.get(key)?.stops.push({
      id: row.id,
      station_code: station.station_code,
      station_name_bn: station.name_bn,
      station_name_en: station.name_en,
      stop_sequence: row.stop_sequence,
      arrival_time: row.arrival_time,
      departure_time: row.departure_time,
      day_offset: row.day_offset,
      halt_minutes: row.halt_minutes,
    });
  }

  return NextResponse.json({ schedules: [...groups.values()] });
}
