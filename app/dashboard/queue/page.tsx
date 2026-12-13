import { cookies } from "next/headers";
import { DashboardQueue } from "@/components/DashboardQueue";
import { Alert } from "@/components/dashboard/ui/Alert";
import { PageContainer, PageHeader } from "@/components/dashboard/ui/PageHeader";
import { parseAccountMetadata } from "@/lib/account-metadata";

export default async function DashboardQueuePage() {
  const account = parseAccountMetadata(
    (await cookies()).get("account_metadata")?.value,
  );

  return (
    <PageContainer>
      <PageHeader
        title="Live queue"
        description="Manage patient calls and attendance for the selected shift."
      />
      {account?.clinicSlug ? (
        <DashboardQueue clinicSlug={account.clinicSlug} />
      ) : (
        <Alert tone="error" className="mt-6">
          Your clinic could not be identified. Please sign in again to manage the queue.
        </Alert>
      )}
    </PageContainer>
  );
}
