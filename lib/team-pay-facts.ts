import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrganizationBySlugForServer } from './server-organizations';
import { hasPlanFeature } from './plan-features';
import { onlinePaymentsOn } from './online-payments-switch';
import { factsFromRow, takesBankDebit, takesPayments, PAYOUTS_ACCOUNT_COLUMNS, type PayoutsAccountFacts, type PayoutsAccountRow } from './online-payment-account';
import { registrationFee, type DueDivision, type DueTeam, type DueTournament, type FeeDetails } from './registration-amount-due';
import { payOptions, type PayOptions } from './team-pay-options';
import { isOurTournamentTeam } from './club-own-tournament-team';
import { tournamentTracksPayments } from './tournament-payments-tracked';
import { payLinkStopped, type PayRefusal } from './team-pay-refusal';
import type { Organization } from './types';
import { isOrgBillingSuspended } from './org-billing-access';

/**
 * Everything a tournament team's pay page, the pay route and the payment emails need, read once (Club Tier Stage 12a).
 * `payable` is the ONE answer to "may this team pay online now?" — the route re-reads it at the moment of paying.
 */
export interface TeamPayFacts {
  teamId: string;
  teamName: string;
  teamEmail: string | null;
  teamStatus: string;
  /** The team's pay link version (mig 467): every link minted for this team signs it, and a replacement bumps it. */
  linkVersion: number;
  /** Board Ready leftover 6: the club stopped the link and nobody has sent one since (`payLinkStopped`, the line's own
   *  rule). An automatic email then carries no Pay button. Not a refusal: the pay page and the pay route ignore it. */
  linkStopped: boolean;
  divisionName: string | null;
  /** With its own look fields, so a team-fee email wears the event's page look (Public tournament pages, Ask 12, ask 2). */
  tournament: {
    id: string; name: string; slug: string; status: string | null; settings: unknown;
    themePreset: string | null; themePrimary: string | null; themeAccent: string | null; themeFont: string | null; logoUrl: string | null; logoAspect: number | null;
  };
  org: Organization;
  account: PayoutsAccountFacts | null;
  fee: FeeDetails;
  totalPaid: number;
  depositPaid: number;
  options: PayOptions | null;
  /** Why the team cannot pay online right now, or null when it can. */
  refusal: PayRefusal;
  /** Board Ready call 12 (ask 2): the club takes card payments for this tournament (switch, account, tracking, plan),
   *  whatever this one team owes — the team record's "Pay link" line shows on every accepted team while it does. */
  takesCards: boolean;
  /** 12c: the club's account takes bank debit (the pay block shows the second button). */
  bankDebit: boolean;
  /** 12c: the team's latest bank debit, when it is on its way (clearing) or came back before it cleared (returned). */
  debit: TeamDebit | null;
  /** P1 (Stage 1): what Stripe took for this team that couldn't go on its record and isn't refunded yet, in cents. */
  unrecordedCents: number | null;
}

export interface TeamDebit {
  /** 12c Part 6: 'reversed' — the bank took back a debit that had cleared; the team owes it again. */
  state: 'clearing' | 'returned' | 'reversed';
  /** The online payment (a decision made while it clears names it). */
  id: string;
  /** Its processing fee, and whether the team paid it (A2's box on a send-back). */
  feeCents: number;
  familyPaysFee: boolean;
  receiptNo: number | null;
  reversedAt: string | null;
  totalCents: number;
  /** What the debit pays toward the entry (its total less any processing fee the team pays). */
  baseCents: number;
  last4: string | null;
  startedAt: string | null;
  returnedAt: string | null;
  reason: string | null;
  scope: 'deposit' | 'balance' | 'full';
}

