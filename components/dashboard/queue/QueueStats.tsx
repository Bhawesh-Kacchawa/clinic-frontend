import { StatCard } from "@/components/dashboard/ui/StatCard";
import type { SessionAvailability, SessionName } from "@/types/sessions";

export type QueueCounts = {
  total: number;
  waiting: number;
  completed: number;
  skipped: number;
};

const bookingStateHint: Partial<Record<SessionAvailability["status"], string>> = {
  paused: "Bookings paused",
  closed: "Bookings closed",
  full: "Limit reached",
  "opens-soon": "Bookings open soon",
};

export function QueueStats({
  shift,
  counts,
  currentToken,
  currentPatient,
  session,
  queueLoading,
  sessionLoading,
  sessionError,
}: {
  shift: SessionName;
  counts: QueueCounts;
  currentToken: string | number | null;
  currentPatient: string | null;
  /** Availability for the selected shift; undefined when not configured. */
  session: SessionAvailability | undefined;
  queueLoading: boolean;
  sessionLoading: boolean;
  sessionError: string | null;
}) {
  const remainingHint = sessionError
    ? "Couldn't load slot data"
    : !session
      ? `${shift} session not set up`
      : bookingStateHint[session.status] ??
        `${session.bookedCount} of ${session.maxAppointments} slots booked`;

  return (
    <section aria-label={`${shift} shift summary`}>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
        <StatCard
          label="Total today"
          icon="clipboard"
          tone="brand"
          value={counts.total}
          hint={`${shift} shift`}
          loading={queueLoading}
        />
        <StatCard
          label="Waiting"
          icon="clock"
          tone="blue"
          value={counts.waiting}
          hint={counts.skipped > 0 ? `${counts.skipped} skipped` : "In the queue"}
          loading={queueLoading}
        />
        <StatCard
          label="Completed"
          icon="checkCircle"
          tone="green"
          value={counts.completed}
          hint={
            counts.total > 0
              ? `${Math.round((counts.completed / counts.total) * 100)}% of today`
              : "No patients yet"
          }
          loading={queueLoading}
        />
        <StatCard
          label="Current token"
          icon="megaphone"
          tone="brand"
          value={currentToken !== null ? `#${currentToken}` : "—"}
          hint={currentPatient ?? "No one is being served"}
          loading={queueLoading}
          highlight={currentToken !== null}
        />
        <div className="col-span-2 grid md:col-span-1">
          <StatCard
            label="Remaining slots"
            icon="ticket"
            tone="slate"
            value={session && !sessionError ? session.slotsLeft : "—"}
            hint={remainingHint}
            loading={sessionLoading}
          />
        </div>
      </div>
    </section>
  );
}
