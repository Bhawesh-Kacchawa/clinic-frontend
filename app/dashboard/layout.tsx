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

  if (account.planExpired === true) {
    return {
      message: "Your plan has expired. Patient booking is paused. Contact support.",
      style: "border-red-200 bg-red-50 text-red-800",
      role: "alert",
      dismissible: false,
    };
  }

  if (account.daysLeft !== null && account.daysLeft <= 7) {
    return {
      message: `Your plan expires in ${account.daysLeft} days.`,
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
