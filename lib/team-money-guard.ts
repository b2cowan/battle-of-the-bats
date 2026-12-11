import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { closeTeamPayPages } from './online-pay-pages';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * NO DELETE FOR A TEAM WITH MONEY ON ITS RECORD (Online payments, one standard — Stage 0, B1; owner rulings A6, S0-1 and
 * S0-2, 2026-12-11, ONLINE_PAYMENTS_DEEP_DIVE_PLAN.md §1.0).
 *
 * A team's hand payments cascade away with it (mig 345) and its online payments are left pointing at no team (mig 358),
 * while the club's book keeps the lines they wrote. So every door that removes a tournament team — the team itself, its
 * division, its whole tournament — asks this first and refuses, naming the teams. Reject keeps a team's record and takes it
 * out of the tournament; that is the door the refusal points to. No "confirm anyway" exists for money (unlike games).
 *
 * "Money on it" is ANY record of money, past or present (S0-1): any hand payment row whatever its status (posted, removed,
 * refunded), and any online payment that took money (paid, part or fully refunded, clearing, reversed). A page opened and
 * never paid is not money: an open one is closed first, and the delete is refused if the close does not take (Stripe slow,
 * or the family paid a moment ago).
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** Online payment states that mean money moved (`online_payments.status`). `open`, `expired` and `returned` took none. */
export const MONEY_STATES = ['clearing', 'paid', 'partly_refunded', 'refunded', 'reversed'] as const;

export type TeamScope = { teamIds: readonly string[] } | { divisionId: string } | { tournamentId: string };

const PAGE = 1000;

async function teamsIn(scope: TeamScope): Promise<Array<{ id: string; name: string }>> {
  const out: Array<{ id: string; name: string }> = [];
  for (let from = 0; ; from += PAGE) {
    let q = supabaseAdmin.from('teams').select('id, name');
    if ('teamIds' in scope) q = q.in('id', [...scope.teamIds]);
    else if ('divisionId' in scope) q = q.eq('division_id', scope.divisionId);
    else q = q.eq('tournament_id', scope.tournamentId);
    const { data, error } = await q.order('name').range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as Array<{ id: string; name: string }>));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/** The ids, of those given, with a hand payment row or an online payment in `states`. Read in slices of 200 ids. */
async function idsWithMoney(ids: string[], states: readonly string[]): Promise<Set<string>> {
  const found = new Set<string>();
  for (let i = 0; i < ids.length; i += 200) {
    const slice = ids.slice(i, i + 200);
    const [{ data: hand, error: handError }, { data: online, error: onlineError }] = await Promise.all([
      supabaseAdmin.from('tournament_team_payments').select('team_id').in('team_id', slice),
      supabaseAdmin.from('online_payments').select('team_id').in('team_id', slice).in('status', [...states]),
    ]);
    if (handError) throw handError;
    if (onlineError) throw onlineError;
    for (const r of [...(hand ?? []), ...(online ?? [])] as Array<{ team_id: string | null }>) if (r.team_id) found.add(r.team_id);
  }
  return found;
}

/**
 * The teams a delete would remove that have money on their record, by name (sorted), or [] when the delete may go ahead.
 * Throws on a read failure: a route turns it into a 500, never into a delete.
 *
 * `closingFor` is given only at the moment of the delete itself, never while the screen is still asking its question: then
 * the teams' open pay pages are closed and the check runs again, counting a page that would not close as money.
 */
export async function teamsWithMoney(scope: TeamScope, closingFor?: string): Promise<string[]> {
  const teams = await teamsIn(scope);
  if (!teams.length) return [];
  const ids = teams.map(t => t.id);
  let money = await idsWithMoney(ids, MONEY_STATES);
  if (!money.size && closingFor) {
    await closeTeamPayPages(ids, closingFor);
    money = await idsWithMoney(ids, [...MONEY_STATES, 'open']);
  }
  return teams.filter(t => money.has(t.id)).map(t => t.name);
}
