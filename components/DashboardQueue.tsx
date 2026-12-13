"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ControlsPanel } from "@/components/dashboard/queue/ControlsPanel";
import { NowServingCard } from "@/components/dashboard/queue/NowServingCard";
import { Alert } from "@/components/dashboard/ui/Alert";
import { Button } from "@/components/dashboard/ui/Button";
import { AppointmentTable, type AppointmentRow } from "@/components/dashboard/queue/AppointmentTable";
import { QueueStats, type QueueCounts } from "@/components/dashboard/queue/QueueStats";
import { useShift } from "@/components/dashboard/ShiftContext";
import { useClinicSessions } from "@/components/dashboard/useClinicSessions";
import { apiFetch } from "@/lib/api";
import { truncatePatientAddress } from "@/lib/patient-bookings";
import type { CreateBookingResponse, DailyBooking } from "@/types/bookings";
import type { SessionName } from "@/types/sessions";

function getSessionName(booking: DailyBooking): SessionName | null {
  const value =
    booking.sessionType ??
    (typeof booking.session === "string"
      ? booking.session
      : booking.session?.type);
  const normalized = value?.toUpperCase();
  if (normalized === "MORNING") return "Morning";
  if (normalized === "EVENING") return "Evening";
  return null;
}

function getToken(booking: DailyBooking): string | number {
  return booking.tokenNo ?? booking.tokenNumber ?? "—";
}

function compareQueue(a: DailyBooking, b: DailyBooking): number {
  const aToken = Number(getToken(a));
  const bToken = Number(getToken(b));
  if (Number.isFinite(aToken) && Number.isFinite(bToken)) {
    return aToken - bToken;
  }
  return String(getToken(a)).localeCompare(String(getToken(b)), undefined, {
    numeric: true,
  });
}

const walkInFieldClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100";

function rowKey(booking: DailyBooking): string {
  return booking.bookingId ?? `${getToken(booking)}-${booking.patientName}`;
}

function statusKey(status?: string): string {
  return (status ?? "WAITING").toUpperCase().replace(/[\s-]+/g, "_");
}

