import { getPendingApplications } from '@/lib/db/queries';
import { VerificationTable } from '@/components/verification-table';

export const revalidate = 0; // Force dynamic rendering on admin pages

/**
 * Admin Verification Desk Page.
 * Lists all pending cuisto/driver applications for review.
 */
export default async function VerificationPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; search?: string; city?: string }>;
}) {
  const params = await searchParams;
  const page = params.page ? parseInt(params.page) : 1;
  const search = params.search || '';
  const city = params.city || '';

  const pendingAppsData = await getPendingApplications({ page, perPage: 10, search, city });

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">Verification Desk</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Review and approve incoming driver and cuisto applications. Approved roles will update the user's access token claims instantly.
        </p>
      </div>
 
      <VerificationTable initialApplications={pendingAppsData} />
    </div>
  );
}
