import 'server-only';
/**
 * "HOW DID YOU FINISH?" — the coach's answer and the one reminder, both sides (Club Website Stage 8, Session 8B; T8, T9; mig 612).
 *
 * The coach's side: an outside tournament (a rep_team_events row of kind external_tournament) on a CLUB team, in the team's working
 * season, once its last day has passed, shows the question on its sheet (lib/trophy-report-rules.ts). The answer is a
 * `club_trophy_reports` row, never a trophy: it is in no count and no public read (MUST 12) until the club adds it
 * (lib/club-trophies-desk.ts addReport). The coach can change it until the club closes it.
 *
 * ⚖ A standalone team is never asked (/legal Redraw §1): its events sit under the coach's own workspace org, which the schema cannot
 *   tell from a club, so every door here refuses a team-workspace org (`isTeamWorkspaceOrg`).
 * ⚖ The ONE reminder (T9; owner 2026-12-07): raised ON READ when the team's schedule is read (the events route serves Schedule,
 *   Lineups and Overview), no scheduled job. Stamped by mig 612's conditional UPDATE BEFORE it is sent (two reads send one; a failed
 *   send loses it rather than doubling it), to the team's CURRENT staff (memberships). Bell only: no preferences row on the coach's
 *   card, push and email off (/legal Redraw §2). Fixed words, no link to a plan or a price.
 * ⚖ The club's "Remind the coaches" reaches only that team's current staff, at most one a day, and names no one to anyone.
 * ⚖ The coach's name is staff, shown on the club's side only, never public (/legal Redraw §1).
 */
import { supabaseAdmin } from './supabase-admin';
import { notify } from './notify';
import { listActiveStaffUserIds } from './coach-membership';
import { isTeamWorkspaceOrg } from './team-workspace-kind';
import { tournamentSpan } from './coach-schedule-view';
import { tournamentToday } from './timezone';
import { isUuid } from './utils';
import { fetchAllIn } from './supabase-paging';
import { trophyPlacingsByEvent } from './club-trophy-placings';
import { isLiveSeasonStatus, liveSeasonOf } from './season-live';
import { hasEnded, readReportAnswer, reminderDue, type CoachTrophyQuestion, type TrophyReportAnswer, type TrophyReportClose } from './trophy-report-rules';
import { finishReminder } from './trophy-report-words';

type OrgLike = { id: string; slug: string; name: string; accountKind?: string | null; planId?: string | null };

type EventRow = {
  id: string; team_id: string; org_id: string; program_year_id: string; name: string; starts_at: string; ends_at: string | null;
  location: string | null; status: string;
};
const EVENT_COLS = 'id, team_id, org_id, program_year_id, name, starts_at, ends_at, location, status';

type ReportRow = {
  event_id: string; answer: TrophyReportAnswer | null; finish_text: string | null; answered_by: string | null; answered_at: string | null;
  reminded_at: string | null; club_reminded_at: string | null; closed_how: TrophyReportClose | null;
};
const REPORT_COLS = 'event_id, answer, finish_text, answered_by, answered_at, reminded_at, club_reminded_at, closed_how';

/** The tournament's last day (the club's day key), by the schedule's own span rule. */
export const lastDayOf = (e: Pick<EventRow, 'starts_at' | 'ends_at'>): string | null =>
  tournamentSpan({ eventType: 'external_tournament', startsAt: e.starts_at, endsAt: e.ends_at })?.end ?? null;

async function reportsFor(eventIds: readonly string[]): Promise<Map<string, ReportRow>> {
  const rows = await fetchAllIn<ReportRow>(eventIds, (chunk, from, to) =>
    supabaseAdmin.from('club_trophy_reports').select(REPORT_COLS).in('event_id', chunk).order('event_id').range(from, to));
  return new Map(rows.map(r => [r.event_id, r]));
}

/** Make sure a report row exists for the event (a reminder or an answer writes onto it). */
async function ensureReport(eventId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_trophy_reports').upsert({ event_id: eventId }, { onConflict: 'event_id', ignoreDuplicates: true });
  if (error) throw error;
}

/** The link a reminder opens: the tournament's own sheet on the team's schedule. */
const sheetLink = (orgSlug: string, teamId: string, eventId: string) => `/${orgSlug}/coaches/teams/${teamId}/schedule?event=${eventId}`;