export function DashboardQueue({ clinicSlug }: { clinicSlug: string }) {
  const { shift: selectedSession } = useShift();
  const [bookings, setBookings] = useState<DailyBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [walkInOpen, setWalkInOpen] = useState(false);
  const refreshInProgress = useRef(false);
  const walkInDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = walkInDialogRef.current;
    if (!dialog) return;
    if (walkInOpen && !dialog.open) {
      dialog.showModal();
    } else if (!walkInOpen && dialog.open) {
      dialog.close();
    }
  }, [walkInOpen]);

  const refresh = useCallback(async (showLoading = false) => {
    if (refreshInProgress.current) return;
    refreshInProgress.current = true;
    if (showLoading) setLoading(true);
    try {
      const result = await apiFetch<DailyBooking[]>(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/bookings`,
        { cache: "no-store" },
      );
      setBookings(result);
      setRefreshError(null);
    } catch (error) {
      setRefreshError(
        error instanceof Error ? error.message : "Unable to refresh the queue.",
      );
    } finally {
      if (showLoading) setLoading(false);
      refreshInProgress.current = false;
    }
  }, [clinicSlug]);

  useEffect(() => {
    void refresh(true);
    const timer = window.setInterval(() => void refresh(), 10_000);
    return () => window.clearInterval(timer);
  }, [refresh]);

  const sessionBookings = useMemo(
    () =>
      bookings
        .filter((booking) => getSessionName(booking) === selectedSession)
        .sort(compareQueue),
    [bookings, selectedSession],
  );
  const nowServing = sessionBookings.find(
    (booking) => statusKey(booking.status) === "SERVING",
  );
  const nextWaiting = sessionBookings.find(
    (booking) => statusKey(booking.status) === "WAITING",
  );
  const queueCounts = useMemo<QueueCounts>(() => {
    const counts: QueueCounts = { total: sessionBookings.length, waiting: 0, completed: 0, skipped: 0 };
    for (const booking of sessionBookings) {
      const status = statusKey(booking.status);
      if (status === "WAITING") counts.waiting += 1;
      else if (status === "DONE") counts.completed += 1;
      else if (status === "SKIPPED") counts.skipped += 1;
    }
    return counts;
  }, [sessionBookings]);
  const appointmentRows = useMemo<AppointmentRow[]>(
    () =>
      sessionBookings.map((booking) => ({
        key: rowKey(booking),
        bookingId: booking.bookingId,
        token: getToken(booking),
        name: booking.patientName,
        phone: booking.phone,
        address: booking.address,
        addressShort: booking.address ? truncatePatientAddress(booking.address) : undefined,
        status: statusKey(booking.status),
      })),
    [sessionBookings],
  );
  const clinicSessions = useClinicSessions(clinicSlug);
  const selectedAvailability = clinicSessions.sessions.find(
    (session) => session.name === selectedSession,
  );
  async function runAction(actionKey: string, operation: () => Promise<void>) {
    setBusyAction(actionKey);
    setActionError(null);
    setNotice(null);
    try {
      await operation();
      await refresh();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "The queue action failed.",
      );
    } finally {
      setBusyAction(null);
    }
  }

  async function updateBookingStatus(
    booking: DailyBooking,
    status: "SERVING" | "SKIPPED" | "WAITING" | "NO_SHOW",
  ) {
    if (!booking.bookingId) {
      throw new Error("This booking has no ID and cannot be updated.");
    }
    await apiFetch(
      `/api/clinics/${encodeURIComponent(clinicSlug)}/bookings/${encodeURIComponent(booking.bookingId)}/status`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      },
    );
    setNotice(
      status === "SERVING"
        ? `Now calling token ${getToken(booking)}.`
        : status === "WAITING"
          ? `Token ${getToken(booking)} is back in the queue.`
          : status === "SKIPPED"
            ? `Token ${getToken(booking)} was marked not here.`
            : `Token ${getToken(booking)} was marked no-show.`,
    );
  }

  /** Finds the booking behind a table row and passes it with its busy key. */
  function withBooking(
    row: AppointmentRow,
    action: (booking: DailyBooking, key: string) => void,
  ) {
    const booking = sessionBookings.find((item) => rowKey(item) === row.key);
    if (booking) action(booking, row.key);
  }

  function callBooking(booking: DailyBooking, key: string) {
    void runAction(key, () =>
      apiFetch(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/bookings/${encodeURIComponent(booking.bookingId!)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "SERVING" }),
        },
      ).then(() => {
        setNotice(`Now calling token ${getToken(booking)}.`);
      }),
    );
  }

  function callNext() {
    void runAction("call-next", async () => {
      await apiFetch(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/sessions/${selectedSession.toUpperCase()}/call-next`,
        { method: "POST" },
      );
      setNotice("Called the next patient.");
    });
  }

  function undo() {
    void runAction("undo", async () => {
      await apiFetch(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/sessions/${selectedSession.toUpperCase()}/undo`,
        { method: "POST" },
      );
      setNotice("Last queue action undone.");
    });
  }

  async function addWalkIn(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    await runAction("walk-in", async () => {
      await apiFetch<CreateBookingResponse>(`/api/public/clinics/${encodeURIComponent(clinicSlug)}/appointments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: selectedSession.toUpperCase(),
          patientName: String(formData.get("patientName") ?? "").trim(),
          phone: String(formData.get("phone") ?? "").trim(),
          address: String(formData.get("address") ?? "").trim() || undefined,
        }),
      });
      setWalkInOpen(false);
      setNotice("Walk-in added to the queue.");
    });
  }

  return (
    <div className="mt-6">
      <QueueStats
        shift={selectedSession}
        counts={queueCounts}
        currentToken={nowServing ? getToken(nowServing) : null}
        currentPatient={nowServing?.patientName ?? null}
        session={selectedAvailability}
        queueLoading={loading}
        sessionLoading={clinicSessions.loading}
        sessionError={clinicSessions.error}
      />

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <NowServingCard
            shift={selectedSession}
            serving={
              nowServing
                ? { token: getToken(nowServing), name: nowServing.patientName, phone: nowServing.phone }
                : null
            }
            nextWaiting={
              nextWaiting
                ? { token: getToken(nextWaiting), name: nextWaiting.patientName }
                : null
            }
            waitingCount={queueCounts.waiting}
            loading={loading}
            busyAction={busyAction}
            onCallNext={callNext}
            onUndo={undo}
            onAddWalkIn={() => {
              setActionError(null);
              setWalkInOpen(true);
            }}
          />
          {(refreshError || (actionError && !walkInOpen) || notice) && (
            <div className="mt-4 space-y-3">
              {refreshError ? (
                <Alert tone="error" title="Queue refresh failed">
                  {refreshError} The list will retry automatically.
                </Alert>
              ) : null}
              {actionError && !walkInOpen ? (
                <Alert tone="error">{actionError}</Alert>
              ) : null}
              {notice ? <Alert tone="success">{notice}</Alert> : null}
            </div>
          )}
        </div>
        <ControlsPanel clinicSlug={clinicSlug} shift={selectedSession} sessions={clinicSessions} />
      </div>

      <dialog
        ref={walkInDialogRef}
        aria-labelledby="walk-in-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-[2px]"
        onCancel={(event) => {
          event.preventDefault();
          if (busyAction === null) setWalkInOpen(false);
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget && busyAction === null) {
            setWalkInOpen(false);
          }
        }}
      >
        {walkInOpen && (
          <form onSubmit={addWalkIn}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <h2 id="walk-in-title" className="text-lg font-semibold tracking-tight text-slate-900">
                  Add walk-in
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Adds the patient to the {selectedSession.toLowerCase()} queue.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close walk-in form"
                onClick={() => setWalkInOpen(false)}
                disabled={busyAction !== null}
                className="-mr-2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 disabled:opacity-50"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-4 px-6 py-5">
              {actionError && <Alert tone="error">{actionError}</Alert>}
              <label className="block text-sm font-medium text-slate-700">
                Patient name
                <input
                  name="patientName"
                  required
                  autoComplete="name"
                  className={walkInFieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Phone
                <input
                  name="phone"
                  type="tel"
                  required
                  autoComplete="tel"
                  className={walkInFieldClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Address <span className="font-normal text-slate-400">(optional)</span>
                <input
                  name="address"
                  autoComplete="street-address"
                  maxLength={500}
                  className={walkInFieldClass}
                />
              </label>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end">
              <Button
                variant="secondary"
                onClick={() => setWalkInOpen(false)}
                disabled={busyAction !== null}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                icon="userPlus"
                loading={busyAction === "walk-in"}
                disabled={busyAction !== null}
              >
                {busyAction === "walk-in" ? "Adding…" : "Add to queue"}
              </Button>
            </div>
          </form>
        )}
      </dialog>

      <div className="mt-6">
        <AppointmentTable
          rows={appointmentRows}
          shift={selectedSession}
          loading={loading}
          error={refreshError}
          busyAction={busyAction}
          onCall={(row) => withBooking(row, callBooking)}
          onSkip={(row) =>
            withBooking(row, (booking, key) =>
              void runAction(key, () => updateBookingStatus(booking, "SKIPPED")),
            )
          }
          onArrived={(row) =>
            withBooking(row, (booking, key) =>
              void runAction(key, () =>
                updateBookingStatus(
                  booking,
                  statusKey(booking.status) === "SKIPPED" ? "WAITING" : "SERVING",
                ),
              ),
            )
          }
          onNoShow={(row) =>
            withBooking(row, (booking, key) =>
              void runAction(key, () => updateBookingStatus(booking, "NO_SHOW")),
            )
          }
          onAddWalkIn={() => {
            setActionError(null);
            setWalkInOpen(true);
          }}
          onRetry={() => void refresh(true)}
        />
      </div>
    </div>
  );
}
