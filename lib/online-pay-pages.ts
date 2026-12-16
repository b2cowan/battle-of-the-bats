import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { closeOpenPage } from './stripe-page-close';
import { expireCheckoutSession } from './online-payment-landing';

/**
 * A PAY PAGE LEFT OPEN WHILE THE DESK RECORDS BY HAND (Club Tier Stage 12d-1 Part 2, ask 12; words §2.1).
 *
 * The desk is warned, never blocked: the three drawn screens (Record a payment, Mark paid, Mark received) read the open
 * pages and say so, and EVERY hand-recording path closes them once its own write has landed, so the team or family can't
 * pay twice. A page is marked expired only when Stripe says it expired. One that completed a moment before the close is
 * left alone: its payment lands through the landing, and a team's lands flagged as more than it owed (ask 10), while
 * house league refuses it as `already_received` (12b) — the race in the build prompt.
 *
 * Closing never throws: the hand payment is already recorded, and a page that could not be closed is a page that Stripe
 * expires by itself or the landing catches.
 */

/**
 * Online payments Stage 0, owner ruling A7 (2026-12-11): a tournament or house league pay page lives 2 HOURS (Stripe's
 * default was 24), and is closed sooner by `owedChanged` whenever what the team or family owes changes. Events keep their
 * own 32 minutes (their spots are held 36).
 */
export const PAY_PAGE_LIFE_MS = 2 * 60 * 60 * 1000;
/** An open page is offered again only while it has at least half an hour left. */
export const PAY_PAGE_REUSE_MS = PAY_PAGE_LIFE_MS - 30 * 60 * 1000;
/** Stripe's `expires_at` for a page opened now (Unix seconds). */
export const payPageExpiresAt = (now = Date.now()): number => Math.floor((now + PAY_PAGE_LIFE_MS) / 1000);

export type OpenPayPage = {
  id: string;
  amountCents: number;
  openedAt: string;
  /** Who opened it, when the record knows: the team's contact, or the family's guardian. */
  openedBy: string | null;
};

type OpenRow = { id: string; stripe_account_id: string; stripe_checkout_session_id: string | null; total_amount: number; created_at: string };
const OPEN_COLS = 'id, stripe_account_id, stripe_checkout_session_id, total_amount, created_at';

async function teamRows(teamIds: readonly string[]): Promise<OpenRow[]> {
  if (!teamIds.length) return [];
  const { data, error } = await supabaseAdmin.from('online_payments').select(OPEN_COLS)
    .eq('flow', 'tournament_team').eq('status', 'open').in('team_id', [...teamIds]);
  if (error) throw error;
  return (data ?? []) as OpenRow[];
}

/** A family's open pages that pay for any of these children (a page can pay for brothers and sisters together). */
async function childRows(registrationIds: readonly string[]): Promise<OpenRow[]> {
  if (!registrationIds.length) return [];
  const { data: items, error } = await supabaseAdmin.from('online_payment_items').select('online_payment_id').in('registration_id', [...registrationIds]);
  if (error) throw error;
  const ids = [...new Set((items ?? []).map(i => i.online_payment_id as string))];
  if (!ids.length) return [];
  const { data, error: opError } = await supabaseAdmin.from('online_payments').select(OPEN_COLS)
    .eq('flow', 'league_signup').eq('status', 'open').in('id', ids);
  if (opError) throw opError;
  return (data ?? []) as OpenRow[];
}

const asPage = (r: OpenRow, openedBy: string | null): OpenPayPage => ({
  id: r.id, amountCents: Math.round(Number(r.total_amount) * 100), openedAt: r.created_at, openedBy,
});

/** A team's open pay pages, for the record's notice (`payOpen.*`), oldest first. A failed read is no notice, never a
 *  broken screen (/review 2026-10-27). */
