import assert from "node:assert/strict";
import { test } from "node:test";
import { protectedRouteRedirect } from "../lib/role-routing.ts";

test("login landing routes by backend role", () => {
  assert.equal(protectedRouteRedirect("/dashboard", true, "SUPER_ADMIN"), "/superadmin");
  assert.equal(protectedRouteRedirect("/dashboard", true, "DOCTOR"), null);
  assert.equal(protectedRouteRedirect("/dashboard", true, "RECEPTIONIST"), "/dashboard/queue");
});

test("protected areas reject missing credentials, unknown roles, and wrong roles", () => {
  assert.equal(protectedRouteRedirect("/dashboard/queue", false, "DOCTOR"), "/login");
  assert.equal(protectedRouteRedirect("/dashboard/queue", true, undefined), "/login");
  assert.equal(protectedRouteRedirect("/dashboard/queue", true, "OTHER"), "/login");
  assert.equal(protectedRouteRedirect("/superadmin", true, "DOCTOR"), "/login");
  assert.equal(protectedRouteRedirect("/superadmin/clinics", true, "RECEPTIONIST"), "/login");
  assert.equal(protectedRouteRedirect("/superadmin/clinics", true, "SUPER_ADMIN"), null);
});

test("settings remain doctor-only and staff retain access to shared screens", () => {
  assert.equal(protectedRouteRedirect("/dashboard/settings", true, "RECEPTIONIST"), "/dashboard/queue");
  assert.equal(protectedRouteRedirect("/dashboard/settings/extra", true, "RECEPTIONIST"), "/dashboard/queue");
  assert.equal(protectedRouteRedirect("/dashboard/settings", true, "DOCTOR"), null);
  assert.equal(protectedRouteRedirect("/dashboard/patient-display/screen", true, "RECEPTIONIST"), null);
  assert.equal(protectedRouteRedirect("/dashboard/queue", true, "SUPER_ADMIN"), "/superadmin");
});
