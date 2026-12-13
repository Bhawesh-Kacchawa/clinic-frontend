import { Icon, type IconName } from "@/components/dashboard/icons";
import { Skeleton } from "@/components/dashboard/ui/Skeleton";

export type StatTone = "brand" | "blue" | "amber" | "green" | "slate";

const toneStyles: Record<StatTone, string> = {
  brand: "bg-cyan-50 text-cyan-700 ring-cyan-100",
  blue: "bg-sky-50 text-sky-700 ring-sky-100",
  amber: "bg-amber-50 text-amber-700 ring-amber-100",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  slate: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function StatCard({
  label,
  value,
  icon,
  tone = "brand",
  hint,
  loading = false,
  highlight = false,
}: {
  label: string;
  value: React.ReactNode;
  icon: IconName;
  tone?: StatTone;
  hint?: React.ReactNode;
  loading?: boolean;
  /** Draws a teal outline, used for the live "current token" card. */
  highlight?: boolean;
}) {
  return (
    <article
      aria-busy={loading || undefined}
      className={`flex min-w-0 flex-col gap-3 rounded-xl border bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] sm:p-5 ${
        highlight ? "border-cyan-200 ring-1 ring-cyan-100" : "border-slate-200"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="truncate text-sm font-medium text-slate-500">{label}</h3>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset ${toneStyles[tone]}`}
        >
          <Icon name={icon} className="h-[18px] w-[18px]" />
        </span>
      </div>
      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-16" />
          <Skeleton className="h-3 w-24" />
        </div>
      ) : (
        <div className="min-w-0">
          <p className="truncate text-2xl font-semibold tabular-nums tracking-tight text-slate-900 sm:text-3xl">
            {value}
          </p>
          {hint && <p className="mt-1 truncate text-xs text-slate-500">{hint}</p>}
        </div>
      )}
    </article>
  );
}
