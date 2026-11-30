import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SuperAdminClinics } from "@/components/SuperAdminClinics";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function SuperAdminPage() {
  const cookieStore = await cookies();
  const account = parseAccountMetadata(
    cookieStore.get("account_metadata")?.value,
  );
  if (
    !cookieStore.get("access_token")?.value ||
    account?.role !== "SUPER_ADMIN"
  ) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 sm:px-8">
      <section className="mx-auto w-full max-w-7xl">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
          Super admin
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage clinics, plans, and messaging access.
        </p>
        <SuperAdminClinics />
      </section>
    </main>
  );
}
