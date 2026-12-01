import 'server-only';
import { NextResponse } from 'next/server';
import { refuseWithoutLiveSeat } from './coach-season-refusal';
import { getAuthContext, unauthorized, forbidden, type AuthContext } from './api-auth';
import { getActiveRepProgramYear, getCoachingAssignmentsForUser, getRepTeam, getRepTeamEventById } from './db';
import { isClubSlotEvent } from './club-slot-event';
import { SCHEDULE_REFUSALS as R } from './club-schedule-words';
import { TRADE_WORDS, tradeRefusalWords } from './club-schedule-trade-words';
import { canManageSchedule, canWriteMoney, denyUnless, type CoachCapabilities } from './coach-capabilities';
import { clubSchedulerOn } from './club-schedule-gate';
import type { RepTeam, RepTeamEvent } from './types';

/** Club schedules Stage 4, Ask 13 A: handing time back, taking it back and trading need the club's plan to carry the
 *  scheduler. One refusal for the three routes. */
export const noScheduler = () => NextResponse.json({ error: TRADE_WORDS.noScheduler, code: 'no_scheduler' }, { status: 409 });

/** T4 (/legal SHOULD, Session 4E): a refusal that can be about the OTHER team's own business — a game or other
 *  commitment, a hand-back, a money-back ask, another offer, a practice already there — leaves as one neutral code, so the
 *  response says no more than its words do. The words are made from the real code first. */
const TEAMS_OWN_BUSINESS: ReadonlySet<string> = new Set(['busy', 'leftover', 'handed_back', 'waiting_ask', 'in_a_trade', 'cant_trade']);

/** A trade or give refused, for the three coach routes that offer and answer them. */
export const refuseTrade = (code: string, words: Parameters<typeof tradeRefusalWords>[1] = {}) =>
  NextResponse.json({ error: tradeRefusalWords(code, words), code: TEAMS_OWN_BUSINESS.has(code) ? 'cant_trade' : code }, { status: 409 });

/** The gate of those three routes over a resolved team: whoever may change the team's schedule (T5), where the club's plan
 *  carries the scheduler; `canMoney` is the team's money write (Ask 3 A), which the steps require where money moves. */
export function gateTradeRoute<T extends { ok: true; ctx: AuthContext; capabilities: CoachCapabilities }>(r: T):
  (T & { canMoney: boolean }) | { ok: false; error: Response } {
  const denied = denyUnless(canManageSchedule(r.capabilities), 'You cannot change this schedule.');
  if (denied) return { ok: false, error: denied };
  if (!clubSchedulerOn(r.ctx.org.planId)) return { ok: false, error: noScheduler() };
  return { ...r, canMoney: canWriteMoney(r.capabilities) };
}

/** Club schedules Stage 5 (Session 5C): the TEAM's live season, for an offer that holds none of the team's practices — a
 *  give's taker answers it on the offer itself — and the first half of `resolveClubPractice` below. No capability gate
 *  (the route gates). */
export async function resolveCoachClubTeam(orgSlug: string, teamId: string): Promise<
  | { ok: true; ctx: AuthContext; team: RepTeam; programYearId: string; capabilities: CoachCapabilities }
  | { ok: false; error: Response }
> {
  const ctx = await getAuthContext({ orgSlug, requireOrgSlug: true });
  if (!ctx) return { ok: false, error: unauthorized() };
  if (ctx.org.slug !== orgSlug) return { ok: false, error: forbidden() };
  const team = await getRepTeam(teamId);
  if (!team || team.orgId !== ctx.org.id) return { ok: false, error: NextResponse.json({ error: 'Not found' }, { status: 404 }) };
  const assignment = (await getCoachingAssignmentsForUser(ctx.org.id, ctx.user.id)).find(a => a.teamId === teamId);
  if (!assignment) return { ok: false, error: (await refuseWithoutLiveSeat(ctx.org, ctx.user.id, teamId)) ?? forbidden() };
  const programYear = await getActiveRepProgramYear(teamId);
  if (!programYear) return { ok: false, error: NextResponse.json({ error: 'No active program year for this team' }, { status: 404 }) };
  return { ok: true, ctx, team, programYearId: programYear.id, capabilities: assignment.capabilities };
}

/**
 * ONE CLUB PRACTICE OF A TEAM'S LIVE SEASON, FOR THE COACH (Club Tier Stage 11d part C — the take-back and late-ask
 * routes). The hand-back route's own reading, without its capability gate: each route gates on its own (Take it back:
 * the schedule's write capability; the late ask: the team's money WRITE access). A member without a live seat gets the
 * team's one door (`refuseWithoutLiveSeat`); an event outside the live season is not found — a write addresses the
 * working season only (CLAUDE.md, the coaches portal's season rule).
 */
export async function resolveClubPractice(orgSlug: string, teamId: string, eventId: string): Promise<
  | { ok: true; ctx: AuthContext; team: RepTeam; event: RepTeamEvent; capabilities: CoachCapabilities }
  | { ok: false; error: Response }
> {
  const r = await resolveCoachClubTeam(orgSlug, teamId);
  if (!r.ok) return r;
  const event = await getRepTeamEventById(eventId);
  if (!event || event.teamId !== teamId || event.programYearId !== r.programYearId) {
    return { ok: false, error: NextResponse.json({ error: 'Event not found' }, { status: 404 }) };
  }
  if (!isClubSlotEvent(event)) return { ok: false, error: NextResponse.json({ error: R.handBackNothing, code: 'not_the_clubs' }, { status: 409 }) };
  return { ok: true, ctx: r.ctx, team: r.team, event, capabilities: r.capabilities };
}