/** Send the reminder words to the team's current staff. Best effort: the stamp is already down. */
async function remindStaff(org: OrgLike, teamId: string, teamName: string, ev: Pick<EventRow, 'id' | 'name'>): Promise<void> {
  const userIds = await listActiveStaffUserIds(teamId);
  // ⚠ Never an empty list: notify() with no userIds reaches the whole org.
  if (userIds.length === 0) return;
  const { title, body } = finishReminder(teamName, ev.name);
  await notify({ orgId: org.id, eventType: 'trophy_finish_asked', title, body, userIds, link: sheetLink(org.slug, teamId, ev.id), metadata: { eventId: ev.id, teamId } });
}

// ── The coach's side ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * The question for each ended outside tournament in the team's working season, by event id, and the one reminder raised on read.
 * Null on a standalone team or a closed season (nothing is asked there). Never fatal to the caller: it is wrapped where it is read.
 */
export async function coachTrophyQuestions(p: {
  org: OrgLike; team: { id: string; name: string; orgId: string }; programYear: { id: string; status: string };
}): Promise<Record<string, CoachTrophyQuestion> | null> {
  if (isTeamWorkspaceOrg(p.org) || p.team.orgId !== p.org.id || !isLiveSeasonStatus(p.programYear.status)) return null;
  const { data, error } = await supabaseAdmin.from('rep_team_events').select(EVENT_COLS)
    .eq('program_year_id', p.programYear.id).eq('team_id', p.team.id).eq('event_type', 'external_tournament').neq('status', 'cancelled');
  if (error) throw error;
  const today = tournamentToday();
  const ended = ((data ?? []) as EventRow[]).map(e => ({ e, last: lastDayOf(e) })).filter(x => x.last && hasEnded(x.last, today));
  if (ended.length === 0) return {};
  const reports = await reportsFor(ended.map(x => x.e.id));

  // The one reminder (T9): due, unanswered, not closed, never stamped. Stamp first, then send.
  for (const { e, last } of ended) {
    const r = reports.get(e.id);
    if (!last || !reminderDue(last, today) || r?.answer || r?.closed_how || r?.reminded_at) continue;
    try {
      if (!r) await ensureReport(e.id);
      const { data: stamped, error: stampErr } = await supabaseAdmin.from('club_trophy_reports')
        .update({ reminded_at: new Date().toISOString() })
        .eq('event_id', e.id).is('reminded_at', null).is('answer', null).is('closed_how', null).select('event_id');
      if (stampErr) throw stampErr;
      if ((stamped ?? []).length > 0) await remindStaff(p.org, p.team.id, p.team.name, e);
    } catch (err) {
      console.error('[club-trophy-reports] the reminder failed (the schedule went):', err);
    }
  }

  // A closed question reads its finish from the club's trophy case, never from what the coach sent.
  // If that read fails, the closed ones show no card this time (never a wrong one); the open questions still show.
  const closedIds = ended.filter(({ e }) => reports.get(e.id)?.closed_how).map(({ e }) => e.id);
  const placings = await trophyPlacingsByEvent(p.org.id, closedIds).catch((err: unknown) => {
    console.error('[club-trophy-reports] the trophy case read failed (closed cards left out):', err);
    return null;
  });
  const shown = placings ? ended : ended.filter(({ e }) => !closedIds.includes(e.id));

  return Object.fromEntries(shown.map(({ e }) => {
    const r = reports.get(e.id);
    return [e.id, { club: p.org.name, answer: r?.answer ?? null, finishText: r?.finish_text ?? null, closed: r?.closed_how ?? null, placed: placings?.get(e.id) ?? null }];
  }));
}

export type AnswerRefusal = { ok: false; code: 'not_asked' | 'closed' | 'missing' | 'too_long'; field?: string };

/**
 * The coach answers (or changes the answer, or says "Nothing to report"). Only on a club team's ended outside tournament in its
 * working season; refused once the club has closed it. The caller has checked the person is the team's current staff.
 */
export async function answerTrophyQuestion(p: {
  org: OrgLike; teamId: string; programYearId: string; eventId: string; userId: string; input: Record<string, unknown>;
}): Promise<{ ok: true; question: CoachTrophyQuestion } | AnswerRefusal> {
  if (isTeamWorkspaceOrg(p.org) || !isUuid(p.eventId)) return { ok: false, code: 'not_asked' };
  const { data: ev, error } = await supabaseAdmin.from('rep_team_events').select(EVENT_COLS)
    .eq('id', p.eventId).eq('team_id', p.teamId).eq('org_id', p.org.id).eq('event_type', 'external_tournament').maybeSingle();
  if (error) throw error;
  const e = ev as EventRow | null;
  const last = e ? lastDayOf(e) : null;
  if (!e || e.status === 'cancelled' || e.program_year_id !== p.programYearId || !last || !hasEnded(last, tournamentToday())) {
    return { ok: false, code: 'not_asked' };
  }
  const read = readReportAnswer(p.input);
  if (!read.ok) return read;

  await ensureReport(e.id);
  const { data: saved, error: saveErr } = await supabaseAdmin.from('club_trophy_reports')
    .update({ answer: read.answer, finish_text: read.finishText, answered_by: p.userId, answered_at: new Date().toISOString() })
    .eq('event_id', e.id).is('closed_how', null).select(REPORT_COLS);
  if (saveErr) throw saveErr;
  const row = (saved ?? [])[0] as ReportRow | undefined;
  if (!row) return { ok: false, code: 'closed' };
  return { ok: true, question: { club: p.org.name, answer: row.answer, finishText: row.finish_text, closed: row.closed_how, placed: null } };
}

