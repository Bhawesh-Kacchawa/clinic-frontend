import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ClinicSettingsForm } from "@/components/ClinicSettingsForm";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function DashboardSettingsPage() {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );
  if (account?.role !== "DOCTOR") {
    redirect("/dashboard");
  }

  return (
    <main className="px-2 py-2 sm:px-8 sm:py-2 lg:px-2">
      <section className="mx-2 w-full max-w-5xl">
        <h1 className="mt-3 text-sm font-semibold uppercase tracking-[0.16em] text-cyan-700 sm:text-xl">
          Clinic settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure clinic hours, booking limits, and appointment availability.
        </p>
        <ClinicSettingsForm />
      </section>
    </main>
  );
}
