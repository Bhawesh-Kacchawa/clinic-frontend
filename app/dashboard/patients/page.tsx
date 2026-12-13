import Link from "next/link";
import { cookies } from "next/headers";
import { Alert } from "@/components/dashboard/ui/Alert";
import { Button } from "@/components/dashboard/ui/Button";
import { EmptyState } from "@/components/dashboard/ui/EmptyState";
import { PageContainer, PageHeader } from "@/components/dashboard/ui/PageHeader";
import { StatCard } from "@/components/dashboard/ui/StatCard";
import { StatusBadge } from "@/components/dashboard/ui/StatusBadge";
import { apiFetch } from "@/lib/api";
import {
  clinicToday,
  formatClinicDate,
  formatPatientAddress,
  isBookingDate,
} from "@/lib/patient-bookings";
import type { DailyBooking } from "@/types/bookings";

export const dynamic = "force-dynamic";

export default async function DashboardPatientsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string | string[] }>;
}) {
  const { date: requestedDate } = await searchParams;
  const date = requestedDate === undefined ? clinicToday() : requestedDate;
  let bookings: DailyBooking[] = [];
  let loadError: string | null = null;

  if (typeof date !== "string" || !isBookingDate(date)) {
    loadError = "Please select a valid date.";
  } else {
    try {
      const result = await apiFetch<DailyBooking[]>(
        `/api/staff/bookings?date=${encodeURIComponent(date)}`,
        {
          cache: "no-store",
          headers: {
            Authorization: `Bearer ${(await cookies()).get("access_token")?.value ?? ""}`,
          },
        },
      );
      if (!Array.isArray(result)) {
        throw new Error("The API returned an invalid bookings list.");
      }
      bookings = result;
    } catch (error) {
      loadError = error instanceof Error ? error.message : "Unable to load patients.";
    }
  }

  function bookingSession(booking: DailyBooking): string {
    const session =
      booking.sessionType ??
      (typeof booking.session === "string"
        ? booking.session
        : booking.session?.type);
    return session?.trim().toUpperCase() ?? "";
  }

  function isDone(booking: DailyBooking): boolean {
    return (
      (booking.status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_") ===
      "DONE" || (booking.status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SERVING"
    );
  }

  const doneCount = bookings.filter(
    isDone,
  ).length;
  const morningBookings = bookings.filter(
    (booking) => bookingSession(booking) === "MORNING",
  );
  const eveningBookings = bookings.filter(
    (booking) => bookingSession(booking) === "EVENING",
  );
  const morningDone = morningBookings.filter(isDone).length;
  const eveningDone = eveningBookings.filter(isDone).length;

  const validDate = typeof date === "string" && isBookingDate(date);
  const displayDate = validDate ? formatClinicDate(date) : null;
  const isToday = validDate && date === clinicToday();

  function statusOf(booking: DailyBooking): string {
    return (booking.status ?? "").trim().toUpperCase().replace(/[\s-]+/g, "_");
  }

  function sessionLabel(booking: DailyBooking): string | null {
    const session = bookingSession(booking);
    return session ? session.charAt(0) + session.slice(1).toLowerCase() : null;
  }

  function percentOf(count: number, total: number): string {
    return total > 0
      ? `Served & done · ${Math.round((count / total) * 100)}%`
      : "Served & done · no bookings";
  }

  return (
    <PageContainer>
      <PageHeader
        title="Patient history"
        description="Look up patient bookings for any date."
        actions={
          <form className="flex w-full flex-wrap items-end gap-2 sm:w-auto">
            <div className="min-w-0 flex-1 sm:flex-none">
              <label htmlFor="date" className="mb-1.5 block text-xs font-medium text-slate-600">
                Booking date
              </label>
              <input
                key={typeof date === "string" ? date : "invalid"}
                id="date"
                name="date"
                type="date"
                required
                defaultValue={validDate ? date : ""}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 sm:w-44"
              />
            </div>
            <Button type="submit" icon="search">
              Show patients
            </Button>
            <Link
              href="/dashboard/patients"
              aria-current={isToday ? "date" : undefined}
              className="inline-flex h-10 items-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
            >
              Today
            </Link>
          </form>
        }
      />

      {loadError ? (
        <Alert tone="error" title="Patients could not be loaded" className="mt-6">
          {loadError}
        </Alert>
      ) : (
        <section aria-label={`Patients for ${displayDate ?? date}`} className="mt-6 space-y-6">
          <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
            {[
              { label: "Morning", icon: "sun" as const, count: morningDone, total: morningBookings.length },
              { label: "Evening", icon: "moon" as const, count: eveningDone, total: eveningBookings.length },
              { label: "Whole day", icon: "checkCircle" as const, count: doneCount, total: bookings.length },
            ].map(({ label, icon, count, total }) => (
              <StatCard
                key={label}
                label={label}
                icon={icon}
                tone={label === "Whole day" ? "green" : "brand"}
                value={
                  <>
                    {count}
                    <span className="text-base font-normal text-slate-400"> / {total}</span>
                  </>
                }
                hint={percentOf(count, total)}
              />
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Bookings</h2>
                <p className="text-sm text-slate-500">
                  {isToday ? "Today" : displayDate} · {bookings.length}{" "}
                  {bookings.length === 1 ? "patient" : "patients"}
                </p>
              </div>
            </div>

            {bookings.length === 0 ? (
              <EmptyState
                icon="calendar"
                title="No patients booked for this date"
                description="Pick another date above to see its bookings."
              />
            ) : (
              <>
                {/* Table: tablet and desktop */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">Bookings for {displayDate}</caption>
                    <thead className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium uppercase tracking-wide text-slate-500">
                      <tr>
                        <th scope="col" className="w-20 px-5 py-3 font-medium">Token</th>
                        <th scope="col" className="px-5 py-3 font-medium">Patient</th>
                        <th scope="col" className="hidden px-5 py-3 font-medium lg:table-cell">Address</th>
                        <th scope="col" className="px-5 py-3 font-medium">Session</th>
                        <th scope="col" className="px-5 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {bookings.map((booking, index) => (
                        <tr key={booking.bookingId ?? `${booking.patientName}-${index}`} className="hover:bg-slate-50/70">
                          <td className="px-5 py-3.5 text-base font-semibold tabular-nums text-slate-900">
                            {booking.tokenNo ?? booking.tokenNumber ?? "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <p className="font-medium text-slate-900">{booking.patientName}</p>
                            {booking.phone ? (
                              <a
                                href={`tel:${booking.phone}`}
                                className="mt-0.5 inline-block rounded text-xs text-slate-500 hover:text-cyan-800 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                              >
                                {booking.phone}
                              </a>
                            ) : (
                              <p className="mt-0.5 text-xs text-slate-400">No phone</p>
                            )}
                          </td>
                          <td className="hidden max-w-[18rem] whitespace-pre-wrap break-words px-5 py-3.5 text-slate-500 lg:table-cell">
                            {booking.address ? formatPatientAddress(booking.address) : "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <SessionPill label={sessionLabel(booking)} />
                          </td>
                          <td className="px-5 py-3.5">
                            {statusOf(booking) ? <StatusBadge status={statusOf(booking)} /> : <span className="text-slate-400">—</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Card list: phones */}
                <ul className="divide-y divide-slate-100 md:hidden" aria-label={`Bookings for ${displayDate}`}>
                  {bookings.map((booking, index) => (
                    <li key={booking.bookingId ?? `${booking.patientName}-${index}`} className="flex gap-3 p-4">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-base font-semibold tabular-nums text-slate-800">
                        {booking.tokenNo ?? booking.tokenNumber ?? "—"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate font-medium text-slate-900">{booking.patientName}</p>
                          {statusOf(booking) && <StatusBadge status={statusOf(booking)} />}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <SessionPill label={sessionLabel(booking)} />
                          {booking.phone && (
                            <a href={`tel:${booking.phone}`} className="hover:text-cyan-800">
                              {booking.phone}
                            </a>
                          )}
                        </div>
                        {booking.address && (
                          <p className="mt-1 break-words text-xs text-slate-400">{booking.address}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </section>
      )}
    </PageContainer>
  );
}

function SessionPill({ label }: { label: string | null }) {
  if (!label) return <span className="text-slate-400">—</span>;
  return (
    <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
      {label}
    </span>
  );
}
