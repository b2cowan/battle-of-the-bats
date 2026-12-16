import { supabaseAdmin } from '@/lib/supabase-admin';
import { onlinePaymentsOn } from '@/lib/online-payments-switch';
import { factsFromRow, PAYOUTS_ACCOUNT_COLUMNS, type PayoutsAccountRow } from '@/lib/online-payment-account';
import { clubCanTakePayments } from '@/lib/club-takes-payments';
import { tournamentTracksPayments } from '@/lib/tournament-payments-tracked';
import { getOrganizationBySlugForServer } from '@/lib/server-organizations';
import { isPublicTournamentStatus } from '@/lib/public-pages';
import { effectiveStatuses } from '@/lib/entitlement-grants';

/**
 * Does this tournament have a public site a stranger can reach: a live (active or completed) event of an organization that
 * has not canceled? The anonymous yes/no route asks this BEFORE answering anything, so it says nothing about a draft, a
 * canceled event or a made-up id (sweep 3, small items). Any doubt answers no.
 */
export async function tournamentHasPublicSite(tournamentId: string): Promise<boolean> {
  try {
    if (!/^[0-9a-f-]{36}$/i.test(tournamentId)) return false;
    const { data: t } = await supabaseAdmin.from('tournaments').select('org_id, status').eq('id', tournamentId).maybeSingle();
    if (!t || !isPublicTournamentStatus(t.status as string)) return false;
    const { data: org } = await supabaseAdmin.from('organizations').select('id, subscription_status').eq('id', t.org_id as string).maybeSingle();
    // The door decides "canceled", as the public site does: free time holding an ended club open counts.
    return !!org && (await effectiveStatuses([org])).get(org.id) !== 'canceled';
  } catch {
    return false;
  }
}

/**
 * Does this tournament take payments online right now? The ONE answer the public registration form (via
 * /api/pay/tournament/[id]) and the registration emails share, so a form that says "pay by card" and an email that says
 * "FieldLogicHQ does not process online payments" can never disagree. Any doubt answers no: the copy stays what it was.
 */
export async function tournamentTakesOnlinePayments(tournamentId: string): Promise<boolean> {
  try {
    if (!onlinePaymentsOn() || !/^[0-9a-f-]{36}$/i.test(tournamentId)) return false;
    const { data: t } = await supabaseAdmin.from('tournaments').select('org_id, settings').eq('id', tournamentId).maybeSingle();
    if (!t || !tournamentTracksPayments(t.settings)) return false;
    const [{ data: org }, { data: acct }] = await Promise.all([
      supabaseAdmin.from('organizations').select('slug').eq('id', t.org_id as string).maybeSingle(),
      supabaseAdmin.from('org_payment_accounts').select(PAYOUTS_ACCOUNT_COLUMNS).eq('org_id', t.org_id as string).maybeSingle(),
    ]);
    const full = org?.slug ? await getOrganizationBySlugForServer(org.slug as string) : null;
    // The one gate (Stage 5, C1): a cancel is read too (it never was here; the public site already refused that club).
    return !!full && clubCanTakePayments(full, factsFromRow(acct as PayoutsAccountRow | null)) === null;
  } catch {
    return false; // an email never fails over its payment sentence
  }
}
