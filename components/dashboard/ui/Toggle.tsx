import { Spinner } from "@/components/dashboard/ui/Button";

/**
 * An accessible on/off switch (role="switch"). Pass labelledBy and
 * describedBy ids so screen readers read the visible label and help text.
 */
export function Toggle({
  checked,
  onChange,
  disabled = false,
  busy = false,
  labelledBy,
  describedBy,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  busy?: boolean;
  labelledBy: string;
  describedBy?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-busy={busy || undefined}
      disabled={disabled || busy}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        checked ? "bg-emerald-500" : "bg-slate-300"
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm transition-transform motion-reduce:transition-none ${
          checked ? "translate-x-6 text-emerald-600" : "translate-x-1 text-slate-400"
        }`}
      >
        {busy && <Spinner className="h-3.5 w-3.5" />}
      </span>
    </button>
  );
}
