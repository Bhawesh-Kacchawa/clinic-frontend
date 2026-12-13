"use client";

import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/dashboard/icons";
import { ActionMenu, type ActionMenuItem } from "@/components/dashboard/ui/ActionMenu";
import { Button } from "@/components/dashboard/ui/Button";
import { ConfirmDialog } from "@/components/dashboard/ui/ConfirmDialog";
import { EmptyState } from "@/components/dashboard/ui/EmptyState";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import {
  StatusBadge,
  statusLabel,
  toQueueStatus,
  type QueueStatus,
} from "@/components/dashboard/ui/StatusBadge";
import type { SessionName } from "@/types/sessions";

/** One queue entry, already shaped for display by the parent. */
export type AppointmentRow = {
  /** Stable key; also the busy-action key the parent uses for this row. */
  key: string;
  bookingId?: string;
  token: string | number;
  name: string;
  phone?: string;
  address?: string | null;
  addressShort?: string;
  /** Normalised status key, e.g. WAITING, SERVING, NO_SHOW. */
  status: string;
};

type Filter = "ALL" | QueueStatus;

const filterOrder: Filter[] = ["ALL", "WAITING", "SERVING", "SKIPPED", "DONE", "NO_SHOW", "CANCELLED"];

const SKELETON_ROWS = 5;

