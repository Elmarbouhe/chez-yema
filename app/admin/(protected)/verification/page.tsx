import { getPendingApplications } from '@/lib/db/queries';
import { VerificationTable } from '@/components/verification-table';

export const revalidate = 0; // Force dynamic rendering on admin pages

/**
 * Admin Verification Desk Page.
 * Lists all pending cuisto/driver applications for review.
 */
export default async function VerificationPage() {
  const pendingApps = await getPendingApplications();

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">Verification Desk</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Review and approve incoming driver and cuisto applications. Approved roles will update the user's access token claims instantly.
        </p>
      </div>
 
      <VerificationTable initialApplications={pendingApps} />
    </div>
  );
}
