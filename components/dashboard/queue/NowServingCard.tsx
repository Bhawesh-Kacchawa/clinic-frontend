import { Icon } from "@/components/dashboard/icons";
import { Button } from "@/components/dashboard/ui/Button";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";
import type { SessionName } from "@/types/sessions";

type QueuePatient = {
  token: string | number;
  name: string;
  phone?: string;
};

export function NowServingCard({
  shift,
  serving,
  nextWaiting,
  waitingCount,
  loading,
  busyAction,
  onCallNext,
  onUndo,
  onAddWalkIn,
}: {
  shift: SessionName;
  serving: QueuePatient | null;
  /** First waiting patient in token order, shown as a preview only. */
  nextWaiting: QueuePatient | null;
  waitingCount: number;
  loading: boolean;
  /** Key of the queue action in progress, or null when idle. */
  busyAction: string | null;
  onCallNext: () => void;
  onUndo: () => void;
  onAddWalkIn: () => void;
}) {
  const busy = busyAction !== null;

  return (
    <section
      aria-labelledby="now-serving-heading"
      className="@container overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-col gap-6 p-5 @md:p-6 @2xl:flex-row @2xl:items-center">
        <div className="flex items-center gap-5 @2xl:flex-1">
          {/* Token block */}
          <div
            className={`flex h-28 w-28 shrink-0 flex-col items-center justify-center rounded-2xl @md:h-32 @md:w-32 ${
              serving
                ? "bg-gradient-to-br from-cyan-600 to-cyan-800 text-white shadow-md shadow-cyan-900/15"
                : "border-2 border-dashed border-slate-200 bg-slate-50 text-slate-400"
            }`}
          >
            <span className={`text-[11px] font-semibold uppercase tracking-[0.18em] ${serving ? "text-cyan-100" : ""}`}>
              Token
            </span>
            {loading ? (
              <Skeleton className="mt-2 h-10 w-14 bg-slate-200" />
            ) : (
              <span
                aria-live="polite"
                className="mt-1 text-5xl font-bold tabular-nums leading-none @md:text-6xl"
              >
                {serving ? serving.token : "—"}
              </span>
            )}
          </div>

          {/* Patient details */}
          <div className="min-w-0">
            <h2
              id="now-serving-heading"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                {serving && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:animate-none" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${serving ? "bg-emerald-500" : "bg-slate-300"}`}
                />
              </span>
              Now serving · {shift} shift
            </h2>
            {loading ? (
              <div className="mt-3 space-y-2">
                <Skeleton className="h-6 w-44" />
                <Skeleton className="h-4 w-28" />
              </div>
            ) : serving ? (
              <>
                <p className="mt-2 truncate text-xl font-semibold text-slate-900 @md:text-2xl">
                  {serving.name}
                </p>
                {serving.phone && (
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                    <Icon name="phone" className="h-4 w-4" />
                    <a
                      href={`tel:${serving.phone}`}
                      className="rounded hover:text-cyan-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                    >
                      {serving.phone}
                    </a>
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="mt-2 text-lg font-semibold text-slate-700">No one is being served</p>
                <p className="mt-1 text-sm text-slate-500">
                  Press <span className="font-medium text-slate-700">Call next</span> to call the first patient.
                </p>
              </>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2 @md:flex-row @md:items-center @2xl:flex-col @2xl:items-stretch @4xl:flex-row @4xl:items-center">
          <Button
            size="lg"
            icon="megaphone"
            loading={busyAction === "call-next"}
            disabled={busy}
            onClick={onCallNext}
            className="w-full @md:w-auto @2xl:w-full @4xl:w-auto"
          >
            {busyAction === "call-next" ? "Calling…" : "Call next"}
          </Button>
          <div className="grid grid-cols-2 gap-2 @md:flex">
            <Button
              variant="secondary"
              icon="undo"
              loading={busyAction === "undo"}
              disabled={busy}
              onClick={onUndo}
              aria-label="Undo the last queue action"
              className="@md:flex-1 @4xl:flex-none"
            >
              {busyAction === "undo" ? "Undoing…" : "Undo"}
            </Button>
            <Button
              variant="secondary"
              icon="userPlus"
              disabled={busy}
              onClick={onAddWalkIn}
              className="@md:flex-1 @4xl:flex-none"
            >
              Add walk-in
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-slate-100 bg-slate-50/70 px-5 py-3 text-sm @md:px-6">
        {loading ? (
          <Skeleton className="h-4 w-48" />
        ) : nextWaiting ? (
          <p className="flex min-w-0 items-center gap-2 text-slate-600">
            <span className="text-slate-500">Next waiting</span>
            <Icon name="arrowRight" className="h-4 w-4 text-slate-400" />
            <span className="font-semibold tabular-nums text-slate-900">#{nextWaiting.token}</span>
            <span className="truncate">{nextWaiting.name}</span>
          </p>
        ) : (
          <p className="text-slate-500">Nobody else is waiting in this shift.</p>
        )}
        {!loading && (
          <p className="text-slate-500">
            <span className="font-semibold tabular-nums text-slate-700">{waitingCount}</span> waiting
          </p>
        )}
      </div>
    </section>
  );
}
