"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { toSessionAvailability } from "@/lib/sessions";
import type { ClinicSessionsResponse } from "@/types/bookings";
import type { SessionAvailability } from "@/types/sessions";

/**
 * Loads the clinic's session availability (limit, booked count, booking
 * status) from the same public endpoint the Sessions page uses, and refreshes
 * it on the queue's 10-second cadence.
 */
export function useClinicSessions(clinicSlug: string, intervalMs = 10_000) {
  const [response, setResponse] = useState<ClinicSessionsResponse | null>(null);
  const [sessions, setSessions] = useState<SessionAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  // Set when reload() is called mid-request, so fresh data is fetched once
  // the current request finishes (e.g. right after a status change).
  const rerun = useRef(false);

  const reload = useCallback(async (): Promise<void> => {
    if (inFlight.current) {
      rerun.current = true;
      return;
    }
    inFlight.current = true;
    try {
      const result = await apiFetch<ClinicSessionsResponse>(
        `/api/public/clinics/${encodeURIComponent(clinicSlug)}/sessions`,
        { cache: "no-store" },
      );
      setResponse(result);
      setSessions(toSessionAvailability(result));
      setError(null);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : "Unable to load sessions.",
      );
    } finally {
      setLoading(false);
      inFlight.current = false;
    }
    if (rerun.current) {
      rerun.current = false;
      await reload();
    }
  }, [clinicSlug]);

  useEffect(() => {
    void reload();
    const timer = window.setInterval(() => void reload(), intervalMs);
    return () => window.clearInterval(timer);
  }, [reload, intervalMs]);

  return { response, sessions, loading, error, reload };
}