export async function openTeamPayPages(teamId: string): Promise<OpenPayPage[]> {
  try {
    const [rows, { data: team }] = await Promise.all([
      teamRows([teamId]),
      supabaseAdmin.from('teams').select('coach').eq('id', teamId).maybeSingle(),
    ]);
    const contact = ((team?.coach as string | null) ?? '').trim() || null;
    return rows.sort((a, b) => a.created_at.localeCompare(b.created_at)).map(r => asPage(r, contact));
  } catch (e) {
    console.error('[online-pay-pages] couldn’t read a team’s open pay pages:', teamId, e instanceof Error ? e.message : String(e));
    return [];
  }
}

/** A child's open pay pages, for Mark received's notice, oldest first. A failed read is no notice. */
export async function openChildPayPages(registrationId: string): Promise<OpenPayPage[]> {
  try {
    const [rows, { data: reg }] = await Promise.all([
      childRows([registrationId]),
      supabaseAdmin.from('league_registrations').select('guardian_first_name, guardian_last_name').eq('id', registrationId).maybeSingle(),
    ]);
    const guardian = [reg?.guardian_first_name, reg?.guardian_last_name].filter(Boolean).join(' ').trim() || null;
    return rows.sort((a, b) => a.created_at.localeCompare(b.created_at)).map(r => asPage(r, guardian));
  } catch (e) {
    console.error('[online-pay-pages] couldn’t read a child’s open pay pages:', registrationId, e instanceof Error ? e.message : String(e));
    return [];
  }
}

/** How long the desk's answer waits for Stripe (/review 2026-10-27): the hand payment is already recorded, so a slow
 *  Stripe must never make it look failed (a retry would record it twice). A close still running carries on unwatched. */
const CLOSE_DEADLINE_MS = 8000;

/** Close one page with Stripe (the one close, lib/stripe-page-close.ts), and mark it expired only when Stripe says so. True
 *  when it closed. */
async function closeOne(r: OpenRow, where: string): Promise<boolean> {
  if (!r.stripe_checkout_session_id) return false;
  const end = await closeOpenPage(r.stripe_account_id, r.stripe_checkout_session_id);
  if (end === 'busy') console.error(`[online-pay-pages] couldn’t close a pay page after ${where} (Stripe unread, or still open):`, r.id);
  // Completed meanwhile: the landing books it (and flags a team's extra). Still open: Stripe expires it by itself.
  if (end !== 'closed') return false;
  await expireCheckoutSession(r.stripe_checkout_session_id, r.stripe_account_id);
  return true;
}

/** Close the pages together, under one deadline. Returns how many closed in time. */
async function closeRows(rows: OpenRow[], where: string): Promise<number> {
  if (!rows.length) return 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<'late'>(resolve => { timer = setTimeout(() => resolve('late'), CLOSE_DEADLINE_MS); });
  const results = await Promise.all(rows.map(r => Promise.race([
    closeOne(r, where).catch(e => {
      console.error(`[online-pay-pages] couldn’t close a pay page after ${where}:`, r.id, e instanceof Error ? e.message : String(e));
      return false;
    }),
    late,
  ])));
  clearTimeout(timer);
  if (results.includes('late')) console.error(`[online-pay-pages] Stripe was slow closing a pay page after ${where}; it carries on.`);
  return results.filter(x => x === true).length;
}

/** After a team's payment was recorded by hand (any path): close its open pay pages. Never throws. */
export async function closeTeamPayPages(teamIds: readonly string[], where: string): Promise<number> {
  return owedChanged({ teamIds }, where);
}

/** After a child's fee was marked received by hand (any path): close the family's open pay pages. Never throws. */
export async function closeChildPayPages(registrationIds: readonly string[], where: string): Promise<number> {
  return owedChanged({ registrationIds }, where);
}

// ── What is owed changed (Online payments Stage 0, B3; owner ruling A7) ───────────────────────────────────────────

/** Whose open pages a change reaches: one or more teams or children, or everything under a division, tournament or season. */
export type OwedScope =
  | { teamIds: readonly string[] }
  | { divisionId: string }
  | { tournamentId: string }
  | { registrationIds: readonly string[] }
  | { seasonId: string };

