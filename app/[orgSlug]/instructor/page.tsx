import { notFound } from 'next/navigation';
import { campsOpen } from '@/lib/camps-open';
import { getOrganizationBySlug } from '@/lib/db';
import InstructorPhone from '@/components/camp-instructor/InstructorPhone';

/**
 * MY SESSIONS — a camp instructor's phone page (Board Ready Stage 7 Session 5; drawing tab 8). Held with camps: while the hold is
 * shut it is not found (tests/unit/camps-switch-guard.test.ts). What it shows is read by the page itself, no-store.
 */
export const dynamic = 'force-dynamic';

export default async function InstructorPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  if (!campsOpen()) notFound();
  const { orgSlug } = await params;
  const org = await getOrganizationBySlug(orgSlug);
  if (!org) notFound();
  return <InstructorPhone orgSlug={orgSlug} orgName={org.name} />;
}
