import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import type { AuthContextWithRole } from './api-auth';
import { getRepTeamGroups, resolvePersonNamer } from './db';
import { sendFamilyEmail, sendFamilyEmailBatch, type FamilySendResult } from './family-email';
import { loadFamilyAudience, loadHouseholdReach, type FamilyAudienceWorld } from './families-read';
import { levelSendsOnly, type LevelLogReader } from './families-emails-log';
import {
  audienceChoices, familyAudience, familyCounts, isLiveRegStatus, isSeasonDoorScope, parseScope, resolveLevelScope, scopeNeedsPick, scopeSeasonId,
  type AudienceChoices, type AudienceFamily, type AudiencePerson, type EmailLevel, type FamilyAudience, type FamilyAudienceScope,
} from './families-audience';
import { familyKindAllowed, isLevelLead, offeredLevels, type ClubWindowKinds, type Seat } from './club-group-email-rules';
import { coachCopyWords, headCoachesToCopy, sendClubInboxCopy, sendCoachCopies, type CopiedCoach } from './families-email-coaches';
import { senderName } from './families-coach-ask';
import { clubEmailFacts, clubPublicContact } from './club-email-context';
import { replyFacts } from './club-reply-choices';
import { SAY as CW, type ReplyChoices } from './club-group-email-words';
import { namesColleagueAudience } from './club-group-email-rules';
export type { EmailLevel } from './families-audience';
import { familyReplyPlan, type ClubEmailFacts } from './email-club-identity';
import {
  CLUB_EMAIL_CAP, CLUB_EMAIL_STOPPED_AFTER_MS, FAMILY_EMAIL_WORDS as W, FAMILY_MESSAGE_REASON, FAMILY_MESSAGE_WORDS as MW,
  SEASON_EMAIL_WORDS as SW, familiesNamed, seasonEmailReason,
} from './families-words';
import { writeOrgAudit } from './org-audit';
import { seasonState } from './house-league-season';
import { secondParentsOf } from './league-second-parent';
import { formButtonLinksOrNone } from './club-form-email-links';
import { orderTeams, placeOr } from './team-order';
import { readTeamPlacesByIds } from './team-order-server';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * EMAIL FAMILIES (Club Tier Stage 7c — Asks 6 and 7, option A each; drawing 4; owner answers 2026-10-22 to the build
 * prompt's Put to the owner 1–6). The club emails every family, some rep teams' families or one house-league season's,
 * through the one club send window (the 2026-10-11 ruling):
 *
 *   · WHO — `familyAudience` (lib/families-audience.ts), ONE function for the preview, the lime's number, the server's
 *     re-count on the press and the send. Each family once; opted-out families counted, never sent to; the sender never
 *     a recipient. The press re-counts and refuses ('changed') when the number differs from the one the sender saw.
 *   · THE CLAIM before a single email — `family_email_claim` (mig 347, by bucket since 385): a per-club lock, a second
 *     press within a minute refused 'just_sent', a fourth in any rolling 24 hours refused 'cap' with when the next can
 *     go. The claim IS the log row (the Emails tab), deleted when the send reached nobody so a failed send never spends
 *     the allowance.
 *   · THE SEND — family mail ONLY through the choke point (`sendFamilyEmailBatch`, lib/family-email.ts: the suppression
 *     check and each family's own unsubscribe footer), the provider's batches of 100, all of it inside the request (owner,
 *     Put to the owner 3: work after the response is not kept alive on this host). Replies go to the sender. The row's
 *     counts move as each batch goes, so a send the server never finished reads "Stopped at x of y" (Put to the owner 4).
 *   · THE HEAD COACHES' COPY — colleague mail, in its own file (lib/families-email-coaches.ts), never this one.
 *
 * ⚖ A HOUSE-LEAGUE SEASON USES THIS SAME ENGINE (Club Tier Stage 9d-1, owner 9d1·1–12, 2026-10-26): `deliverFamilyEmail`
 * is the one send for both doors. The SCOPE decides three things — the allowance (a scope with a season counts toward
 * that season's own three, from either door: the claim's bucket), the footer ("registered in {season}", 9d1·11) and the
 * label. Each family an email goes to is recorded with how it went (`family_email_recipients`: people and last name,
 * never addresses), so a stopped email can "Send to the N it missed" (9d1·10) — the same row and words, never counted.
 * A one-family message (`messageOneFamily`) is the household door both Families and a season use; it never counts toward
 * a season's three (9d1·5).
 *
 * ⚠ Email only: no notice, no push, no chat, no family login.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

/** Whose three an email counts toward, and how many it has spent in the last 24 hours. */
export interface EmailAllowance {
  /** Emails of this bucket in the last 24 hours (at most the cap; a reader needs no more). */
  used: number;
  capped: boolean;
  /** When the next can go, once capped. */
  nextAt: string | null;
}

/** What the window shows for one choice of Who. */
export interface FamilyEmailPreview {
  choices: AudienceChoices;
  scope: FamilyAudienceScope;
  families: number;
  optedOut: number;
  /** One to three opted-out families named ("the Dubois family"), else null. */
  optedOutNamed: string | null;
  senderSkipped: boolean;
  /** Head coaches a copy would go to for this choice (0 for a season, or when none can be reached). */
  coaches: number;
  /** This choice's children with no family on file ("Nobody to send to"). */
  noFamily: number;
  lastSent: { at: string; by: string | null; subject: string; families: number } | null;
  /** The allowance this choice counts toward: the club's, or the picked season's (9d1·6). */
  cap: EmailAllowance;
  /** The season this choice counts toward, named (null for a club-wide choice). */
  season: { id: string; name: string } | null;
  orgName: string;
  reason: string;
  /** The sender may open the Families book: "Families from a list" and the "Show them" link are theirs (Communications ask 3). */
  holdsBook?: boolean;
  /** Stage 2b: the level picked (a `level` choice), with how many live teams it has. */
  level?: { id: string; name: string; teams: number } | null;
  /** Stage 2b: the sender is a level lead — their window offers their level(s) only and always replies to the club. */
  lead?: boolean;
  /** Club seats Stage 3, ruling 4: the sender holds Website and announcements — "Every family" only, counts and no names; they
   *  choose where replies go (and the window says, before Send, that their own address goes to every family). */
  site?: boolean;
  /** The club's face and the reply line the email will carry (S3b): the sample draws its band and foot from these. */
  club: ClubEmailFacts | null;
  replyLine: string;
  /** Where replies can go (R2–R4): the window's switch and its inbox tick. `replyLineClub` is the envelope's reply line in club mode. */
  replies: ReplyChoices;
  replyLineClub: string | null;
}

function noFamilyIn(world: FamilyAudienceWorld, scope: FamilyAudienceScope): number {
  if (scope.kind === 'every') return world.noFamily.length;
  // A list names families that exist; the children with no family on file are a different list, with nobody to email.
  if (scope.kind === 'list') return 0;
  if (scope.kind === 'teams') {
    const ids = new Set(scope.teamIds);
    return world.noFamily.filter(c => c.source === 'rep_roster' && ids.has(c.groupId)).length;
  }
  // A season scope: its own registrations with no person, judged by the audience's own rule.
  const orphan: AudiencePerson = { personId: '', email: '', lists: [], roster: [], league: [], coGuardians: [], seasonRows: world.unattachedLeague };
  return familyAudience([orphan], scope, new Set(), null).optedOutFamilies.reduce((n, f) => n + f.children.length, 0);
}

const AUDIENCE_LABEL_MAX = 500;
const clip = (label: string) => (label.length > AUDIENCE_LABEL_MAX ? `${label.slice(0, AUDIENCE_LABEL_MAX - 1)}…` : label);

/** A season's name, from any registration of it the world holds. */
function seasonNameIn(people: readonly AudiencePerson[], seasonId: string): string | null {
  for (const p of people) {
    const s = p.seasonRows?.find(r => r.seasonId === seasonId);
    if (s) return s.seasonName;
  }
  return null;
}

/** The audience in words, as the log's To and the coach copy name it (a club-wide choice, or a whole season). */
function audienceLabel(people: readonly AudiencePerson[], scope: FamilyAudienceScope): string {
  if (scope.kind === 'every') return W.audienceEvery;
  if (scope.kind === 'list') return W.audienceList(scope.list);
  if (scope.kind === 'teams') {
    const names = new Map(people.flatMap(p => p.roster.filter(r => r.current).map(r => [r.teamId, r.teamName] as const)));
    // The log's To holds up to 500 characters (mig 347): a long run of team names ends in an ellipsis rather than a refused send.
    return clip(W.audienceTeams(scope.teamIds.map(id => names.get(id)).filter((n): n is string => !!n).sort((a, b) => a.localeCompare(b)))) || W.teams;
  }
  // A whole season: the season's own words; Families › Emails prefixes the season's name.
  return SW.everyone;
}

const familyAddresses = (a: FamilyAudience) => new Set(a.families.flatMap(f => f.addresses));

/** The bucket's emails in the allowance's window, oldest first (bounded — never the club's whole log). `seasonId` null:
 *  the club's own (no season). */
export async function emailAllowance(orgId: string, seasonId: string | null): Promise<EmailAllowance> {
  const dayAgo = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  let q = supabaseAdmin.from('family_email_sends').select('sent_at').eq('org_id', orgId).gt('sent_at', dayAgo);
  q = seasonId ? q.eq('season_id', seasonId) : q.is('season_id', null);
  const { data, error } = await q.order('sent_at', { ascending: true }).limit(CLUB_EMAIL_CAP * 4);
  if (error) throw error;
  const rows = data ?? [];
  if (rows.length < CLUB_EMAIL_CAP) return { used: rows.length, capped: false, nextAt: null };
  const oldest = rows[rows.length - CLUB_EMAIL_CAP];
  return { used: CLUB_EMAIL_CAP, capped: true, nextAt: new Date(new Date(oldest.sent_at).getTime() + 24 * 3600 * 1000).toISOString() };
}

/** "Last sent …": the newest email that reached a family (one that reached nobody is not it; one still going counts from
 *  its first batch). `seasonId`: that season's own (its door); undefined: any (the club's door). */
export async function lastFamilyEmail(orgId: string, seasonId?: string): Promise<FamilyEmailPreview['lastSent']> {
  let q = supabaseAdmin.from('family_email_sends')
    // An email whose words the clock deleted (12 months, mig 492) has no subject to show: Last sent reads the newest with words.
    .select('sent_at, sent_by, subject, reached_count').eq('org_id', orgId).gt('reached_count', 0).is('words_cleared_at', null);
  if (seasonId) q = q.eq('season_id', seasonId);
  const { data, error } = await q.order('sent_at', { ascending: false }).limit(1);
  if (error) throw error;
  const row = data?.[0];
  if (!row) return null;
  const nameOf = await resolvePersonNamer(orgId, [row.sent_by]);
  return { at: row.sent_at, by: nameOf(row.sent_by), subject: row.subject, families: row.reached_count };
}

// ── A level as an audience (Team Structure Stage 2b, ruling k; legal conditions 2 and 3) ─────────────────────────────────

/**
 * The levels THIS seat may pick (`offeredLevels`, the one rule the coach window asks too), each with its LIVE teams (never an
 * archived one), in the club's order — read on this request, so a lead's level and its teams are the server's answer every
 * time (legal condition 3). A seat that emails no level reads nothing; a lead reads only their own levels' teams.
 */
export async function offeredEmailLevels(orgId: string, seat: Seat): Promise<EmailLevel[]> {
  if (seat.levels === null) return [];
  let teamsRead = supabaseAdmin.from('rep_teams').select('id, group_id').eq('org_id', orgId).eq('is_archived', false).not('group_id', 'is', null);
  if (isLevelLead(seat) && !seat.levels.every) teamsRead = teamsRead.in('group_id', [...seat.levels.own]);
  const [groups, teams] = await Promise.all([getRepTeamGroups(orgId), teamsRead]);
  if (teams.error) throw teams.error;
  const levels = groups.map(g => ({
    id: g.id, name: g.name, teamIds: (teams.data ?? []).filter(t => t.group_id === g.id).map(t => t.id as string).sort(),
  }));
  return offeredLevels(seat, levels, l => l.teamIds.length > 0);
}

type Refusal = { status: number; body: Record<string, unknown> };

/** A `level` request as the `teams` scope it stands for, or the refusal. A level that is not offered to this seat — another
 *  club's, an invented id, one a lead doesn't run — is the same 403, which never confirms that the level exists. */
function resolveLevel(scope: FamilyAudienceScope, offered: readonly EmailLevel[]):
  { scope: FamilyAudienceScope; level: EmailLevel | null } | Refusal {
  const r = resolveLevelScope(scope, offered);
  if (!('refuse' in r)) return r;
  return r.refuse === 'level_required'
    ? { status: 400, body: { error: W.pickLevel, code: 'level_required' } }
    : { status: 403, body: { error: CW.notOffered, code: 'not_offered' } };
}

/** The reason a family is getting it, completing "Sent by {club} because …": a season's email names the season. */
export const reasonFor = (seasonName: string | null) => (seasonName ? seasonEmailReason(seasonName) : FAMILY_MESSAGE_REASON);

/** `holdsBook`: the sender may open the Families book. Only then are its lists offered (Communications ask 3) and the
 *  window's "Show them" link drawn (it lands in Families). `seat` (Stage 2b): which levels this sender may pick; a LEVEL LEAD's
 *  answer is counts only — no other choice, no family named, no club-wide Last sent. A `level` choice not offered is refused. */
export async function familyEmailPreview(ctx: AuthContextWithRole, asked: FamilyAudienceScope, opts: {
  holdsBook: boolean;
  seat?: Seat;
  /** Which audiences the club's window offers this sender (`clubWindowKinds`): 'every' = Website and announcements. */
  kinds?: ClubWindowKinds;
} = { holdsBook: true }): Promise<FamilyEmailPreview | Refusal> {
  const lead = !!opts.seat && isLevelLead(opts.seat);
  // ⚖ Club seats Stage 3, ruling 4 (owner 2026-12-21): the website holder's answer is counts only, as a lead's: no list, no
  // club-wide Last sent (it could name another audience's subject), no family named. `asLead` = the lead's own level email.
  const site = opts.kinds === 'every';
  const counts = lead || site;
  const asLead = lead && asked.kind === 'level';
  const seasonId = scopeSeasonId(asked);
  const [world, lastSent, cap, club, sender, clubContact, levels] = await Promise.all([
    loadFamilyAudience(ctx.org.id, ctx.org.slug, { lists: opts.holdsBook && !counts }), counts ? null : lastFamilyEmail(ctx.org.id),
    emailAllowance(ctx.org.id, seasonId || null),
    clubEmailFacts(ctx.org), senderName(ctx).catch(() => null), clubPublicContact(ctx.org.id),
    opts.seat ? offeredEmailLevels(ctx.org.id, opts.seat) : [],
  ]);
  const resolved = resolveLevel(asked, levels);
  if ('status' in resolved) return resolved;
  const { scope, level } = resolved;
  const senderEmail = ctx.user.email ?? null;
  // A lead is offered their level and nothing else: no other choice is counted, so no count or team name leaves the server.
  const choices = audienceChoices(world.people, world.suppressed, senderEmail, levels, { levelsOnly: lead && !site, everyOnly: site });
  // Some rep teams in the club's one order, banded by level and age group (Team Structure Stage 3b, tab 6; ruling g). A lead's
  // choices hold no team. A failed read costs the order, never the list.
  if (choices.teams.length > 0) {
    const placed = await readTeamPlacesByIds(ctx.org, choices.teams.map(t => t.teamId))
      .catch(e => { console.error('[families-email] the team order could not be read:', e); return null; });
    const placeOf = (t: { teamId: string; teamName: string }) => placeOr(placed?.places, t.teamId, t.teamName);
    choices.teams = orderTeams(choices.teams, placeOf, !!placed?.ordered).map(t => ({ ...t, place: placeOf(t) }));
    choices.teamsOrdered = !!placed?.ordered;
    choices.teamsHaveLevels = !!placed && placed.levels.length > 0;
  }
  const audience = familyAudience(world.people, scope, world.suppressed, senderEmail);
  // A house-league season copies no head coach: its audience names no rep team, so this reads nobody.
  const coaches = await headCoachesToCopy(ctx.org.id, audience.coachTeamIds, ctx.user.id, familyAddresses(audience));
  const seasonName = seasonId ? seasonNameIn(world.people, seasonId) : null;
  // The picker names each season's state the way the season's own pages do ("Registration closed", "Finished"): every
  // status is offered now (9d1·6), so the sender can tell a running season from a finished one.
  if (choices.seasons.length > 0) {
    const { data } = await supabaseAdmin.from('league_seasons')
      .select('id, status, season_start_date, season_end_date, registration_open_at, registration_close_at, registration_closed_at')
      .eq('org_id', ctx.org.id).in('id', choices.seasons.map(s => s.seasonId));
    const byId = new Map((data ?? []).map(s => [s.id as string, s]));
    choices.seasons = choices.seasons.map(s => {
      const row = byId.get(s.seasonId);
      return row ? {
        ...s, label: seasonState({
          status: row.status, seasonStartDate: row.season_start_date, seasonEndDate: row.season_end_date,
          registrationOpenAt: row.registration_open_at, registrationCloseAt: row.registration_close_at, registrationClosedAt: row.registration_closed_at,
        }).label,
      } : s;
    });
  }
  return {
    // The scope as asked (a level stays a level, so the window keeps its row), and the level it named.
    choices, scope: asked,
    level: level ? { id: level.id, name: level.name, teams: level.teamIds.length } : null,
    families: audience.families.length, optedOut: audience.optedOut,
    // A lead has no Families book (ask l): a number, never a family.
    optedOutNamed: counts ? null : familiesNamed(audience.optedOutFamilies.map(f => f.familyName)), senderSkipped: audience.senderSkipped,
    coaches: coaches.length, noFamily: noFamilyIn(world, scope),
    lastSent, cap, season: seasonId && seasonName ? { id: seasonId, name: seasonName } : null,
    orgName: ctx.org.name, reason: reasonFor(seasonName), holdsBook: opts.holdsBook && !counts, lead: asLead || (lead && !site), site,
    // A lead sends as the club (ruling k): their sample carries the club's reply line, never their own.
    club, replyLine: asLead || (lead && !site)
      ? familyReplyPlan({ kind: 'system', clubName: ctx.org.name, clubContact }).line
      : familyReplyPlan({ kind: 'person', clubName: ctx.org.name, senderEmail, senderName: sender }).line,
    ...replyFacts(ctx.org.name, clubContact, senderEmail),
  };
}

export type FamilyEmailResult =
  | {
    ok: true; families: number; reached: number; failed: number; optedOut: number; coaches: number;
    /** The email's row, for "Open the email". */
    sendId: string | null;
    /** The families it couldn't reach, named when one to three ("the Rossi and Nguyen families"). */
    missedNamed: string | null;
    /** Stage 2b: the level it went to, when a level was picked. */
    level?: { id: string; name: string };
  }
  | { ok: false; status: number; body: Record<string, unknown> };

const refuse = (status: number, error: string, code: string, extra: Record<string, unknown> = {}): FamilyEmailResult =>
  ({ ok: false, status, body: { error, code, ...extra } });

type RecipientStatus = 'pending' | 'sent' | 'failed' | 'opted_out';

/** One family's outcome from the results so far: reached (an address accepted — 'skipped' is a transport switched off
 *  here, not a failure), failed (every address decided, none accepted), else still pending. The same rule as
 *  `familyCounts`. */
function familyStatus(f: AudienceFamily, results: ReadonlyMap<string, FamilySendResult>): RecipientStatus {
  const statuses = f.addresses.map(a => results.get(a)?.status);
  if (statuses.some(s => s === 'sent' || s === 'skipped')) return 'sent';
  return statuses.every(s => s !== undefined) ? 'failed' : 'pending';
}

/** Move each recipient row to its family's status, writing only what changed since the last batch. */
async function recordOutcomes(ids: readonly string[], families: readonly AudienceFamily[], results: ReadonlyMap<string, FamilySendResult>, known: RecipientStatus[]) {
  const moves = new Map<RecipientStatus, string[]>();
  families.forEach((f, i) => {
    const s = familyStatus(f, results);
    if (s === known[i]) return;
    known[i] = s;
    moves.set(s, [...(moves.get(s) ?? []), ids[i]]);
  });
  for (const [status, list] of moves) {
    const { error } = await supabaseAdmin.from('family_email_recipients')
      .update({ status, updated_at: new Date().toISOString() }).in('id', list);
    if (error) console.error('[families-email] a family\'s outcome was not recorded (the send goes on):', error.message);
  }
}

/**
 * Where replies go and whether the club's inbox gets a copy (Club Communications R2–R4, 2026-11-17). A send that carries neither
 * field keeps the shipped behaviour (replies to the sender, no copy). The window (Session 3) sends `replyTo` whenever the club has
 * a public contact, so club mode is what a sender gets unless they choose "Replies come to me". Club mode and the copy need the
 * club's public contact; without one they are refused, never quietly switched (T21).
 */
export interface FamilyReply { mode: 'club' | 'sender'; contact: string | null; copy: boolean }
export async function familyReplyChoice(ctx: AuthContextWithRole, body: Record<string, unknown>): Promise<FamilyReply | FamilyEmailResult> {
  const mode = body.replyTo === 'club' ? 'club' : 'sender';
  const copy = body.copyClub === true;
  const contact = mode === 'club' || copy ? await clubPublicContact(ctx.org.id) : null;
  if ((mode === 'club' || copy) && !contact) return refuse(409, CW.noClubContact, 'no_club_contact');
  return { mode, contact, copy };
}

/** The reply line the family envelope carries, by the send's mode: the sender (shipped), or the club (the shipped system
 *  variant, "Reply to this email to reach {Club}."). */
function replyPlanFor(ctx: AuthContextWithRole, reply: Pick<FamilyReply, 'mode' | 'contact'>, senderEmail: string | null, sender: string | null) {
  return reply.mode === 'club'
    ? familyReplyPlan({ kind: 'system', clubName: ctx.org.name, clubContact: reply.contact })
    : familyReplyPlan({ kind: 'person', clubName: ctx.org.name, senderEmail, senderName: sender });
}

/** The subject and message, as both doors read them from a body. */
export function emailWords(body: Record<string, unknown>): { subject: string; message: string } | { error: string; code: string } {
  const subject = typeof body.subject === 'string' ? body.subject.replace(/\s*[\r\n]+\s*/g, ' ').trim() : '';
  const message = typeof body.body === 'string' ? body.body.trim() : '';
  if (!subject) return { error: W.needSubject, code: 'subject' };
  if (!message) return { error: W.needMessage, code: 'message' };
  if (subject.length > 200 || message.length > 5000) return { error: W.tooLong, code: 'too_long' };
  return { subject, message };
}

/**
 * The Families door's press. `body`: { kind, teamIds | seasonId | list, subject, body, copyCoaches, expected } —
 * `expected` is the number on the lime the sender pressed; the server's own count must equal it, or nothing is claimed
 * and nothing goes. A season picked here counts toward THAT season's three (9d1·6); its divisions, teams and statuses
 * stay on the season's own door.
 */
export async function sendFamilyEmailToClub(ctx: AuthContextWithRole, body: Record<string, unknown>, opts: {
  /** Stage 2b: the sender's seat — which levels they may pick, and whether they are a level lead. */
  seat?: Seat;
  /** Club seats Stage 3, ruling 4: 'every' = the Website and announcements holder, who sends "Every family" and nothing else. */
  kinds?: ClubWindowKinds;
} = {}): Promise<FamilyEmailResult> {
  const lead = !!opts.seat && isLevelLead(opts.seat);
  const site = opts.kinds === 'every';
  // Two paths, never one message down both (legal §2a.1, T7): a family send naming a coach or board audience is refused.
  if (namesColleagueAudience(body)) return refuse(400, CW.bothPaths, 'both_paths');
  const asked = parseScope(body);
  if (!asked || isSeasonDoorScope(asked)) return refuse(400, W.failed, 'kind');
  // A level lead sends to a level they run and to nothing else (legal condition 3; ask l: no one-family send, no list); a Website
  // and announcements holder to "Every family" and nothing else (Club seats Stage 3, ruling 4). The same rule the route asks.
  if (opts.seat && !familyKindAllowed(opts.seat, opts.kinds, asked.kind)) return refuse(403, CW.notOffered, 'not_offered');
  // The lead rules (replies to the club, no names) hold for the lead's own level email; a holder's every-family email has
  // counts and no names, but they choose where replies go.
  const asLead = lead && asked.kind === 'level';
  // The level, as its live teams, from this request's own read of the levels this seat may pick.
  const resolved = resolveLevel(asked, asked.kind === 'level' && opts.seat ? await offeredEmailLevels(ctx.org.id, opts.seat) : []);
  if ('status' in resolved) return { ok: false, status: resolved.status, body: resolved.body };
  const { scope, level } = resolved;
  const pick = scopeNeedsPick(scope);
  // A level with no live team is nobody to send to (the window's words), never "Choose a team".
  if (level && pick === 'teams') return refuse(400, W.levelNobody(level.name), 'nobody');
  if (pick === 'teams') return refuse(400, W.pickTeams, 'teams_required');
  if (pick === 'season') return refuse(400, W.pickSeason, 'season_required');
  const words = emailWords(body);
  if ('error' in words) return refuse(400, words.error, words.code);
  const expected = typeof body.expected === 'number' ? body.expected : -1;
  // A lead sends as the club (ruling k): replies go to the club's public contact, and with none it is refused, never sent
  // as them (legal condition 1).
  const reply = asLead ? await familyReplyChoice(ctx, { ...body, replyTo: 'club' }) : await familyReplyChoice(ctx, body);
  if ('ok' in reply) return asLead && !reply.ok && reply.body.code === 'no_club_contact' ? refuse(409, W.leadNoClubContact, 'no_club_contact') : reply;

  // A send is an ACTION: it attaches first, so a registration whose person was minted since the window opened is in the
  // re-count — and the re-count then has to match what the sender saw.
  const world = await loadFamilyAudience(ctx.org.id, ctx.org.slug, { attach: true, lists: scope.kind === 'list' });
  const audience = familyAudience(world.people, scope, world.suppressed, ctx.user.email ?? null);
  if (audience.families.length === 0) {
    if (level && audience.optedOut === 0) return refuse(400, W.levelNobody(level.name), 'nobody');
    return refuse(409, audience.optedOut > 0 ? W.nobodyOptedOut : W.nobodyAtAll, 'nobody');
  }
  if (audience.families.length !== expected) {
    return refuse(409, W.changed(audience.families.length), 'changed', { families: audience.families.length });
  }
  const seasonId = scopeSeasonId(scope);
  const seasonName = seasonId ? seasonNameIn(world.people, seasonId) : null;
  const sent = await deliverFamilyEmail({
    // A level is recorded as the `teams` send it became, its label naming the level (no new column: Stage 2b record).
    ctx, scope, world, audience, label: level ? W.audienceLevel(level.name) : audienceLabel(world.people, scope), seasonName, ...words, reply,
    copy: body.copyCoaches === true && audience.coachTeamIds.length > 0
      ? { league: false, coaches: addresses => headCoachesToCopy(ctx.org.id, audience.coachTeamIds, ctx.user.id, addresses) }
      : null,
    words: seasonName
      ? { capReason: nextAt => SW.capReason(seasonName, nextAt), sentNoneDelivered: SW.sentNoneDelivered }
      // A lead can't pick a season's own allowance, so their refusal doesn't point them at one.
      : { capReason: asLead ? W.leadCapReason : W.capReason, sentNoneDelivered: W.sentNoneDelivered },
  });
  if (!sent.ok) return sent;
  // The level, named, for the route's audit row (counts only, no words, no address). A lead is never told which families it
  // missed (ask l: no Families book), only how many.
  return { ...sent, ...(level ? { level: { id: level.id, name: level.name } } : {}), ...(lead || site ? { missedNamed: null } : {}) };
}

/** The house-league coaches of a season team audience, found by the caller (9d1·9): never counted as families. */
export interface CoachCopy { coaches: (familyAddresses: ReadonlySet<string>) => Promise<CopiedCoach[]>; league: boolean }

/**
 * THE ONE SEND, for both doors. The caller has decided who (the audience, re-counted on the press and matched to what the
 * sender saw) and the words; this claims (the scope's bucket), records each family, sends through the choke point with
 * progress, gives the claim back when nobody was reached, completes the row and copies the coaches if asked.
 */
export async function deliverFamilyEmail(d: {
  ctx: AuthContextWithRole;
  scope: FamilyAudienceScope;
  world: FamilyAudienceWorld;
  audience: FamilyAudience;
  label: string;
  seasonName: string | null;
  subject: string;
  message: string;
  copy: CoachCopy | null;
  /** Where replies go and the club-inbox copy (R2–R4); one mode for EVERY message of the send (legal addendum 3). */
  reply: FamilyReply;
  /** The season door's own refusal words; the club door's otherwise. */
  words: { capReason: (nextAt: string | null) => string; sentNoneDelivered: string };
  /** A season's send only: each address's "Your sign-up" button, for the households whose sign-up has something to do on the
   *  form (lib/club-form-email-links.ts). Decided by the caller; none = no button on any email of the send. */
  signupLinks?: ReadonlyMap<string, string>;
}): Promise<FamilyEmailResult> {
  const { ctx, scope, world, audience } = d;
  const senderEmail = ctx.user.email ?? null;
  const replyTo = d.reply.mode === 'club' ? d.reply.contact : senderEmail;

  // The claim and the allowance, in one step, before any email goes.
  const claim = await supabaseAdmin.rpc('family_email_claim', {
    p_org: ctx.org.id, p_actor: ctx.user.id, p_subject: d.subject, p_body: d.message, p_kind: scope.kind, p_label: clip(d.label),
    p_team_ids: scope.kind === 'teams' || scope.kind === 'season_teams' ? scope.teamIds : [],
    p_season_id: scopeSeasonId(scope),
    p_family_count: audience.families.length, p_opted_out_count: audience.optedOut,
  });
  if (claim.error) throw claim.error;
  const c = claim.data as { ok: boolean; code?: string; nextAt?: string | null; sendId?: string };
  if (!c.ok || !c.sendId) {
    if (c.code === 'cap') return refuse(409, d.words.capReason(c.nextAt ?? null), 'cap', { nextAt: c.nextAt ?? null });
    return refuse(409, W.justSent, 'just_sent');
  }
  const sendId = c.sendId;
  const row = () => supabaseAdmin.from('family_email_sends');

  // The send's reply mode and the copy, recorded before any email goes: a resend reads the mode from here, so it can never
  // name the sender to some families and the club to others. Unrecorded, nothing goes and the claim is given back.
  if (d.reply.mode !== 'sender' || d.reply.copy) {
    const { error: modeErr } = await row().update({ reply_to: d.reply.mode, club_copy: d.reply.copy ? 'asked' : null }).eq('id', sendId);
    if (modeErr) {
      await row().delete().eq('id', sendId).eq('org_id', ctx.org.id);
      throw modeErr;
    }
  }

  // Each family, before the first batch: pending, or opted out. A stopped email reads whom it missed from these.
  const ids = audience.families.map(() => crypto.randomUUID());
  const recipientRows = [
    ...audience.families.map((f, i) => ({ id: ids[i], send_id: sendId, org_id: ctx.org.id, person_ids: f.personIds, family_name: f.familyName, status: 'pending' })),
    ...audience.optedOutFamilies.map(f => ({ send_id: sendId, org_id: ctx.org.id, person_ids: f.personIds, family_name: f.familyName, status: 'opted_out' })),
  ];
  for (let i = 0; i < recipientRows.length; i += 500) {
    const { error } = await supabaseAdmin.from('family_email_recipients').insert(recipientRows.slice(i, i + 500));
    if (error) console.error('[families-email] the families were not recorded (the send goes on):', error.message);
  }
  const known: RecipientStatus[] = audience.families.map(() => 'pending');

  // The club's face and where a reply goes (S3b). Both degrade to a plainer email, never to a failed send: the claim is held.
  const [club, sender] = await Promise.all([clubEmailFacts(ctx.org), senderName(ctx).catch(() => null)]);
  const reply = replyPlanFor(ctx, d.reply, senderEmail, sender);

  // The family send — through the choke point only, with progress written as each batch goes.
  const results = await sendFamilyEmailBatch({
    kind: 'family_club_email',
    orgId: ctx.org.id,
    to: audience.families.flatMap(f => f.addresses),
    subject: d.subject,
    content: { teamName: ctx.org.name, orgName: ctx.org.name, title: d.subject, body: d.message, reason: reasonFor(d.seasonName), club, replyLine: reply.line, signupLinks: d.signupLinks },
    suppressed: world.suppressed,
    replyTo,
    onBatch: async so => {
      const n = familyCounts(audience, so);
      const { error } = await row().update({ reached_count: n.reached, failed_count: n.failed }).eq('id', sendId);
      if (error) console.error('[families-email] progress not recorded (the send goes on):', error.message);
      await recordOutcomes(ids, audience.families, so, known);
    },
  });
  await recordOutcomes(ids, audience.families, results, known);
  const { reached, failed } = familyCounts(audience, results);
  if (reached === 0) {
    // Nobody got it, so it was no send: the claim goes (and its families with it), so it neither spends the allowance
    // nor reads as Last sent.
    const { error } = await row().delete().eq('id', sendId).eq('org_id', ctx.org.id);
    if (error) console.error('[families-email] a claim that reached nobody was not removed:', error.message);
    return refuse(502, d.words.sentNoneDelivered, 'not_delivered');
  }

  // The families have all been tried: the row reads Done now, so a request that dies during the coach copies below
  // never leaves a finished send reading "Stopped at x of y".
  const { error: doneErr } = await row().update({ reached_count: reached, failed_count: failed, status: 'done' }).eq('id', sendId);
  if (doneErr) console.error('[families-email] the log could not be completed (the send went):', doneErr.message);

  // The coaches' copy — colleague mail, each once, never the sender or a parent the send reached.
  let coaches = 0;
  if (d.copy) {
    try {
      // In club mode the copy names the club and replies to it, as the families' email does (legal addendum 3).
      const [copied, name] = await Promise.all([d.copy.coaches(familyAddresses(audience)), d.reply.mode === 'club' ? ctx.org.name : senderName(ctx)]);
      coaches = await sendCoachCopies(ctx.org.id, copied, coach => coachCopyWords({
        orgName: ctx.org.name, audience: d.label, families: reached, subject: d.subject, body: d.message, sender: name,
        coachName: coach.name, league: d.copy!.league,
      }), replyTo);
    } catch (e) {
      console.error('[families-email] the coach copies failed (the family send went):', e);
    }
  }
  if (coaches > 0) {
    const { error: coachErr } = await row().update({ coach_count: coaches }).eq('id', sendId);
    if (coachErr) console.error('[families-email] the coach count could not be recorded (the send went):', coachErr.message);
  }
  // The club-inbox copy (R4): colleague-built, never the family envelope, not a family, recorded without the address.
  if (d.reply.copy && d.reply.contact) {
    const outcome = familyAddresses(audience).has(d.reply.contact.trim().toLowerCase()) ? 'already_listed'
      : await sendClubInboxCopy(ctx.org.id, d.reply.contact, {
        orgName: ctx.org.name, audience: d.label, families: reached, subject: d.subject, body: d.message,
        replyName: d.reply.mode === 'club' ? ctx.org.name : (sender ?? ctx.org.name),
      }, replyTo);
    const { error: copyErr } = await row().update({ club_copy: outcome }).eq('id', sendId);
    if (copyErr) console.error('[families-email] the copy\'s outcome could not be recorded (the send went):', copyErr.message);
  }
  const missed = audience.families.filter((_, i) => known[i] !== 'sent');
  return {
    ok: true, families: audience.families.length, reached, failed, optedOut: audience.optedOut, coaches, sendId,
    missedNamed: missed.length ? familiesNamed(missed.map(f => f.familyName)) : null,
  };
}

/**
 * "SEND TO THE N IT MISSED" (9d1·10). A stopped email (still `sending` past the grace period) goes again, the SAME row and
 * words, to its families that never reached `sent` — never a new claim, never counted. Each family's address is read as
 * it is NOW (a corrected address is reached; one opted out since is skipped). `seasonId`: the season's door may resend
 * only its own; the Families door any of the club's.
 */
/** `noLists`: the sender doesn't hold the Families book, so an email to a Families list is not theirs to finish (asks 3, 14). */
/** `lead` (Team Structure Stage 2b): a level lead's reader — they finish only their OWN email, and only while every team it
 *  went to is in a level they run (`levelSendsOnly`, the same query their list reads). */
export async function resendMissedFamilies(ctx: AuthContextWithRole, sendId: string, opts: {
  seasonId?: string; noLists?: boolean; lead?: LevelLogReader | null;
  /** Club seats Stage 3, ruling 4: the Website and announcements holder finishes an "Every family" email and nothing else, and
   *  is told how many it missed, never which families. */
  everyOnly?: boolean;
} = {}): Promise<FamilyEmailResult> {
  const cutoff = new Date(Date.now() - CLUB_EMAIL_STOPPED_AFTER_MS).toISOString();
  // A lead's own level send, nothing else: anything outside it reads as not stopped, as another season's row does.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- one narrowing for two PostgREST builders (as families-emails-log's `narrow`)
  const leadOnly = (q: any) => (opts.everyOnly ? q.eq('audience_kind', 'every').is('season_id', null)
    : opts.lead ? levelSendsOnly(q.eq('sent_by', ctx.user.id), opts.lead.teamIds) : q);
  // Before taking the row: words the clock deleted can't be sent (T25), and a club-mode send whose club contact is gone
  // can't keep its promise (one mode per send: never switched to the sender part-way).
  // Only a row this door may resend (the season's own; still sending) is judged here; anything else falls through to the
  // take below and its shipped not_stopped refusal (/review 2026-11-17: no fact about another season's row leaks).
  let pre = supabaseAdmin.from('family_email_sends')
    .select('words_cleared_at, reply_to').eq('id', sendId).eq('org_id', ctx.org.id).eq('status', 'sending');
  if (opts.seasonId) pre = pre.eq('season_id', opts.seasonId);
  if (opts.noLists) pre = pre.neq('audience_kind', 'list');
  pre = leadOnly(pre);
  const { data: before, error: bErr } = await pre.maybeSingle();
  if (bErr) throw bErr;
  if (before?.words_cleared_at) return refuse(409, CW.wordsGone, 'words_gone');
  const mode: FamilyReply['mode'] = before?.reply_to === 'club' ? 'club' : 'sender';
  const contact = mode === 'club' ? await clubPublicContact(ctx.org.id) : null;
  if (mode === 'club' && !contact) return refuse(409, CW.noClubContact, 'no_club_contact');
  let q = supabaseAdmin.from('family_email_sends')
    .update({ retried_at: new Date().toISOString() })
    .eq('id', sendId).eq('org_id', ctx.org.id).eq('status', 'sending').lt('sent_at', cutoff)
    .or(`retried_at.is.null,retried_at.lt.${cutoff}`).is('words_cleared_at', null);
  if (opts.seasonId) q = q.eq('season_id', opts.seasonId);
  if (opts.noLists) q = q.neq('audience_kind', 'list');
  q = leadOnly(q);
  // Taking the row is the press's claim: a second press finds it already taken, and nothing goes twice.
  const { data: taken, error } = await q.select('id, subject, body, season_id, family_count, audience_kind').maybeSingle();
  if (error) throw error;
  if (!taken) {
    // The nightly clean-up may have won the race between the look above and the take: say so in its own words.
    const { data: now } = await supabaseAdmin.from('family_email_sends').select('words_cleared_at').eq('id', sendId).eq('org_id', ctx.org.id).maybeSingle();
    if (before && now?.words_cleared_at) return refuse(409, CW.wordsGone, 'words_gone');
    return refuse(409, SW.notStopped, 'not_stopped');
  }

  const { data: missedRows, error: mErr } = await supabaseAdmin.from('family_email_recipients')
    .select('id, person_ids, family_name, status').eq('send_id', sendId).in('status', ['pending', 'failed']);
  if (mErr) throw mErr;
  const missed = missedRows ?? [];

  const world = await loadFamilyAudience(ctx.org.id, ctx.org.slug, { attach: true });
  const emailOf = new Map(world.people.map(p => [p.personId, p.email]));
  // Signed-in family accounts Stage 3 (ask 4): a season's email reached its households' second parents too, so its resend
  // does — each person's registrations in that season, their second address as it is now.
  const peopleById = new Map(world.people.map(p => [p.personId, p]));
  const secondsOf = (personId: string): string[] => taken.season_id
    ? secondParentsOf(null, (peopleById.get(personId)?.seasonRows ?? []).filter(r => r.seasonId === taken.season_id && r.status === 'active').map(r => ({ guardianEmail2: r.secondParentEmail ?? null })))
    : [];
  const sender = (ctx.user.email ?? '').trim().toLowerCase();
  // Each missed family, at its address as it is now: reachable (sent below), opted out since, or no address at all.
  const now = missed.map(r => {
    const all = [...new Set((r.person_ids as string[]).flatMap(id => [emailOf.get(id), ...secondsOf(id)]).filter((a): a is string => !!a && a !== sender))];
    return { r, all, reachable: all.filter(a => !world.suppressed.has(a)).sort() };
  });
  const going = now.filter(x => x.reachable.length > 0);
  const families: AudienceFamily[] = going.map(x => ({ addresses: x.reachable, teamIds: [], personIds: x.r.person_ids, familyName: x.r.family_name, children: [] }));
  const familyIds = going.map(x => x.r.id as string);
  const decided = new Map<'opted_out' | 'failed', string[]>([
    ['opted_out', now.filter(x => x.reachable.length === 0 && x.all.length > 0).map(x => x.r.id as string)],
    ['failed', now.filter(x => x.all.length === 0).map(x => x.r.id as string)],
  ]);
  for (const [status, list] of decided) {
    if (list.length) await supabaseAdmin.from('family_email_recipients').update({ status, updated_at: new Date().toISOString() }).in('id', list);
  }

  const season = taken.season_id ? await seasonFactsOf(taken.season_id) : null;
  const seasonName = season?.name ?? null;
  // The button the first send would have carried (Board Ready Stage 4 Part 3, owner call C4) — only a season door's send
  // carries one (/review 2026-11-20: a club door's send names a season too, and went without) — decided as the family stands now:
  // a household's live registrations in this season, in the order the list holds them.
  const fromSeasonDoor = String((taken as { audience_kind?: string | null }).audience_kind ?? '').startsWith('season_');
  const signupLinks = season && fromSeasonDoor && families.length > 0 ? await formButtonLinksOrNone({
    org: ctx.org, season,
    families: families.map(f => ({
      addresses: f.addresses,
      regIds: f.personIds.flatMap(id => (peopleById.get(id)?.seasonRows ?? []).filter(r => r.seasonId === season.id && isLiveRegStatus(r.status)).map(r => r.regId)),
    })),
  }) : undefined;
  const [club, name] = await Promise.all([clubEmailFacts(ctx.org), senderName(ctx).catch(() => null)]);
  const reply = replyPlanFor(ctx, { mode, contact }, ctx.user.email ?? null, name);
  const known: RecipientStatus[] = families.map(() => 'pending');
  const results = families.length === 0 ? new Map<string, FamilySendResult>() : await sendFamilyEmailBatch({
    kind: 'family_club_email',
    orgId: ctx.org.id,
    to: families.flatMap(f => f.addresses),
    subject: taken.subject,
    content: { teamName: ctx.org.name, orgName: ctx.org.name, title: taken.subject, body: taken.body, reason: reasonFor(seasonName), club, replyLine: reply.line, signupLinks },
    suppressed: world.suppressed,
    replyTo: mode === 'club' ? contact : (ctx.user.email ?? null),
    onBatch: async so => recordOutcomes(familyIds, families, so, known),
  });
  await recordOutcomes(familyIds, families, results, known);

  // The row's counts, from its families as they now stand.
  const counts = await supabaseAdmin.from('family_email_recipients').select('status').eq('send_id', sendId);
  if (counts.error) throw counts.error;
  const reached = (counts.data ?? []).filter(r => r.status === 'sent').length;
  const failedNow = (counts.data ?? []).filter(r => r.status === 'failed').length;
  const { error: doneErr } = await supabaseAdmin.from('family_email_sends')
    .update({ reached_count: reached, failed_count: failedNow, status: 'done' }).eq('id', sendId);
  if (doneErr) console.error('[families-email] the resent email could not be completed:', doneErr.message);

  const stillMissed = families.filter((_, i) => known[i] !== 'sent');
  return {
    ok: true, families: taken.family_count, reached, failed: failedNow, optedOut: decided.get('opted_out')!.length, coaches: 0, sendId,
    // A lead learns how many, never which families (ask l).
    missedNamed: stillMissed.length && !opts.lead && !opts.everyOnly ? familiesNamed(stillMissed.map(f => f.familyName)) : null,
  };
}

async function seasonFactsOf(seasonId: string): Promise<{ id: string; name: string; slug: string; status: string } | null> {
  const { data } = await supabaseAdmin.from('league_seasons').select('id, name, slug, status').eq('id', seasonId).maybeSingle();
  return data ? { id: data.id, name: data.name, slug: data.slug, status: data.status } : null;
}

export type FamilyMessageResult =
  | { ok: true; recipients: number; sent: number; messageId: string }
  | { ok: false; status: number; body: Record<string, unknown> };

/**
 * MESSAGE THIS FAMILY (chunk F; Club Tier Stage 5a, Ask 9 — the one club send window), the household door BOTH Families
 * and a house-league season use (9d1·5). In order: the household's reach is re-read; nobody reachable is refused in
 * words; the send is CLAIMED and the cap checked in ONE step (`family_message_claim`, mig 334 — two presses at two of
 * three serialize there, and the second is refused with when the next can go); each guardian is emailed through
 * `sendFamilyEmail` with replies to the sender; a claim whose send reached nobody is removed; the club's audit log
 * records the send (counts only — never the words, never the addresses). From a season it names the season on its row
 * and in its footer, and NEVER counts toward the season's three.
 */
export async function messageOneFamily(ctx: AuthContextWithRole, personId: string, rawSubject: string, rawMessage: string,
  season: { id: string; name: string } | null = null): Promise<FamilyMessageResult> {
  const no = (status: number, error: string, code: string, extra: Record<string, unknown> = {}): FamilyMessageResult =>
    ({ ok: false, status, body: { error, code, ...extra } });

  // A send is an ACTION: it attaches first, so an email a coach changed since the last worklist visit is followed
  // before anyone is mailed (/review 2026-10-17). Reads stay attach-free; the worklist is the visit's one attach.
  const reach = await loadHouseholdReach(ctx.org.id, personId, { attach: true, seasonId: season?.id ?? null });
  if (!reach) return no(404, 'Not found', 'not_found');
  // The reach, decided on the press — never trusted from the window.
  const to = [...new Set(reach.recipients.filter(r => !r.optedOut).map(r => r.email))];
  if (to.length === 0) return no(409, MW.optedOutRace, 'opted_out');

  // The claim and the cap, in one step, before any email goes.
  const { data: claim, error: claimErr } = await supabaseAdmin.rpc('family_message_claim', {
    p_org_id: ctx.org.id, p_person_id: personId, p_actor: ctx.user.id,
  });
  if (claimErr) throw claimErr;
  const c = claim as { ok: boolean; code?: string; nextAt?: string | null; messageId?: string };
  if (!c.ok || !c.messageId) {
    if (c.code === 'cap') return no(409, MW.capRace(c.nextAt ?? null), 'cap', { nextAt: c.nextAt ?? null });
    return no(404, 'Not found', 'not_found');
  }
  if (season) {
    // The season's history lists it (never its words); the claim's own count is untouched.
    const { error } = await supabaseAdmin.from('family_messages').update({ season_id: season.id }).eq('id', c.messageId);
    if (error) console.error('[families] the message\'s season was not recorded (the send goes on):', error.message);
  }

  // The reach's own suppression list, shared across the household's sends; the choke point re-runs the guard against
  // it per recipient. A transport that throws (the network dropped) is that guardian's refused send — never a 500 that
  // keeps the claim and invites a second press that mails the others twice (/review 2026-10-17).
  const { suppressed } = reach;
  // The club's face and where a reply goes (S3b): read once for the household, not once per address.
  const [club, sender] = await Promise.all([clubEmailFacts(ctx.org), senderName(ctx).catch(() => null)]);
  const reply = familyReplyPlan({ kind: 'person', clubName: ctx.org.name, senderEmail: ctx.user.email, senderName: sender });
  const results = await Promise.all(to.map(address =>
    sendFamilyEmail({
      kind: 'family_message',
      orgId: ctx.org.id,
      to: address,
      subject: rawSubject,
      content: {
        teamName: ctx.org.name,
        orgName: ctx.org.name,
        title: rawSubject,
        body: rawMessage,
        reason: reasonFor(season?.name ?? null),
        club,
        replyLine: reply.line,
      },
      suppressed,
      // Ask 9: replies go to the person who wrote it.
      replyTo: ctx.user.email ?? null,
    }).catch(err => {
      console.error('[families] message send failed:', err instanceof Error ? err.message : String(err));
      return { status: 'provider_error' as const };
    }),
  ));
  const sent = results.filter(r => r.status === 'sent').length;
  // A send that reached NOBODY (every one refused by the transport, or suppressed since the read) is no send: the
  // claim goes, so it neither spends the family's three nor reads as "Last messaged". A transport switched off in this
  // environment ('skipped') is not a failure of the send.
  const reachedNobody = results.every(r => r.status === 'provider_error' || r.status === 'suppressed');
  if (reachedNobody) {
    const { error: giveBack } = await supabaseAdmin.from('family_messages').delete().eq('id', c.messageId).eq('org_id', ctx.org.id);
    if (giveBack) console.error('[families] a claim that reached nobody was not removed:', giveBack.message);
    return no(502, MW.sentNoneDelivered, 'not_delivered');
  }

  await writeOrgAudit(ctx.org.id, ctx.user.id, null, 'family_messaged', { personId, guardians: to.length, delivered: sent, ...(season ? { seasonId: season.id } : {}) });
  return { ok: true, recipients: to.length, sent, messageId: c.messageId };
}