async function owedRows(scope: OwedScope): Promise<OpenRow[]> {
  if ('teamIds' in scope) return teamRows(scope.teamIds);
  if ('registrationIds' in scope) return childRows(scope.registrationIds);
  if ('divisionId' in scope) {
    const { data, error } = await supabaseAdmin.from('teams').select('id').eq('division_id', scope.divisionId);
    if (error) throw error;
    return teamRows((data ?? []).map(t => t.id as string));
  }
  const q = supabaseAdmin.from('online_payments').select(OPEN_COLS).eq('status', 'open');
  const { data, error } = 'tournamentId' in scope
    ? await q.eq('flow', 'tournament_team').eq('tournament_id', scope.tournamentId)
    : await q.eq('flow', 'league_signup').eq('season_id', scope.seasonId);
  if (error) throw error;
  return (data ?? []) as OpenRow[];
}

/** A stored fee value and a saved one, read alike: empty is null, a figure is a number ("120.00" = 120), a day is its text. */
const feeValue = (v: unknown): string | null => {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? Number(v) : null;
  return n != null ? String(n) : String(v);
};

/** Did any of these fee fields really move? Only the fields the save carries are compared (a form re-sends them every save,
 *  and a re-save of the same fees must not close a page a payer is on, /review 2026-12-11). No stored row: moved. */
export function feeFieldsMoved(before: Record<string, unknown> | null | undefined, after: Record<string, unknown>, fields: readonly string[]): boolean {
  return fields.some(f => f in after && (!before || feeValue(before[f]) !== feeValue(after[f])));
}

/**
 * WHAT IS OWED CHANGED — the one step every writer calls after it changes what a tournament team or a house league family
 * owes: a price or a fee corrected (for one, or for a whole division, tournament or season), a team rejected, waitlisted
 * or sent back, a child declined, withdrawn, moved or put back, a hand payment changed, removed or undone. It closes the
 * open pay pages under the change, so nobody pays an amount that is no longer right; the family or team opens a fresh
 * page at the new figure. A page paid a moment before the close lands through the landing, which refuses what no longer
 * fits (house league's `ended` / `over`; a team no longer accepted, S0-3). Never throws: the change itself is saved.
 * Recording a hand payment closes pages through `closeTeamPayPages` / `closeChildPayPages`, which are this same step.
 */
export async function owedChanged(scope: OwedScope, where: string): Promise<number> {
  try {
    return await closeRows(await owedRows(scope), where);
  } catch (e) {
    console.error(`[online-pay-pages] couldn’t read the open pay pages after ${where}:`, e instanceof Error ? e.message : String(e));
    return 0;
  }
}

// ── Every ending closes the club's open pages (Club Tier Stage 12d-2, ask 11) ──────────────────────────────────────

async function clubRows(orgId: string): Promise<OpenRow[]> {
  const { data, error } = await supabaseAdmin.from('online_payments').select(OPEN_COLS).eq('org_id', orgId).eq('status', 'open');
  if (error) throw error;
  return (data ?? []) as OpenRow[];
}

/** How many pay pages the club has open right now (the ending windows' count, words §4.1 `disconnect.pages`). */
export async function countClubPayPages(orgId: string): Promise<number> {
  const { count, error } = await supabaseAdmin.from('online_payments').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('status', 'open');
  if (error) throw error;
  return count ?? 0;
}

/** An ending (Disconnect, a downgrade on its date, a cancel, a deletion) closes every open pay page of the club. A bank
 *  debit already submitted is no open page (its session completed), so it clears or returns as it would have. Never
 *  throws: a page that could not be closed expires at Stripe within 2 hours (Stage 0, A7), and the landing catches one paid meanwhile. */
export async function closeClubPayPages(orgId: string, where: string): Promise<number> {
  try {
    return await closeRows(await clubRows(orgId), where);
  } catch (e) {
    console.error(`[online-pay-pages] couldn’t read the club’s open pay pages at ${where}:`, e instanceof Error ? e.message : String(e));
    return 0;
  }
}
