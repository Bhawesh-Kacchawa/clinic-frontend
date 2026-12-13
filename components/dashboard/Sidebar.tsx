"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/components/dashboard/icons";

const navigation: { href: string; label: string; icon: IconName }[] = [
  { href: "/dashboard/queue", label: "Live queue", icon: "queue" },
  { href: "/dashboard/sessions", label: "Sessions", icon: "calendar" },
  { href: "/dashboard/patients", label: "Patient history", icon: "users" },
  { href: "/dashboard/patient-display", label: "Patient display", icon: "monitor" },
];

const itemBase =
  "group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600";

export function Sidebar({
  clinicName,
  showBookingLink,
  onOpenBookingLink,
  mobileOpen,
  onCloseMobile,
}: {
  clinicName: string | null;
  showBookingLink: boolean;
  onOpenBookingLink: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = usePathname();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Mobile drawer: Escape closes it, focus moves into it, and the page behind
  // does not scroll while it is open.
  useEffect(() => {
    if (!mobileOpen) return;
    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseMobile();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, onCloseMobile]);

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          tabIndex={-1}
          aria-label="Close navigation"
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
        />
      )}
      <aside
        id="dashboard-sidebar"
        aria-label="Sidebar"
        className={`${
          mobileOpen ? "visible translate-x-0 shadow-xl" : "invisible -translate-x-full"
        } fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-[transform,visibility] duration-200 ease-out motion-reduce:transition-none lg:visible lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:shadow-none`}
      >
        <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-5">
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cyan-700 text-white">
              <Icon name="tooth" className="h-5 w-5" />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-slate-900">
                {clinicName || "Clinic workspace"}
              </span>
              <span className="block text-xs text-slate-500">Staff dashboard</span>
            </span>
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close navigation"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav aria-label="Staff navigation" className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Menu
          </p>
          <ul className="space-y-1">
            {navigation.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onCloseMobile}
                    aria-current={active ? "page" : undefined}
                    className={`${itemBase} ${
                      active
                        ? "bg-cyan-50 text-cyan-800"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      name={item.icon}
                      className={`h-5 w-5 ${active ? "text-cyan-700" : "text-slate-400 group-hover:text-slate-600"}`}
                    />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          {showBookingLink && (
            <>
              <p className="mt-6 px-3 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Share
              </p>
              <button
                type="button"
                onClick={() => {
                  onCloseMobile();
                  onOpenBookingLink();
                }}
                className={`${itemBase} text-left text-slate-600 hover:bg-slate-50 hover:text-slate-900`}
              >
                <Icon name="qr" className="h-5 w-5 text-slate-400 group-hover:text-slate-600" />
                Booking link & QR
              </button>
            </>
          )}
        </nav>
      </aside>
    </>
  );
}
