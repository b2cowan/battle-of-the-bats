import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isOrgBillingSuspended } from '@/lib/org-billing-access';
import { peopleSetupShows } from '@/lib/place-setup';
import PeopleSetup from '@/components/admin/kit/club/people/PeopleSetup';

/**
 * People › SETUP (Club seats Stage 2, Session 2C): the club's document rules. The People layout has already decided, on the
 * server, that the reader opens People; this tab is the owner's and the admins' alone (ask 3, as today), so anyone else who
 * types the address lands on People's front page, where their tabs are.
 */
export default async function PeopleSetupTab({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  if (!ctx || isOrgBillingSuspended(ctx.org) || !peopleSetupShows(ctx.role)) redirect(`/${encodeURIComponent(orgSlug)}/admin/people`);
  return <PeopleSetup />;
}
