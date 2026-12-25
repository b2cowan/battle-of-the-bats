import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { fetchAll } from './supabase-paging';
import { resolveCoachUserIdentities } from './db';
import { listActiveStaffForTeams } from './coach-membership';
import { notify } from './notify';
import { orgOwnerUserIds } from './notify-recipients';
import { fieldsGrantHolderUserIds } from './club-fields-server';
import { atTodaysAskLimit } from './ask-cap-server';
import { ASK_AGAIN_DAYS, DAY_MS, canAskAgain } from './access-asks';
import { canManageSchedule, type CoachCapabilities } from './coach-capabilities';
import { clubSchedulerOn } from './club-schedule-gate';
import { TEAM_TIME_ASK_WORDS as W, askedPlace, type AskedTime, type MyTeamAsk, type TeamTimeAsk } from './team-time-asks';
import type { OrgPlan } from './types';

/**
 * ASK FOR THIS TIME — the server half (⚖ Club seats Stage 4, ruling 14 as re-ruled 2026-12-25; legal MUSTs A1 to A8). The rules and
 * the words are lib/team-time-asks.ts. `rep_team_time_asks` (mig 681) is server-only: this module is its only writer.
 *
 *   A waiting row    has its asker and what was asked for.
 *   An ended row     (Leave it, or the last asked date has passed) keeps only the team and when it asked, for the 7-day rule, and is
 *                    swept after it. The database holds that shape.
 *   Deleted          when the club sends the team time, or the asker no longer coaches the team.
 *   The notices      are DELETED whenever the ask ends (they name a colleague).
 */

export const TEAM_TIME_ASKED = 'team_time_asked' as const;

/** What an ended ask keeps none of (the database's check holds the same list). */
const NOTHING_ASKED = {
  asked_by: null, org_venue_id: null, facility_id: null, starts_at: null, ends_at: null, dates: null, last_ends_at: null,
} as const;

type AskRow = {
  team_id: string; asked_at: string; left_at: string | null; asked_by: string | null;
  org_venue_id: string | null; facility_id: string | null;
  starts_at: string | null; ends_at: string | null; dates: number | null; last_ends_at: string | null;
};
type WaitingRow = AskRow & { asked_by: string; org_venue_id: string; starts_at: string; ends_at: string; dates: number; last_ends_at: string };

const cutoffIso = (now: number) => new Date(now - ASK_AGAIN_DAYS * DAY_MS).toISOString();
const isWaiting = (r: { left_at: string | null; last_ends_at: string | null }, now: number) =>
  !r.left_at && !!r.last_ends_at && Date.parse(r.last_ends_at) > now;

/**
 * ⚖ WHO MAY ASK (legal MUST A1): can add to this team's schedule, and can't give field time. `givesTime` is the club-time seat's
 * `exempt` (owner, admin, Fields and permits holder). Only on a plan where the club hands time out: nobody else could answer.
 */
export const mayAskForTime = (p: { planId: OrgPlan | null | undefined; capabilities: CoachCapabilities; givesTime: boolean }): boolean =>
  !p.givesTime && canManageSchedule(p.capabilities) && clubSchedulerOn(p.planId);

/** The team's ask as its own coaches read it: the date, and whether it still waits. Never who asked or for what. */
export async function readTeamAsk(orgId: string, teamId: string): Promise<MyTeamAsk> {
  const { data, error } = await supabaseAdmin.from('rep_team_time_asks').select('asked_at, left_at, last_ends_at')
    .eq('org_id', orgId).eq('team_id', teamId).maybeSingle<{ asked_at: string; left_at: string | null; last_ends_at: string | null }>();
  if (error) throw error;
  if (!data) return { askedAt: null, waiting: false };
  return { askedAt: data.asked_at, waiting: isWaiting(data, Date.now()) };
}

/** Delete the bells of these teams' asks. Never throws: one left over settles on read (lib/needs-attention.ts). */
async function deleteNotices(orgId: string, teamIds: readonly string[]): Promise<void> {
  if (!teamIds.length) return;
  const { error } = await supabaseAdmin.from('notifications').delete().eq('org_id', orgId).eq('event_type', TEAM_TIME_ASKED)
    .in('metadata->>teamId', [...teamIds]);
  if (error) console.error('[team-time-asks] the ask’s notices could not be deleted (they settle on read):', error);
}

export type TeamAskResult =
  | { ok: true; askedAt: string }
  | { ok: false; status: number; code: 'asked_recently' | 'too_many'; askedAt?: string | null; waiting?: boolean };

/**
 * THE ASK. The route has already decided who may ask, that the place is the club's, and that `dates` (UTC, soonest first) are the
 * club's time the team wasn't given. The first ask is an insert (the team is the key, so two presses make one row); asking again
 * an update only where the last ask is 7 days old. A failed bell never fails the ask: the card shows it.
 */
