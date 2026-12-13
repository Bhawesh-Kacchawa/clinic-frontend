"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/dashboard/icons";
import { ProfileMenu } from "@/components/dashboard/ProfileMenu";
import { ShiftSwitch } from "@/components/dashboard/ShiftSwitch";

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  weekday: "long",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Today's date in the clinic's timezone, rendered on the client only. */
function useClinicDate(): string | null {
  const [today, setToday] = useState<string | null>(null);
  useEffect(() => {
    const update = () => setToday(dateFormatter.format(new Date()));
    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return today;
}

export function TopBar({
  clinicName,
  name,
  email,
  role,
  showShift,
  navOpen,
  onOpenNav,
}: {
  clinicName: string | null;
  name: string | null;
  email: string | null;
  role: string | null;
  showShift: boolean;
  navOpen: boolean;
  onOpenNav: () => void;
}) {
  const today = useClinicDate();

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={navOpen}
          aria-controls="dashboard-sidebar"
          onClick={onOpenNav}
          className="-ml-1 rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 lg:hidden"
        >
          <Icon name="menu" />
        </button>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
            {clinicName || "Clinic workspace"}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <Icon name="calendar" className="h-3.5 w-3.5" />
            {/* Reserve the line height before the date is known to avoid layout shift. */}
            <span>{today ?? " "}</span>
          </p>
        </div>

        {showShift && <ShiftSwitch className="hidden sm:inline-flex" />}

        <ProfileMenu name={name} email={email} role={role} />
      </div>

      {showShift && (
        <div className="border-t border-slate-100 px-4 py-2 sm:hidden">
          <ShiftSwitch className="w-full [&>label]:flex-1 [&>label]:text-center" />
        </div>
      )}
    </header>
  );
}