// ── The club's side ────────────────────────────────────────────────────────────────────────────────────────────

/** A coach's answer waiting in "To approve". `answeredAt` is what the club saw (its add and skip are conditional on it, /db). */
export type ReportOffer = {
  eventId: string; teamId: string; teamName: string; event: string; where: string | null; lastDay: string; seasonYear: number | null;
  answer: Exclude<TrophyReportAnswer, 'none'>; finishText: string | null; answeredAt: string; answeredBy: string | null;
};
/** An outside tournament that ended with no answer (Waiting on coaches). */
export type WaitingItem = {
  eventId: string; teamId: string; teamName: string; event: string; where: string | null; lastDay: string; seasonYear: number | null;
  /** The club pressed Remind the coaches in the last day (the database holds the one-a-day limit; the row says "Reminded today"). */
  remindedToday: boolean;
};
const DAY_MS = 24 * 3600 * 1000;

/**
 * The club's two lists: coaches' answers to add, and this season's outside tournaments with none. "This season" is each team's
 * working season (owner 2026-12-07); an answer already sent stays to add even once its season has closed.
 */
export type ReportOfferRead = Omit<ReportOffer, 'answeredBy'> & { answeredById: string | null };
/** An answer as the club's lists read it; a skipped one carries who closed it, when (the Skipped view). */
export type ReportRead = ReportOfferRead & { closedAt?: string; closedById?: string | null };
export async function readClubReports(org: OrgLike): Promise<{ toApprove: ReportOfferRead[]; waiting: WaitingItem[] }> {
  if (isTeamWorkspaceOrg(org)) return { toApprove: [], waiting: [] };
  const [teams, seasons] = await Promise.all([
    supabaseAdmin.from('rep_teams').select('id, name, is_archived').eq('org_id', org.id),
    // Every season, so an answer keeps its year once its season closes (review 2026-12-07); liveSeasonOf picks the working one.
    supabaseAdmin.from('rep_program_years').select('id, team_id, year, status, created_at').eq('org_id', org.id),
  ]);
  if (teams.error) throw teams.error;
  if (seasons.error) throw seasons.error;
  const teamName = new Map((teams.data ?? []).map(t => [t.id as string, t.name as string]));
  const liveTeams = new Set((teams.data ?? []).filter(t => !t.is_archived).map(t => t.id as string));
  const seasonYear = new Map((seasons.data ?? []).map(s => [s.id as string, s.year as number]));
  const liveSeasonIds = [...liveTeams].map(id => liveSeasonOf((seasons.data ?? []).filter(s => s.team_id === id)
    .map(s => ({ id: s.id as string, status: s.status as string, createdAt: s.created_at as string })))?.id).filter((x): x is string => !!x);

  // Answers to add: any season, the event still the club's.
  const toApprove = await answeredReports(org, teamName, seasonYear, 'open');

  // Waiting: this season's ended outside tournaments with no answer and not closed.
  const today = tournamentToday();
  const events = await fetchAllIn<EventRow>(liveSeasonIds, (chunk, from, to) =>
    supabaseAdmin.from('rep_team_events').select(EVENT_COLS).eq('org_id', org.id).eq('event_type', 'external_tournament')
      .neq('status', 'cancelled').in('program_year_id', chunk).order('id').range(from, to));
  const ended = events.filter(e => liveTeams.has(e.team_id)).map(e => ({ e, last: lastDayOf(e) }))
    .filter((x): x is { e: EventRow; last: string } => !!x.last && hasEnded(x.last, today));
  const reports = await reportsFor(ended.map(x => x.e.id));
  const waiting = ended.filter(({ e }) => { const r = reports.get(e.id); return !r?.answer && !r?.closed_how; })
    .map(({ e, last }) => ({
      eventId: e.id, teamId: e.team_id, teamName: teamName.get(e.team_id) ?? '', event: e.name, where: e.location, lastDay: last,
      seasonYear: seasonYear.get(e.program_year_id) ?? null,
      remindedToday: (() => { const at = reports.get(e.id)?.club_reminded_at; return !!at && Date.now() - Date.parse(at) < DAY_MS; })(),
    }))
    .sort((a, b) => b.lastDay.localeCompare(a.lastDay) || a.teamName.localeCompare(b.teamName));

  return { toApprove, waiting };
}

