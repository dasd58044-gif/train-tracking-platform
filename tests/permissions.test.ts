import test from "node:test";
import assert from "node:assert/strict";
import { hasPermission, permissionsForRoles } from "../lib/auth/permissions";

test("super admin receives role management and all permissions", () => {
  assert.equal(hasPermission(["super_admin"], "roles:manage"), true);
  assert.equal(hasPermission(["super_admin"], "tracking:publish"), true);
});

test("operational admin cannot grant or revoke roles", () => {
  assert.equal(hasPermission(["admin"], "stations:publish"), true);
  assert.equal(hasPermission(["admin"], "roles:manage"), false);
});

test("timetable editor can edit but cannot publish schedules", () => {
  assert.equal(hasPermission(["timetable_editor"], "timetable:write"), true);
  assert.equal(hasPermission(["timetable_editor"], "timetable:publish"), false);
});

test("tracking operator cannot publish public train positions", () => {
  assert.equal(hasPermission(["tracking_operator"], "tracking:verify"), true);
  assert.equal(hasPermission(["tracking_operator"], "tracking:publish"), false);
});

test("admins can manage ad placements while support agents cannot", () => {
  assert.equal(hasPermission(["admin"], "ads:manage"), true);
  assert.equal(hasPermission(["super_admin"], "ads:manage"), true);
  assert.equal(hasPermission(["support_agent"], "ads:manage"), false);
});

test("unknown roles grant no permissions and role combinations are additive", () => {
  assert.deepEqual(permissionsForRoles(["unknown_role"]), []);
  assert.equal(hasPermission(["support_agent", "timetable_editor"], "timetable:write"), true);
  assert.equal(hasPermission(["support_agent"], "roles:manage"), false);
});