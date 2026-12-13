"use client";

import { usePathname } from "next/navigation";
import { useCallback, useState } from "react";
import { BookingLinkDialog } from "@/components/BookingLinkDialog";
import { ShiftProvider } from "@/components/dashboard/ShiftContext";
import { Sidebar } from "@/components/dashboard/Sidebar";
import { TopBar } from "@/components/dashboard/TopBar";

// The waiting-room screen is shown full screen on a TV, without dashboard chrome.
const CHROMELESS_ROUTES = ["/dashboard/patient-display/screen"];
// Pages that react to the selected shift; the shift picker is shown only there.
const SHIFT_ROUTES = ["/dashboard/queue"];

export function DashboardShell({
  role,
  name,
  email,
  clinicSlug,
  clinicName,
  banner,
  children,
}: {
  role: string | null;
  name: string | null;
  email: string | null;
  clinicSlug: string | null;
  clinicName: string | null;
  banner?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [bookingOpen, setBookingOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);

  if (CHROMELESS_ROUTES.includes(pathname)) {
    return <ShiftProvider>{children}</ShiftProvider>;
  }

  return (
    <ShiftProvider>
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-cyan-800 focus:shadow-lg"
      >
        Skip to content
      </a>
      <div className="flex min-h-screen bg-slate-50">
        <Sidebar
          clinicName={clinicName}
          showBookingLink={Boolean(clinicSlug)}
          onOpenBookingLink={() => setBookingOpen(true)}
          mobileOpen={navOpen}
          onCloseMobile={closeNav}
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            clinicName={clinicName}
            name={name}
            email={email}
            role={role}
            showShift={SHIFT_ROUTES.includes(pathname)}
            navOpen={navOpen}
            onOpenNav={() => setNavOpen(true)}
          />
          {banner}
          <div id="dashboard-main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </div>
        </div>
      </div>
      <BookingLinkDialog
        clinic={bookingOpen && clinicSlug ? { slug: clinicSlug, name: clinicName || "Your clinic" } : null}
        onClose={() => setBookingOpen(false)}
      />
    </ShiftProvider>
  );
}
