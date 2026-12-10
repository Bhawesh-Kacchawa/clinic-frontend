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
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-8">
          <p className="text-base font-semibold tracking-tight text-slate-900">
            Clinic workspace{" "}
            <span className="font-normal text-slate-500">/ Super admin</span>
          </p>
          <form action="/api/auth/logout" method="post">
            <button
              type="submit"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-600"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-8">
        <SuperAdminClinics />
      </main>
    </div>
  );
}
