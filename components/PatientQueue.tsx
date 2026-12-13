"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/dashboard/icons";
import { Alert } from "@/components/dashboard/ui/Alert";
import { EmptyState } from "@/components/dashboard/ui/EmptyState";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import { StatusBadge } from "@/components/dashboard/ui/StatusBadge";
import type { PatientQueueEntry } from "@/lib/patient-queue";

function compareTokens(a: PatientQueueEntry, b: PatientQueueEntry): number {
  return String(a.token ?? "").localeCompare(String(b.token ?? ""), undefined, {
    numeric: true,
  });
}

export function PatientQueue({ followServing = false }: { followServing?: boolean }) {
  const [bookings, setBookings] = useState<PatientQueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState("ALL");
  const queueContainers = useRef(new Map<string, HTMLDivElement>());

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const controller = new AbortController();

    async function refresh() {
      try {
        const response = await fetch("/api/patient-display/queue", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(
            response.status === 401 || response.status === 403
              ? "Staff sign-in is required to keep this display updated."
              : "Unable to refresh the queue.",
          );
        }
        const data: PatientQueueEntry[] = await response.json();
        if (active) {
          setBookings(data);
          setError(null);
        }
      } catch (error) {
        if (active) {
          setError(error instanceof Error ? error.message : "Unable to refresh the queue.");
        }
      } finally {
        if (active) {
          setLoading(false);
          timer = setTimeout(refresh, 10_000);
        }
      }
    }

    void refresh();
    return () => {
      active = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  const groups = useMemo(() => {
    const sessions = ["MORNING", "EVENING"];
    if (bookings.some((booking) => !sessions.includes(booking.session))) {
      sessions.push("OTHER");
    }
    return sessions.filter((session) =>
      !followServing || selectedSession === "ALL" || session === selectedSession,
    ).map((session) => ({
      session,
      bookings: bookings
        .filter((booking) =>
          session === "OTHER"
            ? !["MORNING", "EVENING"].includes(booking.session)
            : booking.session === session,
        )
        .sort(compareTokens),
    }));
  }, [bookings, followServing, selectedSession]);

  useEffect(() => {
    if (!followServing || loading) return;

    for (const container of queueContainers.current.values()) {
      const row = container.querySelector<HTMLTableRowElement>('tr[data-serving="true"]');
      if (!row) continue;

      const containerRect = container.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const headerHeight = container.querySelector("thead")?.getBoundingClientRect().height ?? 0;
      if (rowRect.top < containerRect.top + headerHeight || rowRect.bottom > containerRect.bottom) {
        container.scrollTop += rowRect.top - containerRect.top - headerHeight;
      }
    }
  }, [followServing, groups, loading]);

  const sessionFilters = [
    { value: "ALL", label: "All sessions" },
    { value: "MORNING", label: "Morning" },
    { value: "EVENING", label: "Evening" },
  ];

  return (
    <div className={followServing ? "flex flex-col gap-5 lg:min-h-0 lg:flex-1" : "mt-6 space-y-5"}>
      {(followServing || error) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {followServing && (
            <div role="group" aria-label="Show session" className="inline-flex rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
              {sessionFilters.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={selectedSession === value}
                  onClick={() => setSelectedSession(value)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                    selectedSession === value ? "bg-cyan-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          {error && (
            <Alert tone="warning" className={followServing ? "flex-1" : "w-full"}>
              {error} Displayed information may be out of date. Retrying automatically.
            </Alert>
          )}
        </div>
      )}

      {loading ? (
        <div className={`grid gap-6 ${followServing ? "lg:min-h-0 lg:flex-1" : ""} lg:grid-cols-2`} aria-busy="true">
          {[0, 1].map((index) => (
            <div key={index} className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-32 w-full rounded-2xl" />
              {[0, 1, 2, 3].map((row) => (
                <Skeleton key={row} className="h-10 w-full" />
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div
          className={`grid gap-6 ${groups.length > 1 ? "lg:grid-cols-2" : ""} ${
            followServing ? "lg:min-h-0 lg:flex-1 lg:grid-rows-[minmax(0,1fr)]" : ""
          }`}
        >
          {groups.map(({ session, bookings: sessionBookings }) => {
            const serving = sessionBookings.find((booking) => booking.status === "SERVING");
            const waiting = sessionBookings.filter((booking) => booking.status === "WAITING").length;
            const sessionTitle = session === "OTHER" ? "Other session" : `${session.charAt(0)}${session.slice(1).toLowerCase()} session`;
            return (
              <section
                key={session}
                aria-label={sessionTitle}
                className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
              >
                {/* Now serving */}
                <div className={`bg-gradient-to-br from-cyan-700 to-cyan-900 text-white ${followServing ? "p-6 xl:p-8" : "p-5 sm:p-6"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className={`font-semibold uppercase tracking-[0.18em] text-cyan-100 ${followServing ? "text-sm xl:text-base" : "text-xs"}`}>
                      {sessionTitle}
                    </h2>
                    <span className={`rounded-full bg-white/15 px-3 py-1 font-medium text-white ring-1 ring-inset ring-white/20 ${followServing ? "text-sm xl:text-base" : "text-xs"}`}>
                      {waiting} waiting
                    </span>
                  </div>
                  <div aria-live="polite" className={`flex items-end gap-5 ${followServing ? "mt-5" : "mt-4"}`}>
                    <div className="shrink-0">
                      <p className={`font-medium text-cyan-100 ${followServing ? "text-base xl:text-lg" : "text-sm"}`}>Now serving</p>
                      <p
                        className={`font-bold tabular-nums leading-none tracking-tight ${
                          followServing ? "mt-2 text-7xl xl:text-8xl 2xl:text-9xl" : "mt-1 text-5xl"
                        }`}
                      >
                        {serving?.token != null ? serving.token : "—"}
                      </p>
                    </div>
                    <p
                      className={`min-w-0 pb-1 font-semibold ${
                        serving ? "text-white" : "text-cyan-100/80"
                      } ${followServing ? "text-2xl xl:text-4xl" : "text-lg sm:text-xl"}`}
                    >
                      {serving ? serving.patientName : "Please wait to be called"}
                    </p>
                  </div>
                </div>

                {/* Queue */}
                <div
                  ref={(element) => {
                    if (element) queueContainers.current.set(session, element);
                    else queueContainers.current.delete(session);
                  }}
                  className={followServing ? "max-h-[60vh] min-h-0 flex-1 overflow-auto lg:max-h-none" : "overflow-x-auto"}
                >
                  {sessionBookings.length === 0 ? (
                    <EmptyState title="No patients in this session yet" />
                  ) : (
                    <table className={`w-full text-left ${followServing ? "text-base xl:text-lg" : "min-w-[440px] text-sm"}`}>
                      <thead className={`${followServing ? "sticky top-0 z-10" : ""} bg-slate-50 text-xs font-medium uppercase tracking-wide text-slate-500 ${followServing ? "xl:text-sm" : ""}`}>
                        <tr>
                          <th scope="col" className="px-5 py-3 font-medium">Token</th>
                          <th scope="col" className="px-5 py-3 font-medium">Patient</th>
                          <th scope="col" className="px-5 py-3 font-medium">Phone</th>
                          <th scope="col" className="px-5 py-3 text-right font-medium">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sessionBookings.map((booking, index) => {
                          const isServing = booking.status === "SERVING";
                          return (
                            <tr
                              key={index}
                              data-serving={isServing || undefined}
                              className={isServing ? "bg-cyan-50 shadow-[inset_4px_0_0_var(--color-cyan-600)]" : undefined}
                            >
                              <td className={`px-5 font-bold tabular-nums ${followServing ? "py-4 text-xl xl:text-2xl" : "py-3.5 text-base"} ${isServing ? "text-cyan-800" : "text-slate-900"}`}>
                                {booking.token != null ? booking.token : "—"}
                              </td>
                              <td className={`px-5 font-medium ${followServing ? "py-4" : "py-3.5"} ${isServing ? "text-cyan-900" : "text-slate-900"}`}>
                                {booking.patientName}
                              </td>
                              <td className={`whitespace-nowrap px-5 tabular-nums text-slate-500 ${followServing ? "py-4" : "py-3.5"}`}>
                                {booking.phone}
                              </td>
                              <td className={`px-5 text-right ${followServing ? "py-4" : "py-3.5"}`}>
                                {isServing ? (
                                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-cyan-700 px-3 py-1 text-xs font-semibold text-white xl:text-sm">
                                    <span aria-hidden="true" className="h-1.5 w-1.5 animate-pulse rounded-full bg-white motion-reduce:animate-none" />
                                    Now serving
                                  </span>
                                ) : (
                                  <StatusBadge status={booking.status} />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}
      <p className="flex items-center justify-end gap-1.5 text-xs text-slate-500">
        <Icon name="refresh" className="h-3.5 w-3.5" />
        This view refreshes automatically every 10 seconds.
      </p>
    </div>
  );
}
