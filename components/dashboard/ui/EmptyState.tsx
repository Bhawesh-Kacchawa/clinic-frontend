import { Icon, type IconName } from "@/components/dashboard/icons";

export function EmptyState({
  icon = "inbox",
  title,
  description,
  action,
  tone = "neutral",
}: {
  icon?: IconName;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  tone?: "neutral" | "error";
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-full ${
          tone === "error" ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-400"
        }`}
      >
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-sm font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
