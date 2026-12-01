import assert from "node:assert/strict";
import { test } from "node:test";
import { isClinicSlug, parseAccountMetadata } from "../lib/account-metadata.ts";

const account = {
  role: "DOCTOR",
  clinicId: "clinic-id",
  clinicName: "Clinic name",
  planExpired: false,
  daysLeft: 10,
};

test("account metadata preserves the clinic slug", () => {
  assert.equal(
    parseAccountMetadata(JSON.stringify({ ...account, clinicSlug: "my-clinic" })).clinicSlug,
    "my-clinic",
  );
});

test("old account metadata remains usable but has no clinic slug", () => {
  const result = parseAccountMetadata(JSON.stringify(account));
  assert.equal(result.role, "DOCTOR");
  assert.equal(result.clinicSlug, null);
  assert.equal(result.name, null);
  assert.equal(result.email, null);
});

test("account metadata preserves profile details", () => {
  const result = parseAccountMetadata(JSON.stringify({
    ...account,
    name: "Dr. Example",
    email: "doctor@example.test",
  }));
  assert.equal(result.name, "Dr. Example");
  assert.equal(result.email, "doctor@example.test");
});

test("clinic slugs must be valid path segments", () => {
  assert.equal(isClinicSlug("my-clinic-2"), true);
  assert.equal(isClinicSlug("../example-clinic"), false);
  assert.equal(isClinicSlug(""), false);
  assert.equal(isClinicSlug("a".repeat(101)), false);
});
