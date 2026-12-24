import 'server-only';
import { getDivisionsForSeason } from './db';
import { supabaseAdmin } from './supabase-admin';
import { registrationReference } from './utils';
import { orgDayKey } from './timezone';
import { registrationOwes } from './league-price';
import { loadRegistrationMoneyLines } from './league-money-read';
import { lastPayment, lastRefund, receivedOf, refundedOf } from './league-money';
import type { LeagueSeason } from './types';
import { readFriendCodes, readFriendsAsked } from './league-friends-server';
import { showFriendCode } from './league-friend-code';
import type { FriendAsked } from './league-friends';

/**
 * WHAT A FAMILY'S "YOUR SIGN-UP" PAGE SHOWS for one sign-up (Club Tier 9b-1 Part 5, 9b-2, Stage 12b). One door reaches
 * it since Signed-in family accounts Stage 1: the signed link (`/league/{season}/status/{token}`), through
 * `openSignupLink` (lib/league-signup-link.ts) — the email and reference open nothing now. It reads the children of ONE
 * sign-up, never every child under an email, and names each child by FIRST name only: a forwarded link never gives a
 * stranger a child's full name (the club's screens and the emails keep full names, ask 7).
 */
export const SIGNUP_STATUS_COLUMNS =
  'id, status, player_first_name, division_id, waitlist_position, signup_ref, fee_amount, end_money, end_money_reason, withdraw_requested_at, ended_at, team_id, previous_team_id, team_changed_at';

export type SignupStatusRow = {
  id: string; status: string; player_first_name: string; division_id: string | null;
  waitlist_position: number | null; signup_ref: string | null; fee_amount: number | null; end_money: string | null;
  end_money_reason: string | null; withdraw_requested_at: string | null; ended_at: string | null;
  team_id?: string | null; previous_team_id?: string | null; team_changed_at?: string | null;
  /** Read only by the pay link's page (the family's email for "Request sent"); never sent to the page as a column. */
  guardian_email?: string | null;
};

export interface SignupStatusRegistration {
  ref: string;
  /** The child's own code: what "Ask to withdraw" names. */
  child: string;
  status: string;
  playerFirstName: string;
  divisionName: string;
  waitlistPosition: number | null;
  fee: number | null;
  received: number;
  paid: boolean;
  owing: number;
  paidOn: string | null;
  refund: { amount: number; day: string; method: string | null } | null;
  kept: { amount: number; reason: string } | null;
  withdrawRequestedAt: string | null;
  endedAt: string | null;
  /**
   * The child's team (Club Tier 9c, copy §11), for an ACCEPTED child only (null otherwise: 9b-2's card is unchanged).
   * Before their division is published `name` is null ("Not set yet"); after it, the team and its coaches — named whatever
   * the club's "Coaches on team pages" setting says, which governs public pages only (9c·11) — and the move after publishing.
   */
  team: { name: string | null; coaches: string[]; movedFrom: { team: string; day: string } | null } | null;
  /**
   * Board Ready Stage 1 (drawing tab 2): while the club asks for friends, the child's own friend code ("K7M 4QP"), what
   * the family asked ("Plays with": the name or code typed, never the name behind a code, never a decision), and whether
   * it can still change (until the child's division has its teams made, A5). Null when the club doesn't ask, or the
   * child's sign-up has ended.
   */
  friends: { code: string | null; asked: FriendAsked[]; open: boolean } | null;
}

export interface SignupStatus {
  registrations: SignupStatusRegistration[];
  howToPay: string | null;
  clubName: string;
  reviewFirst: boolean;
  finished: boolean;
  /** Board Ready Stage 1: friends a family can name per child (0: the club doesn't ask). */
  friendMax: number;
}

/** The anchor row a link names, as the one door reads it (it has already checked the club and season). */
export type SignupAnchorRow = SignupStatusRow & { org_id: string; season_id: string };

/**
 * The sign-up a pay link names (Stage 12b): the anchor registration and every child signed up with it (the same
 * reference and family email), or the one registration when it has none. The door hands in the anchor it read, so the
 * anchor is never read twice.
 */
