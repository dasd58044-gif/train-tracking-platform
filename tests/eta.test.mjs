import test from "node:test";
import assert from "node:assert/strict";
import { calculateRailEtaMinutes } from "../lib/domain/tracking/eta.ts";

test("calculates ETA from map-matched rail distance and rolling speed", () => {
  assert.equal(calculateRailEtaMinutes(20, 50, 60), 30);
});

test("adds known scheduled dwell time before the target station", () => {
  assert.equal(calculateRailEtaMinutes(20, 50, 60, 8), 38);
});

test("returns zero when the train reaches the target chainage", () => {
  assert.equal(calculateRailEtaMinutes(50, 50, 45), 0);
});

test("does not estimate from missing rail-chainage or speed", () => {
  assert.equal(calculateRailEtaMinutes(null, 50, 45), null);
  assert.equal(calculateRailEtaMinutes(20, null, 45), null);
  assert.equal(calculateRailEtaMinutes(20, 50, null), null);
  assert.equal(calculateRailEtaMinutes(20, 50, 0), null);
});

test("rejects targets behind the train and implausible speed values", () => {
  assert.equal(calculateRailEtaMinutes(55, 50, 45), null);
  assert.equal(calculateRailEtaMinutes(20, 50, 181), null);
});