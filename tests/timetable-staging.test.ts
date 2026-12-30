import test from "node:test";
import assert from "node:assert/strict";
import { validateStagedStopRows, type StagedStopRow } from "../lib/timetable/staging-validation";

const validRows: StagedStopRow[] = [
  { train_code: "703", station_code: "DHK", stop_sequence: 1, departure_time: "08:00", arrival_time: null, day_offset: 0, distance_from_origin_km: 0 },
  { train_code: "703", station_code: "SNT", stop_sequence: 2, arrival_time: "10:00", departure_time: "10:05", day_offset: 0, distance_from_origin_km: 100 },
];

test("accepts a contiguous two-stop train route", () => {
  assert.equal(validateStagedStopRows(validRows), null);
});

test("rejects a sequence with a missing stop number", () => {
  assert.equal(validateStagedStopRows(validRows.map((row, index) => ({ ...row, stop_sequence: index + 2 }))), "stop_sequences_must_be_contiguous");
});

test("rejects repeated station codes within a train route", () => {
  assert.equal(validateStagedStopRows(validRows.map((row) => ({ ...row, station_code: "DHK" }))), "duplicate_station_in_train_route");
});

test("rejects partially populated route distances", () => {
  assert.equal(validateStagedStopRows(validRows.map((row, index) => ({ ...row, distance_from_origin_km: index === 0 ? 0 : null }))), "route_distances_must_be_complete_or_empty");
});

test("rejects impossible times", () => {
  assert.equal(validateStagedStopRows(validRows.map((row, index) => ({ ...row, departure_time: index === 0 ? "25:61" : row.departure_time }))), "invalid_stop_time");
});

test("rejects a one-stop train group", () => {
  assert.equal(validateStagedStopRows([validRows[0], { ...validRows[0], train_code: "704", station_code: "CTG" }]), "each_train_needs_two_or_more_stops");
});