/** The coaches' answers with a finish on the club's (not cancelled) events: open (To approve) or the club's skips (Skipped). */
async function answeredReports(
  org: OrgLike, teamName: ReadonlyMap<string, string>, seasonYear: ReadonlyMap<string, number>, which: 'open' | 'dismissed',
): Promise<ReportRead[]> {
  const q = supabaseAdmin.from('club_trophy_reports')
    .select(`${REPORT_COLS}, closed_by, closed_at, rep_team_events!inner(${EVENT_COLS})`)
    .eq('rep_team_events.org_id', org.id).in('answer', ['champions', 'second', 'third', 'other']);
  const { data, error } = await (which === 'open' ? q.is('closed_how', null) : q.eq('closed_how', 'dismissed'));
  if (error) throw error;
  return ((data ?? []) as unknown as Array<ReportRow & { closed_by: string | null; closed_at: string | null; rep_team_events: EventRow }>)
    .filter(r => r.rep_team_events.status !== 'cancelled')
    .map(r => {
      const e = r.rep_team_events;
      return {
        eventId: e.id, teamId: e.team_id, teamName: teamName.get(e.team_id) ?? '', event: e.name, where: e.location,
        lastDay: lastDayOf(e) ?? '', seasonYear: seasonYear.get(e.program_year_id) ?? null,
        answer: r.answer as Exclude<TrophyReportAnswer, 'none'>, finishText: r.finish_text, answeredAt: r.answered_at!, answeredById: r.answered_by,
        ...(which === 'dismissed' && r.closed_at ? { closedAt: r.closed_at, closedById: r.closed_by } : {}),
      };
    });
}

/** The answers the club skipped (the trophy case's Skipped view, owner 2026-12-07), with who skipped each and when. */
export async function readDismissedReports(org: OrgLike): Promise<ReportRead[]> {
  if (isTeamWorkspaceOrg(org)) return [];
  const [teams, seasons] = await Promise.all([
    supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', org.id),
    supabaseAdmin.from('rep_program_years').select('id, year').eq('org_id', org.id),
  ]);
  if (teams.error) throw teams.error;
  if (seasons.error) throw seasons.error;
  return answeredReports(org, new Map((teams.data ?? []).map(t => [t.id as string, t.name as string])),
    new Map((seasons.data ?? []).map(s => [s.id as string, s.year as number])), 'dismissed');
}

/** "Put it back" on a skipped answer: open again, so it is back in To approve and the coach may change it, as before the skip.
 *  `reopened_at` starts the answer's 12 months afresh (mig 615): the skip's date goes, and an old answer must not be cleared the
 *  next night (build prompt 8C item 4). */
