import { Icon, type IconName } from "@/components/dashboard/icons";

type Tone = "error" | "success" | "warning" | "info";

const tones: Record<Tone, { box: string; icon: IconName; iconColor: string }> = {
  error: { box: "border-rose-200 bg-rose-50 text-rose-800", icon: "alert", iconColor: "text-rose-600" },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: "checkCircle", iconColor: "text-emerald-600" },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900", icon: "alert", iconColor: "text-amber-600" },
  info: { box: "border-sky-200 bg-sky-50 text-sky-800", icon: "info", iconColor: "text-sky-600" },
};

/**
 * An inline message. Errors are announced with role="alert"; the other tones
 * use role="status" so screen readers announce them politely.
 */
export function Alert({
  tone,
  title,
  children,
  action,
  className = "",
}: {
  tone: Tone;
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  const style = tones[tone];
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${style.box} ${className}`}
    >
      <Icon name={style.icon} className={`mt-0.5 h-5 w-5 ${style.iconColor}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <div className={title ? "mt-0.5" : undefined}>{children}</div>
      </div>
      {action}
    </div>
  );
}
