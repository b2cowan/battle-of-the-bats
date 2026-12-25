import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { notify } from './notify';
import { getFamilySuppressionList, sendFamilyEmail } from './family-email';
import { readClubEmailOrg, systemMailFace, type ClubEmailOrg } from './club-email-context';
import type { FamilyEmailFace } from './email-club-identity';
import { utcToZonedInputs } from './timezone';
import { isVisibleToFamilies, verifiedLinksReachingRepTeam } from './family-access';
import { fetchAllIn, inParallel } from './supabase-paging';
import { pausedAmong } from './notice-email-choice';
import { reachFamilies, type TeamFamilies } from './club-schedule-family-reach';
import { familyNoticeReason, familySummary, runsAs, type FamilyRun, type FamilyRunKind, type FamilySummary } from './club-schedule-family-words';
import { changeGroups, type EmailWords } from './club-schedule-words';

/**
 * TELLING A REP TEAM'S FAMILIES that the club changed their practices (Scheduling end to end Stage 8, S8·1 to S8·5).
 *
 * ⚖ It keeps the FAMILY sender (`sendFamilyEmail`: the club's unsubscribe list, a working unsubscribe link, the club's face and
 * reply line) and the coach notice's own recipients (`verifiedLinksReachingRepTeam` — a verified link whose child is on the
 * team's live, non-call-up roster). It writes NO second copy of who counts: the rule is `reachFamilies`, the read is the one
 * the coach's own change already uses. What is new is the MESSAGE: one summary per team (`familySummary`), because the coach
 * notice describes one practice.
 *
 * ⚠ MIRRORED: `notifyFamiliesOfGameUpdate` gates on `isVisibleToFamilies(team.schedule_visibility)` and so does this; change who
 * is told in one, change the other (and the coach events route's `familiesSeeSchedule` with them).
 *
 * Fire-and-forget after the step has committed, in its own try, and it never throws: a failed notice must not turn a landed
 * send into an error (the house-league half's rule). In-app and email only; no push (the delivery runbook is open).
 */

export interface ToldTeam {
  teamId: string; teamName: string; runs: readonly FamilyRun[]; families: TeamFamilies;
  /** Never given this team's bell: the person who acted and the staff the club's own send has already told (a coach who is also a
   *  linked parent gets the coach's copy and no second bell; their email is untouched, as a coach's own change leaves it). */
  skipBellUserIds: readonly string[];
}

/** Each team's families for this send, read once: the closed ones, the people reached, the children not connected. */
export async function readRepFamilies(orgId: string, teamIds: readonly string[]): Promise<{ byTeam: Map<string, TeamFamilies>; suppressed: Set<string> }> {
  const byTeam = new Map<string, TeamFamilies>();
  const ids = [...new Set(teamIds)];
  if (!ids.length) return { byTeam, suppressed: new Set() };
  const [teams, roster, suppressed] = await Promise.all([
    fetchAllIn<{ id: string; schedule_visibility: string | null }>(ids, (c, a, b) => supabaseAdmin
      .from('rep_teams').select('id, schedule_visibility').eq('org_id', orgId).in('id', c).order('id').range(a, b)),
    fetchAllIn<{ team_id: string; child_id: string | null }>(ids, (c, a, b) => supabaseAdmin
      .from('rep_roster_players').select('team_id, child_id').in('team_id', c).neq('status', 'callup').order('id').range(a, b)),
    getFamilySuppressionList(orgId),
  ]);
  const visibility = new Map(teams.map(t => [t.id, t.schedule_visibility]));
  const rosterOf = new Map<string, string[]>();
  for (const r of roster) if (r.child_id) (rosterOf.get(r.team_id) ?? rosterOf.set(r.team_id, []).get(r.team_id)!).push(r.child_id);
  await inParallel(ids.filter(id => visibility.has(id)), 5, async id => {
    const open = isVisibleToFamilies(visibility.get(id));
    const links = open ? await verifiedLinksReachingRepTeam<{ user_id: string | null; invited_email: string }>(id, 'user_id, invited_email') : [];
    byTeam.set(id, reachFamilies({
      open, rosterChildIds: rosterOf.get(id) ?? [],
      links: links.map(l => ({ userId: l.user_id, email: l.invited_email, childId: l.childId })),
      suppressed, paused: await pausedAmong(links.map(l => l.user_id)),
    }));
  });
  return { byTeam, suppressed };
}