export function AppointmentTable({
  rows,
  shift,
  loading,
  error,
  busyAction,
  onCall,
  onSkip,
  onArrived,
  onNoShow,
  onAddWalkIn,
  onRetry,
}: {
  rows: AppointmentRow[];
  shift: SessionName;
  loading: boolean;
  /** Last refresh error; shown in place of the list only when nothing has loaded. */
  error: string | null;
  busyAction: string | null;
  onCall: (row: AppointmentRow) => void;
  onSkip: (row: AppointmentRow) => void;
  onArrived: (row: AppointmentRow) => void;
  /** Called after the user confirms in the dialog. */
  onNoShow: (row: AppointmentRow) => void;
  onAddWalkIn: () => void;
  onRetry: () => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("ALL");
  const [noShowRow, setNoShowRow] = useState<AppointmentRow | null>(null);
  const searchId = useId();

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      ALL: rows.length, WAITING: 0, SERVING: 0, SKIPPED: 0, DONE: 0, NO_SHOW: 0, CANCELLED: 0,
    };
    for (const row of rows) {
      const status = toQueueStatus(row.status);
      if (status) result[status] += 1;
    }
    return result;
  }, [rows]);

  const visibleRows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter !== "ALL" && toQueueStatus(row.status) !== filter) return false;
      if (!needle) return true;
      return (
        row.name.toLowerCase().includes(needle) ||
        String(row.token).toLowerCase().includes(needle) ||
        (row.phone ?? "").replace(/\s+/g, "").includes(needle.replace(/\s+/g, ""))
      );
    });
  }, [rows, filter, query]);

  const filtersActive = filter !== "ALL" || query.trim() !== "";
  const clearFilters = () => {
    setFilter("ALL");
    setQuery("");
  };

  function rowActions(row: AppointmentRow) {
    const disabled = busyAction !== null || !row.bookingId;
    const skipped = toQueueStatus(row.status) === "SKIPPED";
    const items: ActionMenuItem[] = [
      { label: "Skip (not here)", icon: "skip", onSelect: () => onSkip(row) },
      {
        label: skipped ? "Arrived · back to queue" : "Arrived · call now",
        icon: "userCheck",
        onSelect: () => onArrived(row),
      },
      { label: "Mark no-show…", icon: "ban", tone: "danger", onSelect: () => setNoShowRow(row) },
    ];
    return (
      <div className="flex items-center justify-end gap-1">
        <Button
          size="sm"
          variant="secondary"
          icon="megaphone"
          loading={busyAction === row.key}
          disabled={disabled}
          onClick={() => onCall(row)}
          aria-label={`Call token ${row.token}, ${row.name}`}
          title={!row.bookingId ? "This booking has no ID and cannot be updated" : undefined}
        >
          Call
        </Button>
        <ActionMenu label={`More actions for token ${row.token}`} items={items} disabled={disabled} />
      </div>
    );
  }

  const showError = !loading && error !== null && rows.length === 0;
  const showEmpty = !loading && !showError && rows.length === 0;
  const showNoMatch = !loading && rows.length > 0 && visibleRows.length === 0;

  return (
    <section
      aria-labelledby="appointments-heading"
      className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
    >
      {/* Header: title, search, filters */}
      <div className="space-y-4 border-b border-slate-100 p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="appointments-heading" className="text-base font-semibold text-slate-900">
              Appointments
            </h2>
            <p className="text-sm text-slate-500">{shift} shift · in token order</p>
          </div>
          <div className="relative w-full sm:w-72">
            <label htmlFor={searchId} className="sr-only">
              Search by name, token or phone
            </label>
            <Icon
              name="search"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, token or phone"
              autoComplete="off"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-9 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 [&::-webkit-search-cancel-button]:hidden"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
              >
                <Icon name="close" className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        <div
          role="group"
          aria-label="Filter by status"
          className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none]"
        >
          {filterOrder
            .filter((value) => value !== "CANCELLED" || counts.CANCELLED > 0 || filter === "CANCELLED")
            .map((value) => {
              const active = filter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(value)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                    active
                      ? "border-cyan-700 bg-cyan-700 text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {value === "ALL" ? "All" : statusLabel(value)}
                  <span
                    className={`rounded-full px-1.5 text-xs tabular-nums ${
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {counts[value]}
                  </span>
                </button>
              );
            })}
        </div>
      </div>

      {/* Body */}
      {showError ? (
        <EmptyState
          tone="error"
          icon="alert"
          title="Couldn't load the queue"
          description={error}
          action={
            <Button variant="secondary" icon="refresh" onClick={onRetry}>
              Try again
            </Button>
          }
        />
      ) : showEmpty ? (
        <EmptyState
          title={`No patients in the ${shift.toLowerCase()} queue yet`}
          description="Bookings will appear here automatically. You can also add a walk-in."
          action={
            <Button variant="secondary" icon="userPlus" onClick={onAddWalkIn} disabled={busyAction !== null}>
              Add walk-in
            </Button>
          }
        />
      ) : showNoMatch ? (
        <EmptyState
          icon="search"
          title="No matching patients"
          description="Try a different name, token or phone number, or clear the filters."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          }
        />
      ) : (
        <>
          {/* Table: tablet and desktop */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                {shift} shift appointments{filtersActive ? ", filtered" : ""}
              </caption>
              <thead className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="w-20 px-5 py-3 font-medium">Token</th>
                  <th scope="col" className="px-5 py-3 font-medium">Patient</th>
                  <th scope="col" className="hidden px-5 py-3 font-medium lg:table-cell">Address</th>
                  <th scope="col" className="px-5 py-3 font-medium">Status</th>
                  <th scope="col" className="px-5 py-3 text-right font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading
                  ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                      <tr key={index}>
                        <td className="px-5 py-4"><Skeleton className="h-5 w-8" /></td>
                        <td className="px-5 py-4">
                          <Skeleton className="h-4 w-36" />
                          <Skeleton className="mt-2 h-3 w-24" />
                        </td>
                        <td className="hidden px-5 py-4 lg:table-cell"><Skeleton className="h-4 w-40" /></td>
                        <td className="px-5 py-4"><Skeleton className="h-6 w-20 rounded-full" /></td>
                        <td className="px-5 py-4"><Skeleton className="ml-auto h-8 w-24" /></td>
                      </tr>
                    ))
                  : visibleRows.map((row) => {
                      const serving = toQueueStatus(row.status) === "SERVING";
                      const finished = ["DONE", "NO_SHOW", "CANCELLED"].includes(toQueueStatus(row.status) ?? "");
                      return (
                        <tr
                          key={row.key}
                          aria-current={serving ? "true" : undefined}
                          className={`transition-colors ${
                            serving
                              ? "bg-cyan-50/60 shadow-[inset_3px_0_0_var(--color-cyan-600)]"
                              : "hover:bg-slate-50/70"
                          }`}
                        >
                          <td className="px-5 py-3.5">
                            <span className="text-base font-semibold tabular-nums text-slate-900">
                              {row.token}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <p className={`font-medium ${finished ? "text-slate-500" : "text-slate-900"}`}>
                              {row.name}
                            </p>
                            {row.phone ? (
                              <a
                                href={`tel:${row.phone}`}
                                className="mt-0.5 inline-block rounded text-xs text-slate-500 hover:text-cyan-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                              >
                                {row.phone}
                              </a>
                            ) : (
                              <p className="mt-0.5 text-xs text-slate-400">No phone</p>
                            )}
                          </td>
                          <td
                            className="hidden max-w-xs px-5 py-3.5 text-slate-500 lg:table-cell"
                            title={row.address || undefined}
                          >
                            {row.addressShort || "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <StatusBadge status={row.status} />
                          </td>
                          <td className="px-5 py-3.5">{rowActions(row)}</td>
                        </tr>
                      );
                    })}
              </tbody>
            </table>
          </div>

          {/* Card list: phones */}
          <ul className="divide-y divide-slate-100 md:hidden" aria-label={`${shift} shift appointments`}>
            {loading
              ? Array.from({ length: SKELETON_ROWS }, (_, index) => (
                  <li key={index} className="flex items-center gap-3 p-4">
                    <Skeleton className="h-11 w-11 rounded-lg" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-8 w-16" />
                  </li>
                ))
              : visibleRows.map((row) => {
                  const serving = toQueueStatus(row.status) === "SERVING";
                  return (
                    <li
                      key={row.key}
                      aria-current={serving ? "true" : undefined}
                      className={`flex gap-3 p-4 ${serving ? "bg-cyan-50/60 shadow-[inset_3px_0_0_var(--color-cyan-600)]" : ""}`}
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-base font-semibold tabular-nums ${
                          serving ? "bg-cyan-700 text-white" : "bg-slate-100 text-slate-800"
                        }`}
                        aria-label={`Token ${row.token}`}
                      >
                        {row.token}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-medium text-slate-900">{row.name}</p>
                          <StatusBadge status={row.status} />
                        </div>
                        {row.phone && (
                          <a href={`tel:${row.phone}`} className="mt-0.5 block text-xs text-slate-500 hover:text-cyan-800">
                            {row.phone}
                          </a>
                        )}
                        {row.addressShort && (
                          <p className="mt-0.5 truncate text-xs text-slate-400" title={row.address || undefined}>
                            {row.addressShort}
                          </p>
                        )}
                        <div className="mt-3">{rowActions(row)}</div>
                      </div>
                    </li>
                  );
                })}
          </ul>
        </>
      )}

      {/* Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
        <p aria-live="polite">
          {loading
            ? "Loading queue…"
            : filtersActive
              ? `Showing ${visibleRows.length} of ${rows.length} patients`
              : `${rows.length} ${rows.length === 1 ? "patient" : "patients"}`}
        </p>
        <p className="flex items-center gap-1.5">
          <Icon name="refresh" className="h-3.5 w-3.5" />
          Refreshes automatically every 10 seconds
        </p>
      </div>

      <ConfirmDialog
        open={noShowRow !== null}
        title={noShowRow ? `Mark token ${noShowRow.token} as no-show?` : ""}
        description={
          noShowRow ? (
            <>
              <span className="font-medium text-slate-900">{noShowRow.name}</span> will be marked as not
              attending this shift.
            </>
          ) : null
        }
        confirmLabel="Mark no-show"
        onCancel={() => setNoShowRow(null)}
        onConfirm={() => {
          const row = noShowRow;
          setNoShowRow(null);
          if (row) onNoShow(row);
        }}
      />
    </section>
  );
}
