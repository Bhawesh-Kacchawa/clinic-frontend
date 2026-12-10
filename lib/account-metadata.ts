export type AccountMetadata = {
  role: string;
  clinicId: string | null;
  clinicName: string | null;
  clinicSlug: string | null;
  planExpired: boolean | null;
  daysLeft: number | null;
  plan: string | null;
  name: string | null;
  email: string | null;
};

export function isClinicSlug(value: unknown): value is string {
  return typeof value === "string" && /^[a-z0-9-]{1,100}$/.test(value);
}

export function parseAccountMetadata(
  value: string | undefined,
): AccountMetadata | null {
  if (!value) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch (error) {
    console.error("Could not parse clinic account metadata cookie.", error);
    return null;
  }

  if (typeof parsed !== "object" || parsed === null) {
    console.error("Clinic account metadata cookie has an invalid shape.");
    return null;
  }

  const record = parsed as Record<string, unknown>;
  if (
    typeof record.role !== "string" ||
    (typeof record.clinicId !== "string" && record.clinicId !== null) ||
    (typeof record.clinicName !== "string" && record.clinicName !== null) ||
    (record.clinicSlug !== undefined &&
      record.clinicSlug !== null &&
      !isClinicSlug(record.clinicSlug)) ||
    (typeof record.planExpired !== "boolean" && record.planExpired !== null) ||
    (typeof record.daysLeft !== "number" && record.daysLeft !== null) ||
    (record.plan !== undefined && record.plan !== null && typeof record.plan !== "string") ||
    (record.name !== undefined && record.name !== null && typeof record.name !== "string") ||
    (record.email !== undefined && record.email !== null && typeof record.email !== "string")
  ) {
    console.error("Clinic account metadata cookie has an invalid shape.");
    return null;
  }

  return {
    role: record.role,
    clinicId: record.clinicId,
    clinicName: record.clinicName,
    clinicSlug: record.clinicSlug ?? null,
    planExpired: record.planExpired,
    daysLeft: record.daysLeft,
    plan: record.plan ?? null,
    name: record.name ?? null,
    email: record.email ?? null,
  };
}