/**
 * The family's email as the Send window's email level shows it: the same words the real email carries. The footer is NOT in
 * these words: the window draws it under the club's band from the real email's own words (`familyEnvelopeFooterWords` with
 * `familyNoticeReason`), unsubscribe line included — a sample must never promise a footer the email does not carry, nor hide
 * the one it does (/legal, Privacy §12).
 */
export function familySample(p: { teamName: string; summary: FamilySummary }): EmailWords {
  return {
    subject: p.summary.title,
    greeting: p.teamName,
    paragraphs: [],
    lists: [{ title: p.summary.intro, items: p.summary.lines }],
    link: { label: NOTICE_CTA, path: '' },
    outro: null,
  };
}

/**
 * What the family email wears around its words, read once for the Send window's sample: the club's band (null when the email
 * would go plain) and the club's reply line — from the same face the real send reads. Never throws: a face that can't be built
 * is the plain look, as the email goes.
 */
export async function familyEmailFace(org: ClubEmailOrg): Promise<FamilyEmailFace> {
  try {
    const face = await systemMailFace(org);
    return { orgName: org.name, club: face?.club ?? null, replyLine: face?.replyLine ?? null };
  } catch (err) {
    console.error('[club-schedule-family-tell] the family email’s look could not be read (the sample shows it plain):', err);
    return { orgName: org.name, club: null, replyLine: null };
  }
}

/** The notice's fixed words, once: the real email and the window's sample both read them, so the sample can never differ.
 *  (The list's heading is the summary's own `intro`: "Practice changes", or a game's words, C2.) */
const NOTICE_CTA = 'See the full schedule';
const teamLink = (teamId: string) => `/family/teams/${teamId}`;

/** An empty tally; a function because `tellRepFamilies` fills the one it makes. */
export const noneTold = (): FamiliesTold => ({ emailed: 0, failed: 0, byTeam: new Map() });

export interface FamiliesTold { emailed: number; failed: number; byTeam: Map<string, { emailed: number; failed: number }> }

/**
 * One bell and one email per person, per team their child is on. The email goes to every address not on the club's
 * unsubscribe list — the list is checked again inside the sender.
 */
export async function tellRepFamilies(p: {
  org: ClubEmailOrg;
  teams: readonly ToldTeam[];
  suppressed: Set<string>;
}): Promise<FamiliesTold> {
  const told = noneTold();
  try {
    const mine = p.teams.map(t => ({ t, summary: familySummary(t.teamName, t.runs) })).filter((x): x is { t: ToldTeam; summary: FamilySummary } => !!x.summary && !x.t.families.closed);
    if (!mine.length) return told;
    const face = await systemMailFace(p.org);
    const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? '';
    for (const { t, summary } of mine) {
      const link = teamLink(t.teamId);
      const userIds = t.families.bellUserIds.filter(id => !t.skipBellUserIds.includes(id));
      if (userIds.length) {
        await notify({ orgId: p.org.id, eventType: 'family_game_update', title: summary.title, body: summary.body, link, userIds })
          .catch(err => console.error('[club-schedule-family-tell] a bell failed (the send went):', err));
      }
    }
    const sends = mine.flatMap(({ t, summary }) => t.families.emails.map(to => ({ t, summary, to })));
    const results = await inParallel(sends, 8, s => sendFamilyEmail({
      kind: 'family_game_update', orgId: p.org.id, to: s.to, subject: s.summary.title, suppressed: p.suppressed,
      content: {
        teamName: s.t.teamName, orgName: p.org.name, title: s.summary.title, body: s.summary.intro, list: s.summary.lines,
        cta: { href: `${appUrl}${teamLink(s.t.teamId)}`, label: NOTICE_CTA },
        reason: familyNoticeReason(s.t.teamName), club: face?.club, replyLine: face?.replyLine,
      },
      replyTo: face?.replyTo,
    }).catch(err => { console.error('[club-schedule-family-tell] one family’s email failed:', err); return { status: 'provider_error' as const }; }));
    sends.forEach((s, i) => {
      const r = results[i].status;
      const row = told.byTeam.get(s.t.teamId) ?? { emailed: 0, failed: 0 };
      if (r === 'sent') row.emailed += 1; else if (r !== 'suppressed') row.failed += 1;
      told.byTeam.set(s.t.teamId, row);
    });
    // A parent who paused notifications heard nothing: counted as not reached, unless they are staff this send already counted.
    for (const { t } of mine) {
      const held = t.families.heldUserIds.filter(id => !t.skipBellUserIds.includes(id)).length;
      if (!held) continue;
      const row = told.byTeam.get(t.teamId) ?? { emailed: 0, failed: 0 };
      told.byTeam.set(t.teamId, { ...row, failed: row.failed + held });
    }
    told.emailed = [...told.byTeam.values()].reduce((n, x) => n + x.emailed, 0);
    told.failed = [...told.byTeam.values()].reduce((n, x) => n + x.failed, 0);
  } catch (err) {
    console.error('[club-schedule-family-tell] the families’ notice failed (the send went):', err);
  }
  return told;
}

