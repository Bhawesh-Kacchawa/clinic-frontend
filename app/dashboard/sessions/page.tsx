import { cookies } from "next/headers";
import { DashboardSessions } from "@/components/DashboardSessions";
import { Alert } from "@/components/dashboard/ui/Alert";
import { PageContainer, PageHeader } from "@/components/dashboard/ui/PageHeader";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function DashboardSessionsPage() {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );
  return (
    <PageContainer>
      <PageHeader
        title="Sessions"
        description="Set clinic hours, appointment limits and online booking for each shift."
      />
      {account?.clinicSlug ? (
        <DashboardSessions clinicSlug={account.clinicSlug} />
      ) : (
        <Alert tone="error" className="mt-6">
          Your clinic could not be identified. Please sign in again to manage sessions.
        </Alert>
      )}
    </PageContainer>
  );
}
