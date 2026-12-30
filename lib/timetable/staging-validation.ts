export type StagedStopRow = {
  train_code: string;
  station_code: string;
  station_name_en?: string | null;
  station_name_bn?: string | null;
  stop_sequence: number;
  arrival_time?: string | null;
  departure_time?: string | null;
  day_offset?: number | null;
  halt_minutes?: number | null;
  distance_from_origin_km?: number | null;
};

export function validateStagedStopRows(input: unknown): string | null {
  if (!Array.isArray(input) || input.length < 2 || input.length > 2000) {
    return "rows_must_contain_2_to_2000_items";
  }

  const byTrain = new Map<string, StagedStopRow[]>();
  for (const raw of input) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return "invalid_row";
    const row = raw as Partial<StagedStopRow>;
    if (typeof row.train_code !== "string" || !/^[0-9A-Z-]{1,20}$/i.test(row.train_code.trim())) return "invalid_train_code";
    if (typeof row.station_code !== "string" || !/^[A-Z0-9_-]{2,20}$/i.test(row.station_code.trim())) return "invalid_station_code";
    if (!Number.isInteger(row.stop_sequence) || (row.stop_sequence ?? 0) < 1) return "invalid_stop_sequence";
    const arrival = row.arrival_time ?? null;
    const departure = row.departure_time ?? null;
    if ((!arrival && !departure) ||
      (arrival !== null && (typeof arrival !== "string" || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(arrival))) ||
      (departure !== null && (typeof departure !== "string" || !/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(departure)))) return "invalid_stop_time";
    const day = row.day_offset ?? 0;
    if (!Number.isInteger(day) || day < 0 || day > 2) return "invalid_day_offset";
    const halt = row.halt_minutes ?? null;
    if (halt !== null && (!Number.isInteger(halt) || halt < 0 || halt > 1440)) return "invalid_halt_minutes";
    const distance = row.distance_from_origin_km ?? null;
    if (distance !== null && (typeof distance !== "number" || !Number.isFinite(distance) || distance < 0)) return "invalid_route_distance";
    if ((row.station_name_en !== undefined && row.station_name_en !== null && typeof row.station_name_en !== "string") ||
      (row.station_name_bn !== undefined && row.station_name_bn !== null && typeof row.station_name_bn !== "string")) return "invalid_station_name_type";
    const hasEn = typeof row.station_name_en === "string" && row.station_name_en.trim().length > 0;
    const hasBn = typeof row.station_name_bn === "string" && row.station_name_bn.trim().length > 0;
    if (hasEn !== hasBn) return "station_names_must_be_bilingual";
    const train = row.train_code.trim().toUpperCase();
    byTrain.set(train, [...(byTrain.get(train) ?? []), row as StagedStopRow]);
  }

  for (const trainRows of byTrain.values()) {
    if (trainRows.length < 2) return "each_train_needs_two_or_more_stops";
    const sequences = trainRows.map((row) => row.stop_sequence).sort((a, b) => a - b);
    if (sequences[0] !== 1 || sequences[sequences.length - 1] !== sequences.length ||
      new Set(sequences).size !== sequences.length) return "stop_sequences_must_be_contiguous";
    const stationCodes = trainRows.map((row) => row.station_code.trim().toUpperCase());
    if (new Set(stationCodes).size !== stationCodes.length) return "duplicate_station_in_train_route";
    const distanceCount = trainRows.filter((row) => row.distance_from_origin_km !== null && row.distance_from_origin_km !== undefined).length;
    if (distanceCount !== 0 && distanceCount !== trainRows.length) return "route_distances_must_be_complete_or_empty";
  }

  return null;
}
