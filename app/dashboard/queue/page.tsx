import { cookies } from "next/headers";
import { DashboardQueue } from "@/components/DashboardQueue";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function DashboardQueuePage() {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );

  return (
    <main className="px-3 py-2 sm:px-8 sm:py-3 lg:px-2">
      <section className="mx-auto w-full max-w-6xl">
        {/* <p className="text-sm font-semibold uppercase tracking-[0.16em] text-cyan-700">
          Clinic dashboard
        </p> */}
        <h1 className="text-xl font-semibold uppercase tracking-[0.16em] text-cyan-700">
          Live queue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage patient calls and attendance for the selected session.
        </p>
        {account?.clinicSlug ? (
          <DashboardQueue clinicSlug={account.clinicSlug} />
        ) : (
          <p role="alert" className="mt-4 text-sm text-rose-800">
            Your clinic could not be identified. Please sign in again to manage the queue.
          </p>
        )}
      </section>
    </main>
  );
}
