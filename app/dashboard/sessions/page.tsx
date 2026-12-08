import { DashboardSessions } from "@/components/DashboardSessions";
import { cookies } from "next/headers";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function DashboardSessionsPage() {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );
  return (
    <main className="px-2 py-2 sm:px-2 sm:py-2 lg:px-1">
      <section className="mx-2 w-full max-w-5xl">
        {/* <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-700">
          Clinic dashboard
        </p> */}
        <h1 className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-cyan-700 sm:text-xl">
          Manage sessions
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create or edit clinic hours and manage booking availability for each
          session.
        </p>
        {account?.clinicSlug ? (
          <DashboardSessions clinicSlug={account.clinicSlug} />
        ) : (
          <p role="alert" className="mt-4 text-sm text-rose-800">
            Your clinic could not be identified. Please sign in again to manage sessions.
          </p>
        )}
      </section>
    </main>
  );
}
