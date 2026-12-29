import { NextResponse, type NextRequest } from "next/server";
import { createSupabasePublicServerClient } from "@/lib/supabase/public-server";
import { calculateRailEtaMinutes } from "@/lib/domain/tracking/eta";

export const dynamic = "force-dynamic";

function isUuid(value: string | null): value is string {
  return Boolean(value && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value));
}

type LivePositionRow = {
  train_run_id: string;
  latitude: number;
  longitude: number;
  speed_kmh: number | null;
  track_progress_km: number | null;
  rolling_speed_kmh: number | null;
  observed_at: string;
  received_at: string;
  confidence: number | null;
  train_runs: {
    id: string;
    train_id: string;
    train_schedule_id: string;
    service_date: string;
    run_status: string;
    trains: { id: string; train_code: string; name_en: string; name_bn: string };
    train_schedules: { id: string; route_id: string };
  };
};

type ScheduleStopRow = {
  train_schedule_id: string;
  station_id: string;
  stop_sequence: number;
  arrival_time: string | null;
  departure_time: string | null;
  halt_minutes: number | null;
  day_offset: number;
  stations: { id: string; name_en: string; name_bn: string; latitude: number | null; longitude: number | null };
};

type RouteStationRow = {
  route_id: string;
  station_id: string;
  distance_from_origin_km: number | null;
};

