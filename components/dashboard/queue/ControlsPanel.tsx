"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Icon } from "@/components/dashboard/icons";
import type { useClinicSessions } from "@/components/dashboard/useClinicSessions";
import { Alert } from "@/components/dashboard/ui/Alert";
import { Button } from "@/components/dashboard/ui/Button";
import { ConfirmDialog } from "@/components/dashboard/ui/ConfirmDialog";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import { Toggle } from "@/components/dashboard/ui/Toggle";
import { apiFetch } from "@/lib/api";
import { toLocalDateTime, toPayload } from "@/lib/session-form";
import type { SessionAvailability, SessionName } from "@/types/sessions";

type BookingStatus = "OPEN" | "PAUSED" | "CLOSED";
type Message = { tone: "success" | "error"; text: string };

const availabilityBadge: Record<SessionAvailability["status"], { label: string; className: string }> = {
  open: { label: "Open", className: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  paused: { label: "Paused", className: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  closed: { label: "Closed", className: "bg-slate-100 text-slate-600 ring-slate-500/20" },
  full: { label: "Limit reached", className: "bg-rose-50 text-rose-700 ring-rose-600/20" },
  "opens-soon": { label: "Opens soon", className: "bg-sky-50 text-sky-700 ring-sky-600/20" },
};

const openTimeFormatter = new Intl.DateTimeFormat("en-IN", {
  hour: "numeric",
  minute: "2-digit",
  day: "numeric",
  month: "short",
});

export function ControlsPanel({
  clinicSlug,
  shift,
  sessions,
}: {
  clinicSlug: string;
  shift: SessionName;
  /** The queue page's shared session data, so the panel and cards stay in step. */
  sessions: ReturnType<typeof useClinicSessions>;
}) {
  const [busy, setBusy] = useState<"status" | "limit" | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [confirmStatus, setConfirmStatus] = useState<"PAUSED" | "CLOSED" | null>(null);
  const [editingLimit, setEditingLimit] = useState(false);
  const [limitDraft, setLimitDraft] = useState("");
  const ids = { toggle: useId(), toggleHelp: useId(), limit: useId(), limitHelp: useId() };

  const raw = sessions.response?.sessions.find((item) => item.type.toUpperCase() === shift.toUpperCase());
  const availability = sessions.sessions.find((item) => item.name === shift);
  const rawStatus = raw?.bookingStatus.toUpperCase();
  const accepting = rawStatus === "OPEN";

  // Switching shift cancels an unfinished edit and clears the last message.
  useEffect(() => {
    setEditingLimit(false);
    setMessage(null);
  }, [shift]);

  async function setStatus(bookingStatus: BookingStatus) {
    setBusy("status");
    setMessage(null);
    try {
      await apiFetch(
        `/api/clinics/${encodeURIComponent(clinicSlug)}/sessions/${shift.toUpperCase()}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bookingStatus, id: raw?.id }),
        },
      );
      setMessage({ tone: "success", text: `${shift} bookings ${bookingStatus.toLowerCase()}.` });
      await sessions.reload();
    } catch (error) {
      setMessage({
        tone: "error",
        text: error instanceof Error ? error.message : `Unable to update ${shift.toLowerCase()} booking status.`,
      });
    } finally {
      setBusy(null);
    }
  }

  async function saveLimit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!raw) return;
    const maxAppointments = Number(limitDraft);
    if (!Number.isInteger(maxAppointments) || maxAppointments < 1) {
      setMessage({ tone: "error", text: "Enter a whole number of 1 or more." });
      return;
    }
    setBusy("limit");
    setMessage(null);
    try {
      await apiFetch(`/api/clinics/${encodeURIComponent(clinicSlug)}/sessions/${shift.toUpperCase()}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: shift.toUpperCase(),
          id: raw.id,
          ...toPayload({
            startTime: raw.startTime.slice(0, 5),
            endTime: raw.endTime.slice(0, 5),
            maxAppointments: limitDraft,
            bookingOpensAt: toLocalDateTime(raw.bookingOpensAt),
          }),
        }),
      });
      setEditingLimit(false);
      setMessage({ tone: "success", text: `${shift} limit set to ${maxAppointments}.` });
      await sessions.reload();
    } catch (error) {
      setMessage({
        tone: "error",
        text: error instanceof Error ? error.message : `Unable to save the ${shift.toLowerCase()} session.`,
      });
    } finally {
      setBusy(null);
    }
  }

  function startEditing() {
    setLimitDraft(String(raw?.maxAppointments ?? ""));
    setMessage(null);
    setEditingLimit(true);
  }

  function stepLimit(delta: number) {
    const current = Number(limitDraft);
    const base = Number.isFinite(current) ? Math.trunc(current) : 0;
    setLimitDraft(String(Math.max(1, base + delta)));
  }

  const header = (
    <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
          <Icon name="sliders" className="h-[18px] w-[18px]" />
        </span>
        <div>
          <h2 className="text-base font-semibold text-slate-900">Booking controls</h2>
          <p className="text-sm text-slate-500">
            {shift} shift{availability ? ` · ${availability.timing}` : ""}
          </p>
        </div>
      </div>
      {availability && (
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${availabilityBadge[availability.status].className}`}
        >
          {availabilityBadge[availability.status].label}
        </span>
      )}
    </div>
  );

  // Loading, error-without-data and not-configured states.
  let body: React.ReactNode;
  if (sessions.loading) {
    body = (
      <div className="space-y-5 p-5" aria-busy="true">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-7 w-12 rounded-full" />
        </div>
        <Skeleton className="h-16 w-full" />
      </div>
    );
  } else if (!sessions.response && sessions.error) {
    body = (
      <div className="p-5">
        <Alert
          tone="error"
          title="Couldn't load booking controls"
          action={
            <Button size="sm" variant="secondary" icon="refresh" onClick={() => void sessions.reload()}>
              Retry
            </Button>
          }
        >
          {sessions.error}
        </Alert>
      </div>
    );
  } else if (!raw) {
    body = (
      <div className="flex flex-col items-start gap-3 p-5">
        <p className="text-sm text-slate-600">
          The {shift.toLowerCase()} session isn&apos;t set up yet, so patients can&apos;t book it.
        </p>
        <Link
          href="/dashboard/sessions"
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-cyan-700 px-4 text-sm font-semibold text-white shadow-sm hover:bg-cyan-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
        >
          Set up {shift.toLowerCase()} session
          <Icon name="arrowRight" className="h-4 w-4" />
        </Link>
      </div>
    );
  } else {
    const booked = raw.bookedCount;
    const max = raw.maxAppointments;
    const percent = max > 0 ? Math.min(100, Math.round((booked / max) * 100)) : 0;
    const barColor = percent >= 100 ? "bg-rose-500" : percent >= 80 ? "bg-amber-500" : "bg-cyan-600";
    const draftNumber = Number(limitDraft);
    const opensAt = raw.bookingOpensAt ? new Date(raw.bookingOpensAt) : null;

    const toggleHelp =
      rawStatus === "CLOSED"
        ? "Bookings are closed. Turn on to reopen."
        : rawStatus === "PAUSED"
          ? "Bookings are paused. Patients can't book this shift."
          : availability?.status === "full"
            ? "Limit reached. Raise the limit to accept more patients."
            : availability?.status === "opens-soon" && opensAt && !Number.isNaN(opensAt.getTime())
              ? `Online booking opens ${openTimeFormatter.format(opensAt)}.`
              : "Patients can book this shift online.";

    body = (
      <div className="divide-y divide-slate-100">
        <div className="grid @2xl:grid-cols-2 @2xl:divide-x @2xl:divide-slate-100">
          {/* Accepting bookings */}
          <div className="flex items-start justify-between gap-4 p-5">
            <div className="min-w-0">
              <p id={ids.toggle} className="text-sm font-medium text-slate-900">
                Accepting appointments
              </p>
              <p id={ids.toggleHelp} className="mt-1 text-sm text-slate-500">
                {toggleHelp}
              </p>
            </div>
            <Toggle
              checked={accepting}
              busy={busy === "status"}
              disabled={busy !== null}
              labelledBy={ids.toggle}
              describedBy={ids.toggleHelp}
              onChange={(next) => (next ? void setStatus("OPEN") : setConfirmStatus("PAUSED"))}
            />
          </div>

          {/* Daily limit */}
          <div className="border-t border-slate-100 p-5 @2xl:border-t-0">
            <div className="flex items-center justify-between gap-3">
              <p id={ids.limit} className="text-sm font-medium text-slate-900">
                Daily limit
              </p>
              {!editingLimit && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon="pencil"
                  onClick={startEditing}
                  disabled={busy !== null}
                  aria-label={`Edit ${shift.toLowerCase()} daily limit`}
                >
                  Edit
                </Button>
              )}
            </div>

            {editingLimit ? (
              <form onSubmit={saveLimit} className="mt-3" onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  setEditingLimit(false);
                }
              }}>
                <div className="flex items-center gap-2">
                  <div className="flex h-10 items-stretch overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm focus-within:border-cyan-600 focus-within:ring-2 focus-within:ring-cyan-100">
                    <button
                      type="button"
                      aria-label="Decrease limit"
                      onClick={() => stepLimit(-1)}
                      disabled={busy !== null}
                      className="px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-50"
                    >
                      <Icon name="minus" className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      required
                      autoFocus
                      value={limitDraft}
                      onChange={(event) => setLimitDraft(event.target.value)}
                      aria-labelledby={ids.limit}
                      aria-describedby={ids.limitHelp}
                      className="w-16 border-x border-slate-200 text-center text-sm font-semibold tabular-nums text-slate-900 outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                    <button
                      type="button"
                      aria-label="Increase limit"
                      onClick={() => stepLimit(1)}
                      disabled={busy !== null}
                      className="px-2.5 text-slate-500 hover:bg-slate-50 hover:text-slate-900 focus-visible:bg-slate-100 focus-visible:outline-none disabled:opacity-50"
                    >
                      <Icon name="plus" className="h-4 w-4" />
                    </button>
                  </div>
                  <Button type="submit" loading={busy === "limit"} disabled={busy !== null}>
                    Save
                  </Button>
                  <Button variant="ghost" onClick={() => setEditingLimit(false)} disabled={busy !== null}>
                    Cancel
                  </Button>
                </div>
                <p
                  id={ids.limitHelp}
                  className={`mt-2 text-xs ${
                    Number.isFinite(draftNumber) && draftNumber < booked ? "text-amber-700" : "text-slate-500"
                  }`}
                >
                  {Number.isFinite(draftNumber) && draftNumber < booked
                    ? `Lower than the ${booked} patients already booked.`
                    : `${booked} already booked for this shift.`}
                </p>
              </form>
            ) : (
              <>
                <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                  {max}
                  <span className="ml-1 text-sm font-normal text-slate-500">patients</span>
                </p>
                <div
                  role="progressbar"
                  aria-label={`${shift} bookings against the daily limit`}
                  aria-valuemin={0}
                  aria-valuemax={max}
                  aria-valuenow={Math.min(booked, max)}
                  aria-valuetext={`${booked} of ${max} booked`}
                  className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"
                >
                  <div className={`h-full rounded-full transition-[width] ${barColor}`} style={{ width: `${percent}%` }} />
                </div>
                <p className="mt-2 flex justify-between text-xs text-slate-500">
                  <span>{booked} booked</span>
                  <span>{Math.max(0, max - booked)} left</span>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <Link
            href="/dashboard/sessions"
            className="inline-flex items-center gap-1.5 rounded text-sm font-medium text-cyan-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
          >
            Edit hours & opening time
            <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
          {rawStatus !== "CLOSED" && (
            <Button
              size="sm"
              variant="ghost"
              icon="lock"
              onClick={() => setConfirmStatus("CLOSED")}
              disabled={busy !== null}
              className="text-rose-700 hover:bg-rose-50 hover:text-rose-800"
            >
              Close bookings
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <section
      aria-label={`${shift} booking controls`}
      className="@container flex flex-col rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
    >
      {header}
      {body}
      {(message || (sessions.error && sessions.response)) && (
        <div className="space-y-2 border-t border-slate-100 p-4">
          {message && <Alert tone={message.tone}>{message.text}</Alert>}
          {sessions.error && sessions.response && !message && (
            <p className="text-xs text-amber-700">Couldn&apos;t refresh. Showing the last known values.</p>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmStatus !== null}
        title={confirmStatus === "CLOSED" ? `Close ${shift.toLowerCase()} bookings?` : `Stop accepting ${shift.toLowerCase()} appointments?`}
        description={
          <>
            Patients won&apos;t be able to book the {shift.toLowerCase()} shift until you turn bookings back on.
          </>
        }
        confirmLabel={confirmStatus === "CLOSED" ? "Close bookings" : "Pause bookings"}
        busy={busy === "status"}
        onCancel={() => setConfirmStatus(null)}
        onConfirm={() => {
          const next = confirmStatus;
          setConfirmStatus(null);
          if (next) void setStatus(next);
        }}
      />
    </section>
  );
}
