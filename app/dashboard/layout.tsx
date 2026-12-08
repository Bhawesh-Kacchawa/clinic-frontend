import { cookies } from "next/headers";
import { DashboardNav } from "@/components/DashboardNav";
import { PlanNotice } from "@/components/PlanNotice";
import {
  parseAccountMetadata,
  type AccountMetadata,
} from "@/lib/account-metadata";

type PlanNotice = {
  message: string;
  style: string;
  role: "alert" | "status";
  dismissible: boolean;
};

function getPlanNotice(account: AccountMetadata | null): PlanNotice | null {
  if (
    !account ||
    (account.role !== "DOCTOR" && account.role !== "RECEPTIONIST")
  ) {
    return null;
  }

  if (account.daysLeft !== null && account.daysLeft <= 7) {
    return {
      message: `Your plan is expiring  ${account.daysLeft == 0 ? "Today" : account.daysLeft + " in days"}.`,
      style: "border-amber-200 bg-amber-50 text-amber-900",
      role: "status",
      dismissible: true,
    };
  }

  return null;
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );
  if (
    (account?.role === "DOCTOR" || account?.role === "RECEPTIONIST") &&
    account.planExpired === true
  ) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950/60 p-4">
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="expired-plan-title"
          aria-describedby="expired-plan-description"
          className="w-full max-w-md rounded-2xl bg-white p-6 text-slate-900 shadow-xl sm:p-8"
        >
          <p className="text-sm font-semibold text-rose-700">Plan expired</p>
          <h1 id="expired-plan-title" className="mt-2 text-2xl font-semibold">
            Renew your plan
          </h1>
          <p className="mt-4 text-sm text-slate-600">
            Current plan: <span className="font-semibold">Unavailable</span>
          </p>
          <p id="expired-plan-description" className="mt-3 text-sm leading-6 text-slate-600">
            Your dashboard is unavailable because your plan has expired. Contact
            support to renew it, then sign in again.
          </p>
          <form action="/api/auth/logout" method="post" className="mt-6">
            <button type="submit" className="w-full rounded-xl bg-cyan-700 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-800 focus:outline-none focus:ring-2 focus:ring-cyan-600 focus:ring-offset-2">
              Sign out
            </button>
          </form>
        </section>
      </main>
    );
  }

  const planNotice = getPlanNotice(account);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 sm:flex-row">
      <DashboardNav
        role={account?.role ?? null}
        name={account?.name ?? null}
        email={account?.email ?? null}
      />
      <div className="min-w-0 flex-1">
        {planNotice && <PlanNotice {...planNotice} />}
        {children}
      </div>
    </div>
  );
}
