import { ApiError, apiFetch } from "@/lib/api";
import { clinicToday, formatClinicDate } from "@/lib/patient-bookings";
import { toSessionAvailability } from "@/lib/sessions";
import { SessionCards } from "@/components/SessionCards";
import type {
  ClinicSessionsResponse,
  PublicClinicResponse,
} from "@/types/bookings";
import type { SessionAvailability } from "@/types/sessions";

export default async function ClinicSessionsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const appointmentDate = clinicToday();
  let clinic: PublicClinicResponse;
  try {
    clinic = await apiFetch<PublicClinicResponse>(
      `/api/public/clinics/${encodeURIComponent(slug)}`,
      { cache: "no-store" },
    );
  } catch (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <p
          role={notFound ? "status" : "alert"}
          className={`rounded-xl border p-5 ${
            notFound
              ? "border-slate-200 bg-white text-slate-700"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          {notFound
            ? "Clinic not found"
            : error instanceof Error
              ? `Unable to load clinic: ${error.message}`
              : "Unable to load clinic."}
        </p>
      </main>
    );
  }

  let sessions: SessionAvailability[] = [];
  let loadError: string | null = null;

  try {
    const response = await apiFetch<ClinicSessionsResponse>(
      `/api/public/clinics/${encodeURIComponent(slug)}/sessions`,
      { cache: "no-store" },
    );
    sessions = toSessionAvailability(response);
  } catch (error) {
    loadError =
      error instanceof Error ? error.message : "Unable to load sessions.";
    sessions = [];
  }

  return (
    <main className="min-h-screen px-6 py-12 sm:px-8 sm:py-16">
      <section className="mx-auto w-full max-w-4xl">
        <header className="mb-8 flex items-center gap-4">
          {clinic.logoUrl && (
            <img
              src={clinic.logoUrl}
              alt={clinic.name ? `${clinic.name} logo` : "Clinic logo"}
              className="h-16 w-16 rounded-xl border border-slate-200 bg-white object-contain p-2"
            />
          )}
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {clinic.name || "Clinic"}
            </h1>
            <p className="mt-1 text-xl font-semibold uppercase tracking-[0.16em] text-cyan-700 md:text-2xl">
              Available sessions
            </p>
          </div>
        </header>
        <p className="mt-2 text-sm text-slate-600">
          Appointments for today:{" "}
          <time dateTime={appointmentDate} className="font-semibold text-slate-900">
            {formatClinicDate(appointmentDate)}
          </time>
        </p>

        {loadError && (
          <p
            role="alert"
            className="mt-8 rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-800"
          >
            Sessions could not be loaded: {loadError}
          </p>
        )}
        <SessionCards
          slug={slug}
          appointmentDate={appointmentDate}
          initialSessions={sessions}
          bookingEndpoint={`/api/public/clinics/${encodeURIComponent(slug)}/appointments`}
          bookingAvailable={clinic.bookingAvailable}
          bookingMessage={clinic.message}
          bookingOpensAt={clinic.bookingOpensAt}
        />
      </section>
    </main>
  );
}
