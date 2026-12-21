import { redirect } from 'next/navigation';
import { getAuthContextWithRole } from '@/lib/api-auth';
import { isOrgBillingSuspended } from '@/lib/org-billing-access';
import { permitsSetupMayShow } from '@/lib/place-setup';
import { clubHoldsPermit } from '@/lib/club-time-server';
import PermitsSetup from '@/components/admin/kit/club/PermitsSetup';

/**
 * Permits & venues › SETUP (Club seats Stage 2, Session 2C, ruling 9): "Booking on the club’s time". The Permits layout has
 * already decided, on the server, that the reader opens the place; this tab is the owner's and the admins' once the club holds
 * a permit (the card's rule before it moved). Anyone else who types the address lands on Permits, where their tabs are.
 */
export default async function PermitsSetupTab({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const ctx = await getAuthContextWithRole({ orgSlug, allowSuspendedOrg: true });
  const shows = !!ctx && !isOrgBillingSuspended(ctx.org) && permitsSetupMayShow({ role: ctx.role, planId: ctx.org.planId })
    && await clubHoldsPermit(ctx.org.id).catch(() => true); // A failed read lets the page answer (its own read says so).
  if (!shows) redirect(`/${encodeURIComponent(orgSlug)}/admin/permits`);
  return <PermitsSetup />;
}