export async function loadTeamPayFacts(teamId: string): Promise<TeamPayFacts | null> {
  const { data: team } = await supabaseAdmin
    .from('teams')
    .select('id, name, email, coach_email, status, division_id, tournament_id, total_paid, deposit_paid, entry_lowered, pay_link_sent_at, link_replaced_at, link_version')
    .eq('id', teamId)
    .maybeSingle();
  if (!team) return null;
  const { data: t } = await supabaseAdmin
    .from('tournaments')
    .select('id, name, slug, status, org_id, settings, fee_schedule_mode, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date, theme_preset, theme_primary, theme_accent, theme_font, logo_url, logo_aspect')
    .eq('id', team.tournament_id as string)
    .maybeSingle();
  if (!t) return null;
  const [{ data: orgRow }, { data: div }, { data: acct }, { data: unrecordedRows }, { data: lastDebit }] = await Promise.all([
    supabaseAdmin.from('organizations').select('slug').eq('id', t.org_id as string).maybeSingle(),
    supabaseAdmin.from('divisions').select('id, name, deposit_amount, deposit_due_date, total_fee_amount, total_fee_due_date').eq('id', team.division_id as string).maybeSingle(),
    supabaseAdmin.from('org_payment_accounts').select(PAYOUTS_ACCOUNT_COLUMNS).eq('org_id', t.org_id as string).maybeSingle(),
    // A payment Stripe took that couldn't land (review 2026-10-25, M2): the record says owing, the money is taken.
    // P1 (Stage 1): with what it came to, so the payer reads the amount the organizer will refund.
    supabaseAdmin.from('online_payments').select('total_amount, land_error').eq('team_id', teamId).eq('status', 'paid').is('landed_at', null),
    // 12c: the latest online payment, so a debit on its way (or just returned) is said on the page.
    supabaseAdmin.from('online_payments').select('id, status, rail, total_amount, base_amount, fee_amount, fee_payer, receipt_no, reversed_at, bank_last4, clearing_at, returned_at, return_reason, scope')
      .eq('team_id', teamId).neq('status', 'expired').order('created_at', { ascending: false }).limit(1).maybeSingle(),
  ]);
  const org = orgRow?.slug ? await getOrganizationBySlugForServer(orgRow.slug as string) : null;
  if (!org) return null;

  const divisions = new Map<string, DueDivision>(div ? [[div.id as string, div as unknown as DueDivision]] : []);
  // The row itself is the DueTeam (division and the two cached figures) — read, never written.
  const fee = registrationFee(team as unknown as DueTeam, t as unknown as DueTournament, divisions);
  const account = factsFromRow(acct as PayoutsAccountRow | null);
  const totalPaid = Number(team.total_paid ?? 0);
  const depositPaid = Number(team.deposit_paid ?? 0);
  const bankDebit = takesBankDebit(account);
  const options = account ? payOptions({ totalPaid, depositPaid }, fee, account.feePayer, bankDebit) : null;
  const debit: TeamDebit | null = lastDebit && lastDebit.rail === 'bank_debit' && ['clearing', 'returned', 'reversed'].includes(lastDebit.status as string) ? {
    state: lastDebit.status as TeamDebit['state'],
    id: lastDebit.id as string, feeCents: Math.round(Number(lastDebit.fee_amount) * 100), familyPaysFee: lastDebit.fee_payer === 'family',
    receiptNo: lastDebit.receipt_no != null ? Number(lastDebit.receipt_no) : null, reversedAt: (lastDebit.reversed_at as string | null) ?? null,
    totalCents: Math.round(Number(lastDebit.total_amount) * 100), baseCents: Math.round(Number(lastDebit.base_amount) * 100), last4: (lastDebit.bank_last4 as string | null) ?? null,
    startedAt: (lastDebit.clearing_at as string | null) ?? null, returnedAt: (lastDebit.returned_at as string | null) ?? null,
    reason: (lastDebit.return_reason as string | null) ?? null, scope: lastDebit.scope as TeamDebit['scope'],
  } : null;

  // When Stripe took a different amount from what the page asked, the stored figure isn't what the card was charged: say
  // no amount rather than a wrong one (review 2026-12-12).
  const unrecordedList = (unrecordedRows ?? []) as Array<{ total_amount: number | string; land_error: string | null }>;
  const unrecordedCents = unrecordedList.some(r => (r.land_error ?? '').startsWith('Stripe took')) ? null
    : unrecordedList.reduce((n, r) => n + Math.round(Number(r.total_amount) * 100), 0);
  let refusal: TeamPayFacts['refusal'] = null;
  if (!onlinePaymentsOn()) refusal = 'switch_off';
  else if (!takesPayments(account)) refusal = 'not_taking_payments';
  // P1 (Stage 1, owner ruling 2026-12-11): before "not accepted" and "over", as house league does: the S0-3 case IS a team no
  // longer accepted, and the payer must read that the organizer will refund it, not that the team "is no longer in" it.
  else if ((unrecordedRows ?? []).length > 0) refusal = 'unrecorded_payment';
  else if (!tournamentTracksPayments(t.settings)) refusal = 'not_tracked';
  else if (team.status !== 'accepted') refusal = 'not_accepted';
  else if (t.status === 'completed' || t.status === 'archived') refusal = 'tournament_over';
  else if (debit?.state === 'clearing') refusal = 'clearing';
  else if (await isOurTournamentTeam(org.id, teamId)) refusal = 'our_team';
  else if (!options) refusal = 'nothing_owed';
  // 12d-2 (ask 4): a plan without online payments stops Pay now and nothing else. Checked LAST, so a club wound down by
  // a downgrade still shows its clearing debit, its receipts and the desk's refunds; only a new payment is refused.
  // A cancelled (suspended) club keeps its plan id, so it is read too (/review of Part 3): a cancel stops online payments now.
  if (refusal === null && (!hasPlanFeature(org.planId, 'online_payments') || isOrgBillingSuspended(org))) refusal = 'switch_off';

  return {
    teamId,
    teamName: team.name as string,
    teamEmail: (team.coach_email as string | null) || (team.email as string | null) || null,
    teamStatus: team.status as string,
    linkVersion: Number(team.link_version ?? 0),
    linkStopped: payLinkStopped((team.pay_link_sent_at as string | null) ?? null, (team.link_replaced_at as string | null) ?? null),
    divisionName: (div?.name as string | undefined) ?? null,
    tournament: {
      id: t.id as string, name: t.name as string, slug: t.slug as string, status: (t.status as string | null) ?? null, settings: t.settings,
      themePreset: (t.theme_preset as string | null) ?? null, themePrimary: (t.theme_primary as string | null) ?? null,
      themeAccent: (t.theme_accent as string | null) ?? null, themeFont: (t.theme_font as string | null) ?? null,
      logoUrl: (t.logo_url as string | null) ?? null, logoAspect: t.logo_aspect != null ? Number(t.logo_aspect) : null,
    },
    org,
    account,
    fee,
    totalPaid,
    depositPaid,
    options,
    refusal,
    takesCards: onlinePaymentsOn() && takesPayments(account) && tournamentTracksPayments(t.settings)
      && hasPlanFeature(org.planId, 'online_payments') && !isOrgBillingSuspended(org),
    bankDebit,
    debit,
    unrecordedCents,
  };
}
