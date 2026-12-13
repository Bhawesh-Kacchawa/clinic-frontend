/** Queue statuses the backend sends, normalised (NOSHOW becomes NO_SHOW). */
export type QueueStatus =
  | "WAITING"
  | "SERVING"
  | "SKIPPED"
  | "DONE"
  | "NO_SHOW"
  | "CANCELLED";

const config: Record<QueueStatus, { label: string; badge: string; dot: string }> = {
  WAITING: { label: "Waiting", badge: "bg-sky-50 text-sky-700 ring-sky-600/20", dot: "bg-sky-500" },
  SERVING: { label: "In progress", badge: "bg-cyan-600 text-white ring-cyan-700", dot: "bg-white" },
  SKIPPED: { label: "Skipped", badge: "bg-amber-50 text-amber-800 ring-amber-600/25", dot: "bg-amber-500" },
  DONE: { label: "Done", badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20", dot: "bg-emerald-500" },
  NO_SHOW: { label: "No-show", badge: "bg-rose-50 text-rose-700 ring-rose-600/20", dot: "bg-rose-500" },
  CANCELLED: { label: "Cancelled", badge: "bg-slate-50 text-slate-500 ring-slate-500/20 line-through", dot: "bg-slate-400" },
};

/** Maps a raw status key to a known status, or null for unknown values. */
export function toQueueStatus(key: string): QueueStatus | null {
  if (key === "NOSHOW") return "NO_SHOW";
  return key in config ? (key as QueueStatus) : null;
}

export function statusLabel(status: QueueStatus): string {
  return config[status].label;
}

export function StatusBadge({ status }: { status: string }) {
  const known = toQueueStatus(status);
  const style = known
    ? config[known]
    : { label: status.replace(/_/g, " ").toLowerCase(), badge: "bg-slate-100 text-slate-700 ring-slate-500/20", dot: "bg-slate-400" };

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium capitalize ring-1 ring-inset ${style.badge}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