export async function reopenDismissedReport(org: OrgLike, eventId: string): Promise<boolean> {
  const ev = await clubOutsideTournament(org.id, eventId);
  if (!ev || ev.status === 'cancelled') return false;
  const { data, error } = await supabaseAdmin.from('club_trophy_reports')
    .update({ closed_how: null, closed_by: null, closed_at: null, reopened_at: new Date().toISOString() })
    .eq('event_id', ev.id).eq('closed_how', 'dismissed').select('event_id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** One of the club's events, re-read for an action (the club's own, an outside tournament). */
export async function clubOutsideTournament(orgId: string, eventId: unknown): Promise<EventRow | null> {
  if (!isUuid(eventId)) return null;
  const { data, error } = await supabaseAdmin.from('rep_team_events').select(EVENT_COLS)
    .eq('id', eventId).eq('org_id', orgId).eq('event_type', 'external_tournament').maybeSingle();
  if (error) throw error;
  return (data as EventRow | null) ?? null;
}

/** One of the club's outside tournaments that has ended and was not cancelled (what Waiting on coaches lists), or null. */
export async function endedOutsideTournament(orgId: string, eventId: unknown): Promise<EventRow | null> {
  const ev = await clubOutsideTournament(orgId, eventId);
  const last = ev ? lastDayOf(ev) : null;
  return ev && ev.status !== 'cancelled' && last && hasEnded(last, tournamentToday()) ? ev : null;
}

/**
 * Close a report: the club added it, skipped it, or added it itself. Conditional on still open and, when given, on the answer the
 * club saw; "added it itself" only while the coach has not answered (a fresh answer goes to To approve, never closed unseen).
 * An Add CLAIMS the report this way BEFORE its trophy is written (review 2026-12-07), so a coach's change in between refuses the
 * Add instead of leaving a trophy with the old finish and the new answer still offered; a failed write reopens it (`reopenReports`).
 */
export async function closeReport(eventId: string, how: 'added' | 'dismissed' | 'added_by_club', userId: string, seenAnsweredAt?: string): Promise<boolean> {
  if (how === 'added_by_club') await ensureReport(eventId);
  let q = supabaseAdmin.from('club_trophy_reports')
    .update({ closed_how: how, closed_by: userId, closed_at: new Date().toISOString() })
    .eq('event_id', eventId).is('closed_how', null);
  if (seenAnsweredAt !== undefined) q = q.eq('answered_at', seenAnsweredAt);
  if (how === 'added_by_club') q = q.is('answer', null);
  const { data, error } = await q.select('event_id');
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** The club is removing the trophy it added from a coach's answer: the answer waits in Skipped, where it can be put back (owner
 *  2026-12-07). Only an 'added' answer moves, and the coach then reads it as seen, as for any skip. */
export async function skipRemovedAnswer(eventId: string, userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('club_trophy_reports')
    .update({ closed_how: 'dismissed', closed_by: userId, closed_at: new Date().toISOString() })
    .eq('event_id', eventId).eq('closed_how', 'added');
  if (error) throw error;
}

/** Undo this person's claim on reports whose trophy could not be written (only the claim just made: same how, same person). */
export async function reopenReports(eventIds: readonly string[], how: 'added' | 'added_by_club', userId: string): Promise<void> {
  if (eventIds.length === 0) return;
  const { error } = await supabaseAdmin.from('club_trophy_reports')
    .update({ closed_how: null, closed_by: null, closed_at: null })
    .in('event_id', [...eventIds]).eq('closed_how', how).eq('closed_by', userId);
  if (error) console.error('[club-trophy-reports] a claimed report could not be reopened:', error);
}

/** The club's "Skip it" on a coach's answer. */
export async function dismissReport(org: OrgLike, userId: string, input: Record<string, unknown>): Promise<{ ok: true } | { ok: false; code: 'gone' }> {
  const ev = await clubOutsideTournament(org.id, input.eventId);
  if (!ev || typeof input.answeredAt !== 'string') return { ok: false, code: 'gone' };
  return (await closeReport(ev.id, 'dismissed', userId, input.answeredAt)) ? { ok: true } : { ok: false, code: 'gone' };
}

/**
 * The club's "Remind the coaches" on a Waiting row: the same fixed words to that team's current staff, at most one a day (held by
 * the database's conditional UPDATE). Refused once the coach has answered or the club closed it.
 */
export async function remindCoaches(org: OrgLike, userId: string, input: Record<string, unknown>): Promise<{ ok: true } | { ok: false; code: 'gone' | 'today' | 'no_staff' }> {
  if (isTeamWorkspaceOrg(org)) return { ok: false, code: 'gone' };
  const ev = await endedOutsideTournament(org.id, input.eventId);
  if (!ev) return { ok: false, code: 'gone' };
  // A team with nobody to reach is said so, and the day's one reminder is not spent on it (review 2026-12-07).
  if ((await listActiveStaffUserIds(ev.team_id)).length === 0) return { ok: false, code: 'no_staff' };
  await ensureReport(ev.id);
  const dayAgo = new Date(Date.now() - DAY_MS).toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophy_reports')
    .update({ club_reminded_at: new Date().toISOString(), club_reminded_by: userId })
    .eq('event_id', ev.id).is('answer', null).is('closed_how', null)
    .or(`club_reminded_at.is.null,club_reminded_at.lt.${dayAgo}`).select('event_id');
  if (error) throw error;
  if ((data ?? []).length === 0) {
    const r = (await reportsFor([ev.id])).get(ev.id);
    return { ok: false, code: r?.answer || r?.closed_how ? 'gone' : 'today' };
  }
  const { data: team, error: tErr } = await supabaseAdmin.from('rep_teams').select('name').eq('id', ev.team_id).maybeSingle();
  if (tErr) throw tErr;
  try { await remindStaff(org, ev.team_id, (team?.name as string | undefined) ?? '', ev); }
  catch (err) { console.error('[club-trophy-reports] the club reminder failed to send (stamped):', err); }
  return { ok: true };
}