export async function signupRowsFromAnchor(anchor: SignupAnchorRow): Promise<SignupStatusRow[]> {
  if (!anchor.signup_ref) return [anchor];
  let q = supabaseAdmin.from('league_registrations').select(`${SIGNUP_STATUS_COLUMNS}, guardian_email`)
    .eq('season_id', anchor.season_id).eq('org_id', anchor.org_id).eq('signup_ref', anchor.signup_ref as string);
  q = anchor.guardian_email ? q.eq('guardian_email', anchor.guardian_email as string) : q.is('guardian_email', null);
  const { data, error } = await q.order('registered_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as SignupStatusRow[];
}

export async function buildSignupStatus(
  season: LeagueSeason, clubName: string, rows: SignupStatusRow[], friendMax = 0,
  /** The club's zone: the day a child moved team (Club time zone 2C). Omitted = Toronto. */
  timeZone?: string,
): Promise<SignupStatus> {
  const finished = season.status === 'completed' || season.status === 'archived';
  const asks = friendMax > 0 && !finished;
  const ids = rows.map(r => String(r.id));
  const [divisions, lines, teams, codes, asked] = await Promise.all([
    getDivisionsForSeason(season.id),
    loadRegistrationMoneyLines(ids),
    readTeamFacts(season.id, rows),
    asks ? readFriendCodes(ids) : null,
    asks ? readFriendsAsked(ids) : null,
  ]);
  const divisionMap = Object.fromEntries(divisions.map(d => [d.id, d.name]));
  const teamsMade = new Set(divisions.filter(d => d.teamsPublishedAt).map(d => d.id));
  const registrations = rows.map(r => {
    const fee = registrationOwes({ feeAmount: r.fee_amount != null ? Number(r.fee_amount) : null }, season);
    const mine = lines.get(String(r.id)) ?? [];
    const received = receivedOf(mine);
    const last = lastPayment(mine);
    const refund = lastRefund(mine);
    const ended = r.status === 'declined' || r.status === 'withdrawn';
    return {
      ref: r.signup_ref ?? registrationReference(String(r.id)),
      child: registrationReference(String(r.id)),
      status: r.status,
      playerFirstName: r.player_first_name,
      divisionName: (r.division_id && divisionMap[r.division_id]) || '—',
      waitlistPosition: r.waitlist_position ?? null,
      fee,
      received,
      paid: (fee ?? 0) > 0 && received >= (fee ?? 0),
      owing: !ended && r.status === 'active' ? Math.max(0, Math.round(((fee ?? 0) - received) * 100) / 100) : 0,
      paidOn: last?.day ?? null,
      refund: refund ? { amount: refundedOf(mine), day: refund.day, method: refund.method } : null,
      kept: ended && r.end_money === 'kept' && received > 0 ? { amount: received, reason: r.end_money_reason ?? '' } : null,
      withdrawRequestedAt: r.withdraw_requested_at ?? null,
      endedAt: r.ended_at ?? null,
      team: r.status === 'active' ? teamOf(r, teams, timeZone) : null,
      friends: codes && asked && !ended ? {
        code: codes.get(String(r.id)) ? showFriendCode(codes.get(String(r.id))!) : null,
        asked: asked.get(String(r.id)) ?? [],
        open: !(r.division_id && teamsMade.has(r.division_id)),
      } : null,
    };
  });
  // The club's how-to-pay words reach the family only once a child is accepted and owes something (9b·9).
  const owes = registrations.some(r => r.status === 'active' && r.owing > 0);
  return {
    registrations,
    howToPay: owes ? season.howToPay : null,
    clubName,
    reviewFirst: !season.autoApproveUnderCapacity,
    // A finished season takes no "Ask to withdraw" (9b-2).
    finished,
    friendMax: asks ? friendMax : 0,
  };
}

interface TeamFacts {
  published: Map<string, string | null>;
  names: Map<string, string>;
  coaches: Map<string, string[]>;
}

/** The divisions' published-at, and the names and coaches of every team these children are, or were, on. */
async function readTeamFacts(seasonId: string, rows: readonly SignupStatusRow[]): Promise<TeamFacts> {
  const facts: TeamFacts = { published: new Map(), names: new Map(), coaches: new Map() };
  const accepted = rows.filter(r => r.status === 'active');
  if (accepted.length === 0) return facts;
  const teamIds = [...new Set(accepted.flatMap(r => [r.team_id, r.previous_team_id]).filter((t): t is string => !!t))];
  const [divs, teams, coaches] = await Promise.all([
    supabaseAdmin.from('league_divisions').select('id, teams_published_at').eq('season_id', seasonId),
    teamIds.length ? supabaseAdmin.from('league_teams').select('id, name').in('id', teamIds).eq('season_id', seasonId) : null,
    teamIds.length ? supabaseAdmin.from('league_team_coaches').select('team_id, name').in('team_id', teamIds).is('removed_at', null).order('created_at') : null,
  ]);
  for (const d of divs.data ?? []) facts.published.set(d.id as string, (d.teams_published_at as string | null) ?? null);
  for (const t of teams?.data ?? []) facts.names.set(t.id as string, t.name as string);
  for (const c of coaches?.data ?? []) facts.coaches.set(c.team_id as string, [...(facts.coaches.get(c.team_id as string) ?? []), c.name as string]);
  return facts;
}

/** One accepted child's team, as the family reads it. */
function teamOf(r: SignupStatusRow, facts: TeamFacts, timeZone?: string): SignupStatusRegistration['team'] {
  const publishedAt = r.division_id ? facts.published.get(r.division_id) ?? null : null;
  if (!publishedAt || !r.team_id) return { name: null, coaches: [], movedFrom: null };
  const movedAfterPublish = !!r.previous_team_id && !!r.team_changed_at && r.previous_team_id !== r.team_id
    && new Date(r.team_changed_at).getTime() > new Date(publishedAt).getTime();
  const from = movedAfterPublish ? facts.names.get(r.previous_team_id!) : undefined;
  return {
    name: facts.names.get(r.team_id) ?? null,
    coaches: facts.coaches.get(r.team_id) ?? [],
    movedFrom: from ? { team: from, day: orgDayKey(r.team_changed_at!, timeZone) } : null,
  };
}
