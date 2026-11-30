"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navigation = [
  {
    href: "/dashboard/sessions",
    label: "Sessions",
    icon: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  },
  {
    href: "/dashboard/queue",
    label: "Live queue",
    icon: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  },
  {
    href: "/dashboard/patients",
    label: "Patient history",
    icon: "M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  },
  {
    href: "/dashboard/patient-display",
    label: "Patient display",
    icon: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 22h8M12 18v4",
  },
];

// const settingsNavigation = {
//   href: "/dashboard/settings",
//   label: "Settings",
//   icon: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-1.7 2.94-.08-.02a1.7 1.7 0 0 0-1.77.34l-.06.06h-3.4l-.05-.08a1.7 1.7 0 0 0-1.48-.86 1.7 1.7 0 0 0-.88.25l-.07.04-2.94-1.7.02-.08a1.7 1.7 0 0 0-.34-1.77l-.06-.06v-3.4l.08-.05a1.7 1.7 0 0 0 .61-2.36l-.04-.07 1.7-2.94.08.02a1.7 1.7 0 0 0 1.77-.34l.06-.06h3.4l.05.08a1.7 1.7 0 0 0 2.36.61l.07-.04 2.94 1.7-.02.08a1.7 1.7 0 0 0 .34 1.77l.06.06v3.4l-.08.05a1.7 1.7 0 0 0-.97 1.48Z",
// };

export function DashboardNav({ role }: { role: string | null }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navigationItems =
    role === "DOCTOR"
      ? [navigation[0], /*settingsNavigation,*/ ...navigation.slice(1)]
      : navigation;

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (pathname === "/dashboard/patient-display/screen") return null;

  return (
    <>
    <header className="flex min-h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 sm:hidden">
      <button type="button" aria-label="Open navigation" aria-expanded={open} aria-controls="dashboard-sidebar" title="Open navigation" onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="h-5 w-5">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>
      <span className="text-base font-semibold text-slate-900">Clinic workspace <span className="font-normal text-slate-500">/ Staff</span></span>
    </header>
    {open && <button type="button" aria-label="Close navigation" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-slate-900/40 sm:hidden" />}
    <aside id="dashboard-sidebar" className={`${open ? "flex" : "hidden"} fixed inset-y-0 left-0 z-50 h-screen w-56 shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white sm:sticky sm:top-0 sm:flex`}>
      <Link href="/dashboard" onClick={() => setOpen(false)} className="flex min-h-16 items-center px-5 text-base font-semibold tracking-tight text-slate-900">
        Clinic workspace <span className="ml-1 font-normal text-slate-500">/ Staff</span>
      </Link>
      <nav aria-label="Staff navigation" className="flex flex-col gap-1 px-3">
        {navigationItems.map((item) => {
          const active = pathname === item.href;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              aria-current={active ? "page" : undefined}
              title={item.label}
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 transition focus:outline-none ${
                active
                  ? "bg-cyan-100 text-cyan-800"
                  : "text-slate-600 hover:bg-slate-100 hover:text-cyan-800"
              }`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0">
                <path d={item.icon} />
              </svg>
              <span className="whitespace-nowrap text-sm font-semibold">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
    </>
  );
}