export async function GET(request: NextRequest) {
  const stationId = new URL(request.url).searchParams.get("stationId");
  if (!isUuid(stationId)) {
    return NextResponse.json(
      { error: "station_id_required", message: "A valid stationId UUID is required." },
      { status: 400 },
    );
  }

  const supabase = createSupabasePublicServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "service_unavailable" }, { status: 503 });
  }

  const serviceDate = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Dhaka", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(new Date());
  const communityReportsEnabled = process.env.COMMUNITY_REPORTS_ENABLED === "true";
  const communityReportResult = communityReportsEnabled
    ? await supabase
        .from("public_train_report_consensus")
        .select("train_code,train_name_bn,train_name_en,service_date,station_id,station_code,station_name_bn,station_name_en,report_type,distinct_report_tokens,last_reported_at,last_received_at")
        .eq("station_id", stationId)
        .eq("service_date", serviceDate)
        .order("last_received_at", { ascending: false })
        .limit(50)
    : { data: [] };
  const communityReports = communityReportResult.data;

  const freshAfter = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const { data: rawPositions, error: positionError } = await supabase
    .from("live_positions")
    .select(`
      train_run_id,latitude,longitude,speed_kmh,track_progress_km,
      rolling_speed_kmh,observed_at,received_at,confidence,
      train_runs!inner (
        id,train_id,train_schedule_id,service_date,run_status,
        trains!inner (id,train_code,name_en,name_bn),
        train_schedules!inner (id,route_id)
      )
    `)
    .eq("visibility", "public")
    .eq("is_verified", true)
    .gte("observed_at", freshAfter)
    .limit(100);

  if (positionError) {
    return NextResponse.json({ error: "tracking_query_failed" }, { status: 503 });
  }

  const positions = (rawPositions ?? []) as unknown as LivePositionRow[];
  if (positions.length === 0) {
    return NextResponse.json({
      stationId,
      trains: [],
      communityReports: communityReports ?? [],
      message: communityReports?.length
        ? "এই স্টেশনের জন্য পর্যালোচিত কমিউনিটি রিপোর্ট পাওয়া গেছে; কোনো অনুমোদিত GPS feed সংযুক্ত নেই।"
        : "এই স্টেশনের জন্য এখনো কোনো নতুন যাচাইকৃত GPS তথ্য পাওয়া যায়নি।",
      dataStatus: communityReports?.length ? "community_reports_available" : "no_live_feed_data",
    });
  }

  const scheduleIds = [...new Set(positions.map((p) => p.train_runs.train_schedule_id).filter(Boolean))];
  const routeIds = [...new Set(positions.map((p) => p.train_runs.train_schedules.route_id).filter(Boolean))];

  const [stopsResult, routeStationsResult] = await Promise.all([
    supabase.from("schedule_stops")
      .select("train_schedule_id,station_id,stop_sequence,arrival_time,departure_time,halt_minutes,day_offset,stations!inner(id,name_en,name_bn,latitude,longitude)")
      .in("train_schedule_id", scheduleIds)
      .eq("is_published", true)
      .order("stop_sequence", { ascending: true }),
    supabase.from("route_stations")
      .select("route_id,station_id,distance_from_origin_km")
      .in("route_id", routeIds)
      .eq("is_published", true),
  ]);

  if (stopsResult.error || routeStationsResult.error) {
    return NextResponse.json({ error: "tracking_schedule_lookup_failed" }, { status: 503 });
  }

  const stops = (stopsResult.data ?? []) as unknown as ScheduleStopRow[];
  const routeStations = (routeStationsResult.data ?? []) as unknown as RouteStationRow[];
  const distanceByRouteStation = new Map<string, number>();
  for (const item of routeStations) {
    if (item.distance_from_origin_km !== null) {
      distanceByRouteStation.set(`${item.route_id}:${item.station_id}`, Number(item.distance_from_origin_km));
    }
  }

  const now = Date.now();
  const trains = positions.flatMap((position) => {
    const run = position.train_runs;
    const routeId = run.train_schedules.route_id;
    const scheduleStops = stops
      .filter((stop) => stop.train_schedule_id === run.train_schedule_id)
      .map((stop) => ({
        ...stop,
        routeKm: distanceByRouteStation.get(`${routeId}:${stop.station_id}`) ?? null,
      }))
      .sort((a, b) => a.stop_sequence - b.stop_sequence);

    const targetIndex = scheduleStops.findIndex((stop) => stop.station_id === stationId);
    if (targetIndex < 0) return [];
    const target = scheduleStops[targetIndex];
    const progressKm = position.track_progress_km === null ? null : Number(position.track_progress_km);
    const targetKm = target.routeKm;
    const remainingKm = progressKm !== null && targetKm !== null ? targetKm - progressKm : null;

    // Never estimate from straight-line GPS distance. ETA requires trusted rail-chainage
    // and a rolling speed derived from recent verified observations.
    const isAhead = remainingKm !== null && remainingKm >= 0;
    if (remainingKm !== null && remainingKm < 0) return [];

    const nextStop = progressKm === null
      ? null
      : scheduleStops.find((stop) => stop.routeKm !== null && stop.routeKm > progressKm) ?? null;

    const rollingSpeed = position.rolling_speed_kmh === null
      ? null
      : Number(position.rolling_speed_kmh);
    const scheduledDwellMinutes = progressKm !== null && targetKm !== null
      ? scheduleStops
          .filter((stop) => stop.routeKm !== null && stop.routeKm > progressKm && stop.routeKm < targetKm)
          .reduce((total, stop) => total + (stop.halt_minutes ?? 0), 0)
      : 0;
    const etaMinutes = isAhead
      ? calculateRailEtaMinutes(progressKm, targetKm, rollingSpeed, scheduledDwellMinutes)
      : null;
    const observedMs = new Date(position.observed_at).getTime();
    const ageMinutes = Math.max(0, Math.round((now - observedMs) / 60000));

    return [{
      train: {
        id: run.trains.id,
        code: run.trains.train_code,
        nameEn: run.trains.name_en,
        nameBn: run.trains.name_bn,
        runStatus: run.run_status,
        serviceDate: run.service_date,
      },
      position: {
        latitude: Number(position.latitude),
        longitude: Number(position.longitude),
        observedAt: position.observed_at,
        ageMinutes,
        confidence: position.confidence === null ? null : Number(position.confidence),
      },
      nextStop: nextStop ? {
        stationId: nextStop.station_id,
        nameEn: nextStop.stations.name_en,
        nameBn: nextStop.stations.name_bn,
        arrivalTime: nextStop.arrival_time,
        departureTime: nextStop.departure_time,
        dayOffset: nextStop.day_offset,
      } : null,
      targetStation: {
        stationId: target.station_id,
        nameEn: target.stations.name_en,
        nameBn: target.stations.name_bn,
        latitude: target.stations.latitude,
        longitude: target.stations.longitude,
        scheduledArrival: target.arrival_time,
        dayOffset: target.day_offset,
        remainingRailKm: remainingKm,
      },
      etaMinutes,
      estimatedArrivalAt: etaMinutes === null ? null : new Date(now + etaMinutes * 60000).toISOString(),
      etaStatus: etaMinutes === null ? "unavailable" : "estimated",
      etaMethod: etaMinutes === null ? null : "verified_rail_chainage_rolling_speed_and_scheduled_halts",
    }];
  });

  return NextResponse.json({
    stationId,
    trains,
    communityReports: communityReports ?? [],
    dataStatus: trains.length ? "live_data_available" : communityReports?.length ? "community_reports_available" : "no_matching_train_approaching",
    message: trains.length
      ? "ETAs are estimates from fresh verified positions and map-matched rail progress."
      : "No verified train approaching this station was found in the current live feed.",
  });
}