export async function askForTeamTime(p: {
  org: { id: string; slug: string }; userId: string; team: { id: string; name: string };
  venue: { id: string; name: string }; facility: { id: string; name: string } | null;
  dates: readonly { startsAt: string; endsAt: string }[];
}): Promise<TeamAskResult> {
  const now = Date.now();
  const askedAt = new Date(now).toISOString();
  const first = p.dates[0];
  const row = {
    asked_by: p.userId, asked_at: askedAt, left_at: null, org_venue_id: p.venue.id, facility_id: p.facility?.id ?? null,
    starts_at: first.startsAt, ends_at: first.endsAt, dates: p.dates.length, last_ends_at: p.dates.reduce((last, d) => (Date.parse(d.endsAt) > Date.parse(last) ? d.endsAt : last), first.endsAt),
  };
  const recently = async (): Promise<TeamAskResult> => ({ ok: false, status: 409, code: 'asked_recently', ...await readTeamAsk(p.org.id, p.team.id) });

  // The team's own rule first, so a coach at today's limit on another team still reads the right answer here.
  const standing = await readTeamAsk(p.org.id, p.team.id);
  if (!canAskAgain(standing.askedAt, now)) return recently();
  if (await atTodaysAskLimit(p.userId, now)) return { ok: false, status: 429, code: 'too_many' };

  const { error: insErr } = await supabaseAdmin.from('rep_team_time_asks').insert({ team_id: p.team.id, org_id: p.org.id, ...row });
  if (insErr) {
    if (insErr.code !== '23505') throw insErr;
    const { data, error } = await supabaseAdmin.from('rep_team_time_asks').update(row)
      .eq('org_id', p.org.id).eq('team_id', p.team.id).lte('asked_at', cutoffIso(now)).select('team_id');
    if (error) throw error;
    if (!data?.length) return recently();
  }

  try {
    await deleteNotices(p.org.id, [p.team.id]);
    // As house league's ask: the owners and the Fields and permits holders by bell; the admins read the card. A failed read of the
    // holders never costs the owners theirs.
    const [owners, holders, people] = await Promise.all([
      orgOwnerUserIds(p.org.id),
      fieldsGrantHolderUserIds(p.org.id).catch(e => { console.error('[team-time-asks] the Fields and permits holders read failed (owners still told):', e); return [] as string[]; }),
      resolveCoachUserIdentities(p.org.id, [p.userId]),
    ]);
    const told = [...new Set([...owners, ...holders])].filter(id => id !== p.userId);
    // Never an empty list: notify() would reach every member.
    if (told.length) {
      const name = people.get(p.userId)?.displayName?.trim() || null;
      const asked: AskedTime = { place: askedPlace(p.venue.name, p.facility?.name ?? null), startsAt: first.startsAt, endsAt: first.endsAt, dates: p.dates.length };
      await notify({
        orgId: p.org.id, eventType: TEAM_TIME_ASKED, userIds: told, excludeUserIds: [p.userId],
        title: W.bell.title(name, p.team.name), body: W.bell.body(name, p.team.name, asked),
        link: `/${p.org.slug}/admin/schedules`, metadata: { askerUserId: p.userId, teamId: p.team.id, askedAt },
      });
    }
  } catch (e) {
    console.error('[team-time-asks] the bell failed (the ask stands, the card shows it):', e);
  }
  return { ok: true, askedAt };
}

/** Delete these teams' asks and their notices. */
async function deleteAsks(orgId: string, teamIds: readonly string[]): Promise<void> {
  if (!teamIds.length) return;
  const { error } = await supabaseAdmin.from('rep_team_time_asks').delete().eq('org_id', orgId).in('team_id', [...teamIds]);
  if (error) throw error;
  await deleteNotices(orgId, teamIds);
}

/** ANSWERED: the club sent these teams time (or the ask means nothing any more). Never throws: the send has landed. */
export async function answerTeamTimeAsks(orgId: string, teamIds: Iterable<string>): Promise<void> {
  const ids = [...new Set(teamIds)];
  try { await deleteAsks(orgId, ids); } catch (e) { console.error('[team-time-asks] an answered ask could not be cleared:', e); }
}

/** An ask ends without an answer: the asker and what was asked go at once, the date stays for the 7-day rule. True when it waited. */
async function endAsk(orgId: string, teamId: string, now: number, onlyPassed: boolean): Promise<boolean> {
  let q = supabaseAdmin.from('rep_team_time_asks').update({ ...NOTHING_ASKED, left_at: new Date(now).toISOString() })
    .eq('org_id', orgId).eq('team_id', teamId).is('left_at', null);
  if (onlyPassed) q = q.lte('last_ends_at', new Date(now).toISOString());
  const { data, error } = await q.select('team_id');
  if (error) throw error;
  if (data?.length || !onlyPassed) await deleteNotices(orgId, [teamId]);
  return !!data?.length;
}

/** LEAVE IT: hidden for everyone at once; the team isn't told. False when nothing waited (answered or left a moment ago). */
export const leaveTeamTimeAsk = (orgId: string, teamId: string): Promise<boolean> => endAsk(orgId, teamId, Date.now(), false);