/**
 * S8·5: a coach's own hand-back and take-back, and the club's ACCEPTED money-back hand-back, tell the team's families the same
 * summary through the same reader and the same sender. The caller names only WHEN: a family hears the day and the time of each
 * practice that came off (or back on), never the club's answer, a figure or the coach's reason — nothing else is passed in.
 * The person who acted is never told (the coach's own notice rule). Best-effort, after the step committed; never throws.
 */
export async function tellFamiliesOfPractices(p: {
  orgId: string; teamId: string; teamName: string; actorUserId: string;
  kind: Extract<FamilyRunKind, 'cancelled' | 'back_on'>;
  /** The practices' start instants (ISO). */
  startsAt: readonly string[];
}): Promise<FamiliesTold> {
    try {
    const when = p.startsAt.filter(iso => Number.isFinite(Date.parse(iso)));
    if (!when.length) return noneTold();
    // C2: one that is the team's home game on the club's time (Session B; a game hands back on its own) is told as the game it
    // is, with its opponent — read here, so every caller (hand back, take back, the club's Accept) says it the same way.
    // Paged (a season's hand-back can name a hundred instants). A failed read still tells the families — as practices, which is
    // how this notice read before C2.
    const games = await fetchAllIn<{ starts_at: string; opponent: string | null }>(when, (c, a, b) => supabaseAdmin.from('rep_team_events')
      .select('starts_at, opponent').eq('org_id', p.orgId).eq('team_id', p.teamId).not('club_schedule_slot_id', 'is', null)
      .eq('event_type', 'league_game').in('starts_at', c).order('id').range(a, b))
      .catch(err => { console.error('[club-schedule-family-tell] the home games could not be read (told as practices):', err); return []; });
    const gameAt = new Map(games.map(g => [Date.parse(g.starts_at), (g.opponent ?? '').trim() || null]));
    const clockOf = (ms: number) => { const z = utcToZonedInputs(new Date(ms).toISOString()); return { day: z.date, time: z.time }; };
    // A cancelled or restored practice is said by its day and time, so the place is left out and runs merge on the time alone.
    const groups = changeGroups(when.map(iso => {
      const ms = Date.parse(iso);
      return { kind: 'handed_back' as const, startMs: ms, endMs: ms, place: '', ...(gameAt.has(ms) ? { game: { opponent: gameAt.get(ms) ?? null } } : {}) };
    }), clockOf);
    const [org, read] = await Promise.all([readClubEmailOrg(p.orgId), readRepFamilies(p.orgId, [p.teamId])]);
    const families = read.byTeam.get(p.teamId);
    if (!families) return noneTold();
    return await tellRepFamilies({
      org, suppressed: read.suppressed,
      teams: [{ teamId: p.teamId, teamName: p.teamName, runs: runsAs(p.kind, groups), families, skipBellUserIds: [p.actorUserId] }],
    });
  } catch (err) {
    console.error('[club-schedule-family-tell] the families’ notice of a hand-back failed (it went through):', err);
    return noneTold();
  }
}
