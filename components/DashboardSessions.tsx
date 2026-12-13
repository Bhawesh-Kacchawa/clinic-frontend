"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/dashboard/icons";
import { Alert } from "@/components/dashboard/ui/Alert";
import { Button, Spinner } from "@/components/dashboard/ui/Button";
import { ConfirmDialog } from "@/components/dashboard/ui/ConfirmDialog";
import { EmptyState } from "@/components/dashboard/ui/EmptyState";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import { apiFetch } from "@/lib/api";
import { toLocalDateTime, toPayload, type SessionForm } from "@/lib/session-form";
import type { ClinicSessionsResponse } from "@/types/bookings";
import type { SessionName } from "@/types/sessions";

const sessionOrder: SessionName[] = ["Morning", "Evening"];

type ManagedSession = SessionForm & {
  id: string;
  type: SessionName;
  bookingStatus: string;
  bookedCount: number;
};

const emptyForm: SessionForm = {
  startTime: "",
  endTime: "",
  maxAppointments: "",
  bookingOpensAt: "",
};

type BookingStatusChange = { name: SessionName; status: "OPEN" | "PAUSED" | "CLOSED" };

const sessionBadge: Record<string, { label: string; className: string }> = {
  OPEN: { label: "Open", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  PAUSED: { label: "Paused", className: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  CLOSED: { label: "Closed", className: "bg-slate-100 text-slate-600 ring-slate-500/20" },
};

const labelClass = "block text-sm font-medium text-slate-700";
const fieldClass =
  "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 disabled:bg-slate-50 disabled:text-slate-500";

function sessionName(type: string): SessionName | null {
  const normalized = type.toUpperCase();
  if (normalized === "MORNING") return "Morning";
  if (normalized === "EVENING") return "Evening";
  return null;
}

export function DashboardSessions({ clinicSlug }: { clinicSlug: string }) {
  const [sessions, setSessions] = useState<ManagedSession[]>([]);
  const [forms, setForms] = useState<Record<SessionName, SessionForm>>({
    Morning: emptyForm,
    Evening: emptyForm,
  });
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState<SessionName | null>(null);
  const [changingStatus, setChangingStatus] = useState<SessionName | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // UI only: which status change awaits confirmation, and which one is running.
  const [confirmStatus, setConfirmStatus] = useState<BookingStatusChange | null>(null);
  const [pendingStatus, setPendingStatus] = useState<BookingStatusChange | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setLoaded(false);
    setError(null);
    try {
      const response = await apiFetch<ClinicSessionsResponse>(
        `/api/public/clinics/${encodeURIComponent(clinicSlug)}/sessions`,
        { cache: "no-store" },
      );
      const managedSessions = response.sessions.flatMap((session) => {
          const type = sessionName(session.type);
          if (!type) return [];
          return [{
            id: session.id,
            type,
            startTime: session.startTime.slice(0, 5),
            endTime: session.endTime.slice(0, 5),
            maxAppointments: String(session.maxAppointments),
            bookingOpensAt: toLocalDateTime(session.bookingOpensAt),
            bookingStatus: session.bookingStatus.toUpperCase(),
            bookedCount: session.bookedCount,
          }];
        });
      setSessions(managedSessions);
      setForms({
        Morning:
          managedSessions.find((session) => session.type === "Morning") ??
          emptyForm,
        Evening:
          managedSessions.find((session) => session.type === "Evening") ??
          emptyForm,
      });
      setLoaded(true);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Unable to load sessions.",
      );
    } finally {
      setLoading(false);
    }
  }, [clinicSlug]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  function getForm(sessionName: SessionName): SessionForm {
    return forms[sessionName];
  }

  function updateForm(name: SessionName, form: SessionForm) {
    setForms((current) => ({ ...current, [name]: form }));
  }

  async function saveSession(name: SessionName) {
    const session = sessions.find((item) => item.type === name);
    const form = forms[name];

    const maxAppointments = Number(form.maxAppointments);
    if (
      !form.startTime ||
      !form.endTime ||
      !Number.isInteger(maxAppointments) ||
      maxAppointments < 1
    ) {
      setError("Enter valid session times and a positive appointment limit.");
      return;
    }

    setSaving(name);
    setError(null);
    setNotice(null);
    try {
      const isExisting = session !== undefined;
      const path = `/api/clinics/${encodeURIComponent(clinicSlug)}/sessions`;
      await apiFetch(
        isExisting
          ? `${path}/${name.toUpperCase()}`
          : path,
        {
          method: isExisting ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: name.toUpperCase(),
            ...(session ? { id: session.id } : {}),
            ...toPayload(form),
          }),
        },
      );
      setNotice(`${name} session saved.`);
      await loadSessions();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : `Unable to save the ${name.toLowerCase()} session.`,
      );
    } finally {
      setSaving(null);
    }
  }

  async function setStatus(
    name: SessionName,
    bookingStatus: "OPEN" | "PAUSED" | "CLOSED",
  ) {
    setChangingStatus(name);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/sessions/${name.toUpperCase()}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            bookingStatus,
            id: sessions.find((item) => item.type === name)?.id,
          }),
        },
      );
      setNotice(`${name} bookings ${bookingStatus.toLowerCase()}.`);
      await loadSessions();
    } catch (statusError) {
      setError(
        statusError instanceof Error
          ? statusError.message
          : `Unable to update ${name.toLowerCase()} booking status.`,
      );
    } finally {
      setChangingStatus(null);
    }
  }

  const statusOptions = [
    { status: "OPEN", label: "Open", icon: "checkCircle" },
    { status: "PAUSED", label: "Pause", icon: "clock" },
    { status: "CLOSED", label: "Close", icon: "lock" },
  ] as const;

  function requestStatus(name: SessionName, status: "OPEN" | "PAUSED" | "CLOSED") {
    if (status === "OPEN") {
      setPendingStatus({ name, status });
      void setStatus(name, status);
    } else {
      setConfirmStatus({ name, status });
    }
  }

  return (
    <div className="mt-6 space-y-5">
      {error ? <Alert tone="error">{error}</Alert> : null}
      {notice ? <Alert tone="success">{notice}</Alert> : null}

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2" aria-busy="true">
          {sessionOrder.map((name) => (
            <div key={name} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-lg" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
              <div className="grid gap-4 sm:grid-cols-2">
                {[0, 1, 2, 3].map((index) => (
                  <Skeleton key={index} className="h-16" />
                ))}
              </div>
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </div>
      ) : !loaded ? (
        <div className="rounded-2xl border border-slate-200 bg-white">
          <EmptyState
            tone="error"
            icon="alert"
            title="Couldn't load sessions"
            description="Check your connection and try again."
            action={
              <Button variant="secondary" icon="refresh" onClick={() => void loadSessions()}>
                Retry
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {sessionOrder.map((name) => {
            const session = sessions.find((item) => item.type === name);
            const form = getForm(name);
            const isExisting = session !== undefined;
            const badge = isExisting
              ? sessionBadge[session.bookingStatus] ?? {
                  label: session.bookingStatus.toLowerCase(),
                  className: "bg-slate-100 text-slate-600 ring-slate-500/20",
                }
              : { label: "Not set up", className: "bg-slate-100 text-slate-500 ring-slate-500/20" };
            const max = isExisting ? Number(session.maxAppointments) : 0;
            const booked = session?.bookedCount ?? 0;
            const percent = max > 0 ? Math.min(100, Math.round((booked / max) * 100)) : 0;
            const busy = saving !== null || changingStatus !== null;
            const fieldId = (field: string) => `${name.toLowerCase()}-${field}`;

            return (
              <article
                key={name}
                aria-labelledby={fieldId("title")}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-100">
                      <Icon name={name === "Morning" ? "sun" : "moon"} className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 id={fieldId("title")} className="text-base font-semibold text-slate-900">
                        {name} session
                      </h2>
                      <p className="text-sm text-slate-500">
                        {isExisting && session.startTime && session.endTime
                          ? `${session.startTime}–${session.endTime}`
                          : "Not configured yet"}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>

                <div className="flex-1 space-y-6 px-6 py-5">
                  {/* Usage */}
                  {isExisting && (
                    <div>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className="font-medium text-slate-700">Booked today</span>
                        <span className="tabular-nums text-slate-500">
                          <span className="font-semibold text-slate-900">{booked}</span> / {max || "—"}
                        </span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`${name} bookings against the limit`}
                        aria-valuemin={0}
                        aria-valuemax={max}
                        aria-valuenow={Math.min(booked, max)}
                        className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
                      >
                        <div
                          className={`h-full rounded-full ${percent >= 100 ? "bg-rose-500" : percent >= 80 ? "bg-amber-500" : "bg-cyan-600"}`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Form */}
                  <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
                    <legend className="sr-only">{name} session settings</legend>
                    <div>
                      <label htmlFor={fieldId("start")} className={labelClass}>Starts</label>
                      <input
                        id={fieldId("start")}
                        type="time"
                        value={form.startTime}
                        onChange={(event) => updateForm(name, { ...form, startTime: event.target.value })}
                        required
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={fieldId("end")} className={labelClass}>Ends</label>
                      <input
                        id={fieldId("end")}
                        type="time"
                        value={form.endTime}
                        onChange={(event) => updateForm(name, { ...form, endTime: event.target.value })}
                        required
                        className={fieldClass}
                      />
                    </div>
                    <div>
                      <label htmlFor={fieldId("limit")} className={labelClass}>Appointment limit</label>
                      <input
                        id={fieldId("limit")}
                        type="number"
                        inputMode="numeric"
                        min="1"
                        step="1"
                        value={form.maxAppointments}
                        onChange={(event) => updateForm(name, { ...form, maxAppointments: event.target.value })}
                        required
                        className={fieldClass}
                      />
                      <p className="mt-1.5 text-xs text-slate-500">Patients per shift.</p>
                    </div>
                    <div>
                      <label htmlFor={fieldId("opens")} className={labelClass}>Booking opens at</label>
                      <input
                        id={fieldId("opens")}
                        type="datetime-local"
                        value={form.bookingOpensAt}
                        onChange={(event) => updateForm(name, { ...form, bookingOpensAt: event.target.value })}
                        className={fieldClass}
                      />
                      <p className="mt-1.5 text-xs text-slate-500">Optional. When online booking starts.</p>
                    </div>
                  </fieldset>
                </div>

                {/* Footer */}
                <div className="flex flex-col gap-4 border-t border-slate-100 bg-slate-50/60 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p id={fieldId("status")} className="mb-1.5 text-xs font-medium uppercase tracking-wide text-slate-500">
                      Online booking
                    </p>
                    <div
                      role="group"
                      aria-labelledby={fieldId("status")}
                      className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm"
                    >
                      {statusOptions.map(({ status, label, icon }) => {
                        const current = session?.bookingStatus === status;
                        const updating = changingStatus === name && pendingStatus?.status === status;
                        return (
                          <button
                            key={status}
                            type="button"
                            aria-pressed={current}
                            onClick={() => requestStatus(name, status)}
                            disabled={!isExisting || changingStatus !== null || saving !== null || current}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 disabled:cursor-not-allowed ${
                              current
                                ? status === "OPEN"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : status === "PAUSED"
                                    ? "bg-amber-50 text-amber-800"
                                    : "bg-slate-100 text-slate-700"
                                : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
                            }`}
                          >
                            {updating ? <Spinner className="h-4 w-4" /> : <Icon name={icon} className="h-4 w-4" />}
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <Button
                    onClick={() => void saveSession(name)}
                    loading={saving === name}
                    disabled={busy}
                    icon={isExisting ? undefined : "plus"}
                    className="w-full sm:w-auto"
                  >
                    {saving === name ? "Saving…" : isExisting ? "Save changes" : "Create session"}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmStatus !== null}
        title={
          confirmStatus
            ? confirmStatus.status === "CLOSED"
              ? `Close ${confirmStatus.name.toLowerCase()} bookings?`
              : `Pause ${confirmStatus.name.toLowerCase()} bookings?`
            : ""
        }
        description={
          confirmStatus
            ? `Patients won't be able to book the ${confirmStatus.name.toLowerCase()} shift until you open bookings again.`
            : null
        }
        confirmLabel={confirmStatus?.status === "CLOSED" ? "Close bookings" : "Pause bookings"}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={() => {
          const request = confirmStatus;
          setConfirmStatus(null);
          if (request) {
            setPendingStatus(request);
            void setStatus(request.name, request.status);
          }
        }}
      />
    </div>
  );
}