/**
 * THE WAITING ASKS, oldest first, for the people who give field time — the CALLER gates it (`canOpenClubSchedules` /
 * `resolveScheduler`: owners, admins, Fields and permits holders; never a member limited to some teams). Reading also ends what
 * is over: a last date that has passed, a team archived, an asker who no longer coaches it, and ended rows past their 7 days.
 * Throws on a failed read, before anything is ended on it.
 */
export async function readTeamTimeAsks(orgId: string): Promise<TeamTimeAsk[]> {
  const now = Date.now();
  type Team = { name: string; is_archived: boolean };
  type Named = { name: string };
  const rows = await fetchAll<AskRow & { rep_teams: Team | Team[]; org_venues: Named | Named[] | null; org_venue_facilities: Named | Named[] | null }>((a, b) => supabaseAdmin
    .from('rep_team_time_asks')
    .select('team_id, asked_at, left_at, asked_by, org_venue_id, facility_id, starts_at, ends_at, dates, last_ends_at, rep_teams!inner(name, is_archived), org_venues(name), org_venue_facilities(name)')
    .eq('org_id', orgId).order('asked_at').order('team_id').range(a, b));
  if (!rows.length) return [];

  const spent = rows.filter(r => r.left_at && canAskAgain(r.asked_at, now)).map(r => r.team_id);
  if (spent.length) {
    const { error } = await supabaseAdmin.from('rep_team_time_asks').delete().eq('org_id', orgId).in('team_id', spent)
      .not('left_at', 'is', null).lte('asked_at', cutoffIso(now));
    if (error) console.error('[team-time-asks] the sweep failed (it runs again on the next read):', error);
  }
  const open = rows.filter(r => !r.left_at);
  for (const r of open.filter(r => !isWaiting(r, now))) {
    await endAsk(orgId, r.team_id, now, true).catch(e => console.error('[team-time-asks] a passed ask could not be ended (it is not shown):', e));
  }
  const waiting = open.filter(r => isWaiting(r, now)) as (WaitingRow & (typeof rows)[number])[];
  if (!waiting.length) return [];

  const coaches = new Set((await listActiveStaffForTeams(waiting.map(r => r.team_id))).map(s => `${s.teamId}|${s.userId}`));
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const over = waiting.filter(r => one(r.rep_teams)!.is_archived || !coaches.has(`${r.team_id}|${r.asked_by}`));
  await answerTeamTimeAsks(orgId, over.map(r => r.team_id));

  const live = waiting.filter(r => !over.includes(r));
  const people = await resolveCoachUserIdentities(orgId, [...new Set(live.map(r => r.asked_by))]);
  return live.map(r => ({
    teamId: r.team_id, team: one(r.rep_teams)!.name, askedBy: people.get(r.asked_by)?.displayName?.trim() || null, askedAt: r.asked_at,
    place: askedPlace(one(r.org_venues)?.name ?? '', one(r.org_venue_facilities)?.name ?? null),
    startsAt: r.starts_at, endsAt: r.ends_at, dates: r.dates,
  }));
}

/** REMOVE MEMBER / LEAVE THE CLUB: this person's asks in the club, and the notices naming them. Never throws. */
export async function deleteTeamTimeAsksOf(orgId: string, userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('rep_team_time_asks').delete().eq('org_id', orgId).eq('asked_by', userId);
  if (error) console.error('[team-time-asks] a removed member’s asks could not be deleted:', error);
  const { error: nErr } = await supabaseAdmin.from('notifications').delete().eq('org_id', orgId).eq('event_type', TEAM_TIME_ASKED).eq('metadata->>askerUserId', userId);
  if (nErr) console.error('[team-time-asks] a removed member’s ask notices could not be deleted:', nErr);
}

/** ACCOUNT CLOSE: the notices that name this person, in every club (the asks go by `delete-at-close`). */
export async function deleteTeamTimeAskNoticesNaming(userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('notifications').delete().eq('event_type', TEAM_TIME_ASKED).eq('metadata->>askerUserId', userId);
  if (error) throw error;
}

/** Which of these notices' asks still wait (the Needs-attention resolver): the same team's same ask. Keys `teamId|askedAt`. */
export async function waitingTeamAsks(keys: readonly { teamId: string; askedAt: string }[]): Promise<Set<string>> {
  const out = new Set<string>();
  const ids = [...new Set(keys.map(k => k.teamId))];
  if (!ids.length) return out;
  const { data, error } = await supabaseAdmin.from('rep_team_time_asks').select('team_id, asked_at, left_at, last_ends_at').in('team_id', ids).is('left_at', null);
  if (error) throw error;
  const now = Date.now();
  const byTeam = new Map((data ?? []).filter(r => isWaiting(r, now)).map(r => [r.team_id as string, Date.parse(r.asked_at as string)]));
  for (const k of keys) if (byTeam.get(k.teamId) === Date.parse(k.askedAt)) out.add(`${k.teamId}|${k.askedAt}`);
  return out;
}
