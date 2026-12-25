import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { chunked, fetchAll, fetchAllIn } from './supabase-paging';
import { getOrgPlaceNames, getSeasonGamesEveryStatus } from './db';
import { sendFamilyServiceBatch, type FamilyServiceMessage } from './family-email';
import { sendSecondParentServiceCopies } from './league-second-parent-mail';
import { isSendableGuardianEmail, normalizeGuardianEmail } from './guardian-email';
import { leagueScheduleNoticeHtml } from './email';
import { systemMailFace, type ClubEmailOrg } from './club-email-context';
import { seasonEmailReason, SEASON_EMAIL_WORDS as SW } from './families-words';
import { timesInZoneSentence } from './timezone';
import { memberDisplayName } from './member-names';
import { coachCopyWords, leagueCoachesToTell, sendCoachCopies } from './families-email-coaches';
import { asLastSent, heldChangesOf, sendHeldChanges, snapshotOf, type HeldGameOf, type SendHeldResult } from './league-game-changes-server';
import { familiesFor, netChangeOf, publicState, type GameSnapshot, type HeldChange, type NetChange } from './league-game-changes';
import { coachChangeBlocks, combinedScheduleEmailWords, emailChangeLine, placeTextOf, publishedLine, scheduleEmailWords, type PlaceText, type SchedulePart } from './league-schedule-email';
import { SCHEDULE_EMAIL_WORDS } from './league-schedule-words';
import { rainoutLinesFor } from './league-rainout-server';
import { familySubject } from './club-schedule-league-words';
import { practiceTimesEmailWords, sawKey, type PracticeSaw } from './league-practice-tell';
import {
  claimPracticeChanges, claimPracticeEmails, practiceMessage, preparePracticeEmails, readPracticeChanges,
  recordPracticeOutcome, recountPracticeNotice, skipPracticeRows, type PracticeChangesRead, type PracticeMailRow,
  type TellMailOrg,
} from './league-practice-tell-server';
import type { EmailWords } from './club-schedule-words';
import type { LeagueSeason } from './types';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE FAMILIES' GAME EMAILS (House League 9d-2b Part 4; frames f3, f4; rulings 9d2·1, 9d2·2; mig 409 + 410).
 *
 * A fact first, an email second, as Publish teams (9c): Publish schedule and a division's send write the notice and one
 * `league_schedule_emails` row per family in ONE transaction; only then does this send. Each row is CLAIMED first
 * (`league_schedule_emails_claim`, mig 410 — the mig 378 pattern), so the send and "Send to the N it missed" on the
 * season's Email families history can race and still never email a family twice; each row's outcome is written back, and
 * the notice's reached / failed are recounted from the rows after every send.
 *
 *   · SERVICE notices (`sendFamilyServiceBatch`): about the family's own children, so a family who left club news still
 *     gets them (9c·4's ground). Never counted toward a cap (Q12c).
 *   · ⚖ WHAT A "GAMES CHANGED" EMAIL SAYS IS READ FROM THE ROWS THE SEND STAMPED (`league_game_changes.notice_id`): each
 *     game's net effect from its earliest `before` to its latest `after` — what was SENT, so a resend days later says the
 *     same thing, not whatever the game has become. A game played since is left out (its result is the news).
 *   · "Schedule published" lists each child's team's games as families now know them (`asLastSent`; on games only).
 *   · The coaches of a changed game's two teams get a copy on the FIRST send (Changes to send's foot: "The {6} teams'
 *     coaches get a copy"), never on a resend. Publish copies nobody: its coaches see their games on their team page.
 *   · No bell here: 9d2·13's bell to the league admins is the CLUB's send (Part 5), not a league admin's own send.
 * Dev sends no email: the rows' statuses, the notice's counts and the server log say who would have been mailed.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export interface ScheduleMailOrg extends ClubEmailOrg { slug: string }
export interface ScheduleMailSeason { id: string; name: string; slug: string }

/**
 * A notice's families after a send: how many it was going to, how many it reached, how many didn't send. `claimed` is how
 * many rows THIS call took (0 when another send holds them); `silent` is true when this call found nobody with anything
 * to hear (a change that nets to nothing in words) — the window says so instead of "Sent to N families".
 */
export interface ScheduleSendOutcome {
  families: number; reached: number; failed: number; claimed?: number; silent?: boolean;
  /** Coaches of the changed teams whose copy didn't reach them (paused, or refused by the mail service): the club tells them. */
  coachesMissed?: number;
}

/** Dev (and any build with no email key) answers "skipped"; in production that answer is a failure, not a quiet outcome. */
const quietTransport = () => process.env.NODE_ENV !== 'production';

type NoticeKind = 'schedule_published' | 'games_changed';
interface NoticeRow { id: string; kind: NoticeKind; division_id: string | null; season_id: string; family_count: number }
interface EmailRow { id: string; guardian_email: string; registration_ids: string[] }
interface RegRow {
  id: string; player_first_name: string; player_last_name: string; guardian_first_name: string | null; team_id: string | null;
  status: string;
}

const schedulePath = (org: ScheduleMailOrg, season: ScheduleMailSeason) =>
  `/${encodeURIComponent(org.slug)}/league/${encodeURIComponent(season.slug)}/schedule`;

/** A game's place as families read it: "Maple Grove Park · Diamond 1", or what was typed. */
async function placeReader(orgId: string): Promise<PlaceText> {
  return placeTextOf(await getOrgPlaceNames(orgId));
}

async function teamNames(divisionId: string): Promise<Map<string, string>> {
  const { data, error } = await supabaseAdmin.from('league_teams').select('id, name').eq('division_id', divisionId);
  if (error) throw new Error(`Couldn't read the teams for the email: ${error.message}`);
  return new Map((data ?? []).map(t => [t.id as string, t.name as string]));
}

const gameTitle = (names: ReadonlyMap<string, string>, home: string, away: string) =>
  `${names.get(home) ?? ''} vs ${names.get(away) ?? ''}`;

/** Each team's lines for "Schedule published": its games families now know of, on, in date order. */
async function publishedLinesByTeam(seasonId: string, divisionId: string, names: ReadonlyMap<string, string>, placeOf: PlaceText) {
  const [games, held] = await Promise.all([getSeasonGamesEveryStatus(seasonId), heldChangesOf(seasonId, divisionId)]);
  const known = asLastSent(games.filter(g => g.divisionId === divisionId), held)
    .filter(g => publicState(g.status) === 'on' && g.scheduledAt)
    .sort((a, b) => a.scheduledAt!.localeCompare(b.scheduledAt!));
  const out = new Map<string, string[]>();
  for (const g of known) {
    const line = publishedLine(snapshotOf(g), gameTitle(names, g.homeTeamId, g.awayTeamId), placeOf);
    for (const t of [g.homeTeamId, g.awayTeamId]) (out.get(t) ?? out.set(t, []).get(t)!).push(line);
  }
  return out;
}

/** A changed game with the two teams it tells. */
export interface TeamsNet { net: NetChange; homeTeamId: string; awayTeamId: string }

/** Each team's lines for "Games changed", in the order the games are played. */
export function changedLinesByTeam(nets: readonly TeamsNet[], names: ReadonlyMap<string, string>, placeOf: PlaceText) {
  const at = (n: TeamsNet) => n.net.now.scheduledAt ?? n.net.before?.scheduledAt ?? '';
  const out = new Map<string, string[]>();
  for (const n of [...nets].sort((a, b) => at(a).localeCompare(at(b)))) {
    const line = emailChangeLine(n.net, gameTitle(names, n.homeTeamId, n.awayTeamId), placeOf);
    if (!line) continue;
    for (const t of new Set([n.homeTeamId, n.awayTeamId])) (out.get(t) ?? out.set(t, []).get(t)!).push(line);
  }
  return out;
}

/** The rows a sent "games changed" notice stamped, in the order they were made. */
async function sentChanges(noticeId: string): Promise<HeldChange[]> {
  const rows = await fetchAll<{ id: string; game_id: string; kind: HeldChange['kind']; before: GameSnapshot | null; after: GameSnapshot; source: HeldChange['source']; created_at: string }>(
    (a, b) => supabaseAdmin.from('league_game_changes').select('id, game_id, kind, before, after, source, created_at')
      .eq('notice_id', noticeId).order('created_at').order('id').range(a, b));
  return rows.map(r => ({ id: r.id, gameId: r.game_id, kind: r.kind, before: r.before, after: r.after, source: r.source, createdAt: r.created_at }));
}

/** What a sent "games changed" notice told families: each game's net effect over the rows the send stamped. */
async function sentNets(changes: readonly HeldChange[]): Promise<TeamsNet[]> {
  const byGame = new Map<string, HeldChange[]>();
  for (const c of changes) (byGame.get(c.gameId) ?? byGame.set(c.gameId, []).get(c.gameId)!).push(c);
  if (!byGame.size) return [];
  const games = await fetchAllIn<{ id: string; home_team_id: string; away_team_id: string; status: string }>(
    [...byGame.keys()], (c, a, b) => supabaseAdmin.from('league_games').select('id, home_team_id, away_team_id, status').in('id', c).order('id').range(a, b));
  const out: TeamsNet[] = [];
  for (const g of games) {
    if (g.status === 'completed') continue;
    const list = byGame.get(g.id)!;
    const net = netChangeOf(list, list[list.length - 1].after);
    if (net) out.push({ net, homeTeamId: g.home_team_id, awayTeamId: g.away_team_id });
  }
  return out;
}

/** One family's parts: each of its children still on a team whose games are in this email. */
function partsOf(regIds: readonly string[], regs: ReadonlyMap<string, RegRow>, names: ReadonlyMap<string, string>, linesByTeam: ReadonlyMap<string, string[]>): SchedulePart[] {
  const parts: SchedulePart[] = [];
  for (const id of regIds) {
    const r = regs.get(id);
    if (!r || r.status !== 'active' || !r.team_id) continue;
    const lines = linesByTeam.get(r.team_id);
    if (!lines?.length) continue;
    parts.push({ child: r.player_first_name.trim() || `${r.player_first_name} ${r.player_last_name}`.trim(), team: names.get(r.team_id) ?? '', teamId: r.team_id, lines });
  }
  return parts;
}

async function readRegs(seasonId: string, regIds: readonly string[]): Promise<Map<string, RegRow>> {
  const rows = await fetchAllIn<RegRow>([...new Set(regIds)], (c, a, b) => supabaseAdmin.from('league_registrations')
    .select('id, player_first_name, player_last_name, guardian_first_name, team_id, status')
    .in('id', c).eq('season_id', seasonId).order('id').range(a, b));
  return new Map(rows.map(r => [r.id, r]));
}

/** Write an outcome onto rows this send still holds (`sending`): a newer send that took them over is never overwritten. */
async function recordOutcome(ids: readonly string[], status: 'sent' | 'failed' | 'skipped'): Promise<void> {
  for (const chunk of chunked([...ids])) {
    const { error } = await supabaseAdmin.from('league_schedule_emails')
      .update({ status, updated_at: new Date().toISOString() }).in('id', chunk).eq('status', 'sending');
    if (error) console.error('[league-schedule-mail] an outcome was not recorded:', error.message);
  }
}

/**
 * The notice's reached / failed, recounted from its rows (a resend included). ⚖ `failed` is every family still to reach —
 * failed, or never tried (a send that stopped before it) — so it is exactly what "Send to the N it missed" can send; a
 * family with nothing left to say (`skipped`) is neither. Never throws: the emails have gone.
 */
async function refreshCounts(notice: Pick<NoticeRow, 'id' | 'family_count'>, write = true): Promise<ScheduleSendOutcome> {
  const fallback = { families: notice.family_count, reached: 0, failed: 0 };
  try {
    const rows = await fetchAll<{ id: string; status: string }>((a, b) => supabaseAdmin.from('league_schedule_emails')
      .select('id, status').eq('notice_id', notice.id).order('id').range(a, b));
    const reached = rows.filter(r => r.status === 'sent').length;
    const failed = rows.filter(r => r.status === 'failed' || r.status === 'pending' || r.status === 'sending').length;
    // A call that took no rows only READS: another send holds them, and a stale write here could land after its last one.
    if (write) {
      const { error } = await supabaseAdmin.from('league_season_notices')
        .update({ reached_count: reached, failed_count: failed }).eq('id', notice.id);
      if (error) throw error;
    }
    return { families: notice.family_count, reached, failed };
  } catch (err) {
    console.error('[league-schedule-mail] a notice\'s counts were not updated (the emails went):', err instanceof Error ? err.message : String(err));
    return fallback;
  }
}

/** The facts every email of a notice is built from: the teams, each team's lines, the face and the close. */
async function noticeFacts(org: ScheduleMailOrg, season: ScheduleMailSeason, notice: NoticeRow) {
  const divisionId = notice.division_id;
  if (!divisionId) throw new Error('A schedule notice has no division');
  const [names, placeOf] = await Promise.all([teamNames(divisionId), placeReader(org.id)]);
  const sent = notice.kind === 'games_changed' ? await sentChanges(notice.id) : [];
  // 9e·14: a rainout's line, found through the rows this notice sent (the window's send, or Changes to send a day later).
  const [nets, note] = await Promise.all([sentNets(sent), rainoutLinesFor(sent.map(c => c.id))]);
  const linesByTeam = notice.kind === 'games_changed'
    ? changedLinesByTeam(nets, names, placeOf)
    : await publishedLinesByTeam(season.id, divisionId, names, placeOf);
  return { names, linesByTeam, note };
}

const wordsFor = (org: ScheduleMailOrg, season: ScheduleMailSeason, kind: NoticeKind, guardianFirst: string | null, parts: readonly SchedulePart[], note: readonly string[] = []) =>
  scheduleEmailWords({
    kind: kind === 'schedule_published' ? 'published' : 'changed', club: org.name, season: season.name, guardianFirst, parts,
    zoneSentence: timesInZoneSentence(), schedulePath: schedulePath(org, season), note,
  });

/**
 * Send a notice's families their emails: every row not yet sent (pending, failed, or left `sending` by a send that died).
 * `copyCoachesFor` (the actor) on a "games changed" notice's FIRST send only. NEVER THROWS — the publish or the send has
 * landed by the time this runs: a failure after the claim marks the rows `failed`; one before it leaves them `pending`.
 * Either way they are the history's "Send to the N it missed", and the answer's `reached` says how many went.
 */
export async function sendScheduleNotice(p: {
  org: ScheduleMailOrg; season: ScheduleMailSeason; noticeId: string; copyCoachesFor?: string;
}): Promise<ScheduleSendOutcome> {
  try {
    return await sendNotice(p);
  } catch (err) {
    console.error('[league-schedule-mail] a notice\'s emails didn\'t start (its families wait to be sent):', err instanceof Error ? err.message : String(err));
    // Recounted, so the families never tried read as "didn't send" and the history offers them again.
    let familyCount = 0;
    try {
      const { data } = await supabaseAdmin.from('league_season_notices').select('family_count').eq('id', p.noticeId).maybeSingle();
      familyCount = (data?.family_count as number | undefined) ?? 0;
    } catch { /* the recount below still runs, with the figure it has */ }
    return refreshCounts({ id: p.noticeId, family_count: familyCount });
  }
}

const UNSENT = ['pending', 'failed', 'sending'];

async function sendNotice(p: {
  org: ScheduleMailOrg; season: ScheduleMailSeason; noticeId: string; copyCoachesFor?: string;
}): Promise<ScheduleSendOutcome> {
  const { data: n, error: nErr } = await supabaseAdmin.from('league_season_notices')
    .select('id, kind, division_id, season_id, family_count').eq('id', p.noticeId).eq('org_id', p.org.id).eq('season_id', p.season.id).maybeSingle();
  if (nErr) throw new Error(`Couldn't read the notice: ${nErr.message}`);
  if (!n || (n.kind !== 'schedule_published' && n.kind !== 'games_changed')) throw new Error('Not a schedule notice');
  const notice = n as NoticeRow;

  const unsent = await fetchAll<{ id: string; status: string }>((a, b) => supabaseAdmin.from('league_schedule_emails')
    .select('id, status').eq('notice_id', notice.id).in('status', UNSENT).order('id').range(a, b));
  if (!notice.division_id) {
    // The division was deleted since: there are no teams to write about, and resending can never help.
    if (unsent.length) {
      const { error } = await supabaseAdmin.from('league_schedule_emails').update({ status: 'skipped', updated_at: new Date().toISOString() })
        .eq('notice_id', notice.id).in('status', UNSENT);
      if (error) throw new Error(`Couldn't close the emails: ${error.message}`);
    }
    return refreshCounts(notice);
  }
  const ids = await claimScheduleEmails(p.org.id, notice, unsent);
  if (ids.length === 0) return { ...(await refreshCounts(notice, false)), claimed: 0 };

  let silent = false, coachesMissed = 0;
  try {
    ({ silent, coachesMissed } = await sendClaimed(p, notice, ids));
  } catch (err) {
    console.error('[league-schedule-mail] a send failed after its claim (its rows are marked failed):', err instanceof Error ? err.message : String(err));
    await recordOutcome(ids, 'failed');
  }
  return { ...(await refreshCounts(notice)), claimed: ids.length, silent, coachesMissed };
}

/**
 * Claim a games notice's unsent rows; the ids this call now holds. ⚖ Counted BEFORE the first email, so a send that dies
 * partway (a timeout, a restart) still reads "stopped" with its "Send to the N it missed", never "done" with 0 of 0
 * (/review 2026-10-28). Only when something is free to send: a call that finds every row held by another send writes nothing.
 * Throws on a failed claim.
 */
async function claimScheduleEmails(orgId: string, notice: NoticeRow, unsent: readonly { id: string; status: string }[]): Promise<string[]> {
  if (unsent.some(r => r.status !== 'sending')) await refreshCounts(notice);
  const { data: claimed, error } = await supabaseAdmin.rpc('league_schedule_emails_claim', { p_org: orgId, p_ids: unsent.map(r => r.id) });
  if (error) throw new Error(`Couldn't claim the emails: ${error.message}`);
  return ((claimed ?? []) as unknown[]).map(v => (typeof v === 'string' ? v : (v as Record<string, string>).league_schedule_emails_claim));
}

/** One claimed household's game email, ready to send (4d: the combined press merges these with the practice rows). */
interface GameMailRow { id: string; email: string; registrationIds: string[]; guardianFirst: string | null; parts: SchedulePart[] }

/** The claimed rows' parts (`partsOf`), from the notice's facts; a row with nothing to say or no usable address is set aside. */
async function prepareGameEmails(org: ScheduleMailOrg, season: ScheduleMailSeason, notice: NoticeRow, ids: readonly string[]) {
  const rows = await fetchAllIn<EmailRow>([...ids], (c, a, b) => supabaseAdmin.from('league_schedule_emails')
    .select('id, guardian_email, registration_ids').in('id', c).order('id').range(a, b));
  const [regs, facts] = await Promise.all([readRegs(season.id, rows.flatMap(r => r.registration_ids)), noticeFacts(org, season, notice)]);
  const out: GameMailRow[] = [];
  const nothingToSay: string[] = [];
  for (const row of rows) {
    const parts = partsOf(row.registration_ids, regs, facts.names, facts.linesByTeam);
    // Nothing left to say (the children left the teams), or an address no mail can reach: resending can't change either.
    if (!parts.length || !isSendableGuardianEmail(normalizeGuardianEmail(row.guardian_email))) { nothingToSay.push(row.id); continue; }
    out.push({
      id: row.id, email: normalizeGuardianEmail(row.guardian_email) ?? row.guardian_email, registrationIds: row.registration_ids,
      guardianFirst: regs.get(row.registration_ids[0])?.guardian_first_name ?? null, parts,
    });
  }
  return { rows: out, nothingToSay, facts, claimedRows: rows.length };
}

const gameMessage = (org: ScheduleMailOrg, season: ScheduleMailSeason, kind: NoticeKind, row: GameMailRow, note: readonly string[], face: Awaited<ReturnType<typeof systemMailFace>>): FamilyServiceMessage => {
  const w = wordsFor(org, season, kind, row.guardianFirst, row.parts, note);
  return {
    to: row.email, subject: w.subject,
    html: leagueScheduleNoticeHtml({ greeting: w.greeting, paragraphs: w.paragraphs, lists: w.lists, link: w.link, outro: w.outro, foot: w.foot ?? null, reason: seasonEmailReason(season.name), face }),
  };
};

/** The teams a game email carries lines for (the parts', not wherever its children are now). */
const teamsOfParts = (parts: readonly { teamId?: string }[]) => [...new Set(parts.map(x => x.teamId).filter((t): t is string => !!t))];

async function sendClaimed(p: { org: ScheduleMailOrg; season: ScheduleMailSeason; copyCoachesFor?: string }, notice: NoticeRow, ids: readonly string[]): Promise<{ silent: boolean; coachesMissed: number }> {
  const [prep, face] = await Promise.all([prepareGameEmails(p.org, p.season, notice, ids), systemMailFace(p.org)]);
  const { facts } = prep;
  const rows = prep.rows.map(r => ({ id: r.id, registration_ids: r.registrationIds }));
  const messages = prep.rows.map(r => gameMessage(p.org, p.season, notice.kind, r, facts.note, face));
  const messageRows = prep.rows.map(r => ({ id: r.id, email: r.email, teams: teamsOfParts(r.parts) }));
  if (prep.nothingToSay.length) await recordOutcome(prep.nothingToSay, 'skipped');

  // Each batch's rows are written as it comes back, so a request that dies mid-send keeps what already went (a row left
  // `sending` is taken over after ten minutes, and a delivered one must not be mailed again).
  const reachedByTeam = new Map<string, number>();
  const reachedEmails = new Map<string, Set<string>>();
  if (messages.length) {
    const kind = notice.kind === 'schedule_published' ? 'house_league_schedule_published' : 'house_league_games_changed';
    const results = await sendFamilyServiceBatch({
      orgId: p.org.id,
      kind,
      messages, fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null,
      onBatch: async (indexes, result) => {
        const status = result.status === 'sent' ? 'sent' : result.status === 'skipped' && quietTransport() ? 'skipped' : 'failed';
        await recordOutcome(indexes.map(i => messageRows[i].id), status);
        if (status !== 'sent') return;
        for (const i of indexes) for (const t of messageRows[i].teams) {
          reachedByTeam.set(t, (reachedByTeam.get(t) ?? 0) + 1);
          (reachedEmails.get(t) ?? reachedEmails.set(t, new Set()).get(t)!).add(messageRows[i].email);
        }
      },
    });
    // Anything the batches never answered for is a failure, once (recordOutcome only touches rows still `sending`).
    await recordOutcome(messageRows.map(m => m.id), 'failed');
    // Signed-in family accounts Stage 3: the second parents' copies, after the households' rows are recorded (they never
    // change an outcome or the family count). A coach who is a second parent this send reached is skipped as a parent is.
    const registrationIdsByRow = new Map(rows.map(r => [r.id, r.registration_ids]));
    const reached = await sendSecondParentServiceCopies({
      kind, orgId: p.org.id, fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null, results,
      households: messageRows.map((m, i) => ({ firstEmail: m.email, registrationIds: registrationIdsByRow.get(m.id) ?? [], message: messages[i] })),
    });
    for (const r of reached) for (const t of messageRows[r.household].teams) {
      (reachedEmails.get(t) ?? reachedEmails.set(t, new Set()).get(t)!).add(r.to);
    }
  }

  const coachesMissed = notice.kind === 'games_changed' && p.copyCoachesFor
    ? await copyCoaches(p.org, p.season, p.copyCoachesFor, facts, reachedEmails, reachedByTeam, face?.sendOpts.replyTo ?? null) : 0;
  return { silent: prep.claimedRows > 0 && messages.length === 0, coachesMissed };
}

/**
 * The coaches' copy (9d2·2: "copy their coaches"): each changed team's coaches get that team's changes, once per team,
 * never the sender, never a coach who is also a parent THIS send reached with that team's lines (they had the family
 * email — a coach-parent on another team, or whose family email didn't go, still gets the copy). Colleague mail
 * (lib/families-email-coaches.ts), the 9d-1 coach copy's words. Never throws: the families' emails have gone.
 * 4d (call 6): the copy carries the team's practice changes too (`practiceLines`, team lines only, never a child, never
 * notes): "Blues’ schedule changed" when both kinds changed, "Blues’ practices changed" for practices alone.
 * A coach who paused notifications gets none (owner 2026-12-25). Returns how many coaches weren't reached, each once.
 */
async function copyCoaches(org: ScheduleMailOrg, season: ScheduleMailSeason, actorId: string,
  facts: { names: ReadonlyMap<string, string>; linesByTeam: ReadonlyMap<string, string[]>; note: readonly string[] },
  reachedEmails: ReadonlyMap<string, ReadonlySet<string>>, reachedByTeam: ReadonlyMap<string, number>, replyTo: string | null,
  practiceLines: ReadonlyMap<string, string[]> = new Map()): Promise<number> {
  const missed = new Set<string>();
  try {
    const sender = (await memberDisplayName(org.id, actorId)) ?? org.name;
    for (const teamId of new Set([...facts.linesByTeam.keys(), ...practiceLines.keys()])) {
      const team = facts.names.get(teamId);
      const games = facts.linesByTeam.get(teamId) ?? [], practices = practiceLines.get(teamId) ?? [];
      if (!team || (!games.length && !practices.length)) continue;
      const { coaches, held } = await leagueCoachesToTell(org.id, season.id, [teamId], actorId, reachedEmails.get(teamId) ?? new Set());
      for (const c of held) missed.add(c.email);
      if (!coaches.length) continue;
      const subject = games.length && practices.length ? SCHEDULE_EMAIL_WORDS.bothSubject([team])
        : games.length ? SCHEDULE_EMAIL_WORDS.changedSubject([team]) : familySubject([team]);
      const blocks = coachChangeBlocks({ note: games.length ? facts.note : [], games, practices });
      const went = await Promise.all(coaches.map(one => sendCoachCopies(org.id, [one], c => coachCopyWords({
        orgName: org.name, audience: team, families: reachedByTeam.get(teamId) ?? 0,
        subject, body: '', blocks,
        sender, coachName: c.name, league: true,
      }), replyTo)));
      coaches.forEach((c, i) => { if (went[i] === 0) missed.add(c.email); });
    }
  } catch (err) {
    console.error('[league-schedule-mail] the coaches\' copies failed (the families\' emails went):', err instanceof Error ? err.message : String(err));
  }
  return missed.size;
}

/**
 * SEND THE CHANGES AND TELL FAMILIES (f2, and f5's one urgent game): the claim (`sendHeldChanges`), then the emails from
 * the rows it wrote, the coaches copied. `reached` / `failed` are the families' outcome ("Reached 64 of 66 families").
 */
export async function sendChangesAndTell(p: {
  org: ScheduleMailOrg; season: ScheduleMailSeason; divisionId: string; actorId: string; changeIds: readonly string[];
}): Promise<Exclude<SendHeldResult, { refusal: null }> | (Extract<SendHeldResult, { refusal: null }> & ScheduleSendOutcome)> {
  const r = await sendHeldChanges({ orgId: p.org.id, seasonId: p.season.id, divisionId: p.divisionId, actorId: p.actorId, changeIds: p.changeIds });
  if (r.refusal !== null) return r;
  if (!r.notice) return { ...r, reached: 0, failed: 0 };
  const sent = await sendScheduleNotice({ org: p.org, season: p.season, noticeId: r.notice, copyCoachesFor: p.actorId });
  return { ...r, ...sent };
}

// ── 4d · One press for games and practices (call 3, ruled 2026-12-12) ───────────────────────────────────────────

export type ChangesAndPracticesResult =
  | Exclude<SendHeldResult, { refusal: null }>
  | { refusal: 'sending' }
  | { refusal: null; families: number; reached: number; failed: number; news: number; silent: boolean; sentAt: string | null; coachesMissed: number;
      /** The games went, but the practice changes moved under the open window and were not claimed (they keep waiting). */
      practicesLeft: boolean };

/**
 * SEND THE CHANGES, GAMES AND PRACTICES (4d). ⚖ NEVER HALF-SENT, NO MIGRATION:
 *   1. The practice teams the window saw are checked first (`readPracticeChanges` against `practiceSaw`): moved = refused
 *      `changed`, nothing claimed.
 *   2. The games are claimed (`sendHeldChanges`, the existing "the window saw exactly this" refusal). Refused = return it,
 *      practices not claimed.
 *   3. The practices are claimed (`claimPracticeChanges`, the existing practice press, its own refusal). Refused after the
 *      games were claimed = the games still go, alone, and the answer says the practices were left (`practicesLeft`).
 *   4. One email per household from both claims' rows (`sendCombinedNotices`); each row marked in its own table — the
 *      practice row's mark is what moves a team's told snapshot forward (mig 415).
 * A failure between the claims leaves the claimed notice's rows pending: the season's Email families history offers them
 * ("Send to the N it missed" / "Send again"), as for any send that died. The history shows a games line and a practices
 * line for one press (ruled: the price of no migration). With no practice change waiting this is today's send exactly.
 */
export async function sendChangesAndPractices(p: {
  org: ScheduleMailOrg & TellMailOrg; season: LeagueSeason; divisionId: string; actorId: string; changeIds: readonly string[];
  practiceSaw: readonly PracticeSaw[];
}): Promise<ChangesAndPracticesResult> {
  if (!p.practiceSaw.length) {
    const r = await sendChangesAndTell(p);
    if (r.refusal !== null) return r;
    return { refusal: null, families: r.families, reached: r.reached, failed: r.failed, news: r.news, silent: r.silent === true, sentAt: r.sentAt, coachesMissed: r.coachesMissed ?? 0, practicesLeft: false };
  }
  // 1 · the practices the window saw, before anything is claimed.
  const waiting = await readPracticeChanges(p.org.id, p.season.id, p.divisionId);
  if (sawKey(waiting.teams) !== sawKey(p.practiceSaw)) return { refusal: 'changed' };
  // 2 · the games.
  let gameNotice: string | null = null, news = 0, sentAt: string | null = null;
  if (p.changeIds.length) {
    const g = await sendHeldChanges({ orgId: p.org.id, seasonId: p.season.id, divisionId: p.divisionId, actorId: p.actorId, changeIds: p.changeIds });
    if (g.refusal !== null) return g;
    gameNotice = g.notice; news = g.news; sentAt = g.sentAt;
  }
  // 3 · the practices.
  // A claim that THROWS after the games are claimed must not strand them: the games go alone, as for a refusal (the
  // review of 2026-12-12). With no games claimed there is nothing to strand, so the error reaches the route as before.
  const pc: Awaited<ReturnType<typeof claimPracticeChanges>> = await claimPracticeChanges({
    org: p.org, season: p.season, divisionId: p.divisionId, actorId: p.actorId, saw: p.practiceSaw,
  }).catch(err => {
    if (!p.changeIds.length) throw err;
    console.error('[league-schedule-mail] the practice claim failed after the games were claimed (the games go alone):', err instanceof Error ? err.message : String(err));
    return { refusal: 'changed' as const };
  });
  if (pc.refusal !== null) {
    if (!p.changeIds.length) return pc.refusal === 'nothing' ? { refusal: 'nothing' } : pc.refusal === 'sending' ? { refusal: 'sending' } : pc.refusal === 'already' ? { refusal: 'already', by: null, at: null } : { refusal: pc.refusal };
    console.error('[league-schedule-mail] the practice changes were refused after the games were claimed (the games go alone):', pc.refusal);
  }
  const practiceNotice = pc.refusal === null ? pc.noticeId : null;
  // 4 · one email per household.
  const sent = await sendCombinedNotices({ org: p.org, season: p.season, actorId: p.actorId, gameNotice, practiceNotice });
  return {
    refusal: null, ...sent, news: news + (pc.refusal === null ? pc.teamIds.length : 0), sentAt, practicesLeft: pc.refusal !== null,
  };
}

/**
 * Send a games_changed notice and a practices_sent notice from one press as ONE email per household (either may be null).
 * Both have the same households' addresses keyed the same way (normalized). NEVER THROWS: a failure after a claim marks
 * that claim's rows failed (offered again from the history); one before it leaves them pending.
 */
async function sendCombinedNotices(p: {
  org: ScheduleMailOrg & TellMailOrg; season: LeagueSeason; actorId: string; gameNotice: string | null; practiceNotice: string | null;
}): Promise<{ families: number; reached: number; failed: number; silent: boolean; coachesMissed: number }> {
  let gIds: string[] = [], pIds: string[] = [];
  let notice: NoticeRow | null = null;
  try {
    if (p.gameNotice) {
      const { data: n, error } = await supabaseAdmin.from('league_season_notices')
        .select('id, kind, division_id, season_id, family_count').eq('id', p.gameNotice).eq('org_id', p.org.id).maybeSingle();
      if (error) throw new Error(`Couldn't read the notice: ${error.message}`);
      notice = n as NoticeRow;
      const unsent = await fetchAll<{ id: string; status: string }>((a, b) => supabaseAdmin.from('league_schedule_emails')
        .select('id, status').eq('notice_id', notice!.id).in('status', UNSENT).order('id').range(a, b));
      if (unsent.length) gIds = await claimScheduleEmails(p.org.id, notice, unsent);
    }
    if (p.practiceNotice) pIds = (await claimPracticeEmails(p.org.id, p.practiceNotice)) ?? [];
  } catch (err) {
    console.error('[league-schedule-mail] a combined send didn\'t start (its families wait to be sent):', err instanceof Error ? err.message : String(err));
    if (gIds.length) await recordOutcome(gIds, 'failed');
    return finishCombined(notice, p.practiceNotice, { families: 0, reached: 0, failed: 0, silent: false, coachesMissed: 0 });
  }

  try {
    const [face, g, pr] = await Promise.all([
      systemMailFace(p.org),
      notice && gIds.length ? prepareGameEmails(p.org, p.season, notice, gIds) : Promise.resolve(null),
      p.practiceNotice && pIds.length ? preparePracticeEmails(p.org, p.season, p.practiceNotice, pIds) : Promise.resolve(null),
    ]);
    if (g?.nothingToSay.length) await recordOutcome(g.nothingToSay, 'skipped');
    if (pr?.nothingToSay.length) await skipPracticeRows(pr.nothingToSay);

    // One entry per household: its game row, its practice row, or both.
    const byEmail = new Map<string, { g?: GameMailRow; p?: PracticeMailRow }>();
    for (const r of g?.rows ?? []) byEmail.set(r.email, { ...(byEmail.get(r.email) ?? {}), g: r });
    for (const r of pr?.rows ?? []) {
      const k = normalizeGuardianEmail(r.email) ?? r.email;
      byEmail.set(k, { ...(byEmail.get(k) ?? {}), p: r });
    }
    const note = g?.facts.note ?? [];
    const path = schedulePath(p.org, p.season);
    const entries = [...byEmail.entries()].map(([email, e]) => {
      let message: FamilyServiceMessage;
      if (e.g && e.p) {
        const w = combinedScheduleEmailWords({
          club: p.org.name, guardianFirst: e.g.guardianFirst ?? e.p.guardianFirst, games: e.g.parts,
          practices: e.p.parts.filter(x => x.firstDay).map(x => ({ child: x.child, team: x.team, lines: x.lines, firstDay: x.firstDay! })),
          zoneSentence: timesInZoneSentence(), schedulePath: path, note,
        });
        message = { to: email, subject: w.subject, html: leagueScheduleNoticeHtml({ greeting: w.greeting, paragraphs: w.paragraphs, lists: w.lists, link: w.link, outro: w.outro, foot: w.foot ?? null, reason: seasonEmailReason(p.season.name), face }) };
      } else if (e.g) {
        message = gameMessage(p.org, p.season, 'games_changed', e.g, note, face);
      } else {
        message = practiceMessage(p.org, p.season, e.p!, face);
      }
      // The teams this household's email carries lines for: its game parts' and its practice rows' teams.
      const teams = [...new Set([...teamsOfParts(e.g?.parts ?? []), ...teamsOfParts(e.p?.parts ?? [])])];
      return { email, e, message, teams, registrationIds: [...new Set([...(e.g?.registrationIds ?? []), ...(e.p?.registrationIds ?? [])])] };
    });

    const reachedByTeam = new Map<string, number>();
    const reachedEmails = new Map<string, Set<string>>();
    let reached = 0, failed = 0;
    // Two batches by kind (the label the transport logs): anything with a game part is a games email.
    for (const kind of ['house_league_games_changed', 'house_league_practice_times'] as const) {
      const batch = entries.filter(x => (kind === 'house_league_games_changed') === !!x.e.g);
      if (!batch.length) continue;
      const answered = new Set<number>();
      const results = await sendFamilyServiceBatch({
        orgId: p.org.id, kind, messages: batch.map(x => x.message), fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null,
        onBatch: async (indexes, result) => {
          indexes.forEach(i => answered.add(i));
          // In production a transport's "skipped" is a failure, never a quiet outcome (the 9d-3 rule).
          const outcome = result.status === 'sent' ? 'sent' : result.status === 'skipped' && quietTransport() ? 'skipped' : 'failed';
          const ok = outcome !== 'failed';
          if (outcome === 'skipped') console.info('[league-schedule-mail] dev: would have emailed', indexes.map(i => batch[i].email).join(', '));
          const gRows = indexes.map(i => batch[i].e.g?.id).filter((x): x is string => !!x);
          const pRows = indexes.map(i => batch[i].e.p?.id).filter((x): x is string => !!x);
          await Promise.all([recordOutcome(gRows, outcome), recordPracticeOutcome(p.org.id, pRows, outcome)]);
          if (ok) reached += indexes.length; else failed += indexes.length;
          if (!ok) return;
          for (const i of indexes) for (const t of batch[i].teams) {
            reachedByTeam.set(t, (reachedByTeam.get(t) ?? 0) + 1);
            (reachedEmails.get(t) ?? reachedEmails.set(t, new Set()).get(t)!).add(batch[i].email);
          }
        },
      });
      // Anything the batches never answered for is a failure, once (both outcome writes touch only rows still `sending`).
      const missed = batch.filter((_, i) => !answered.has(i));
      if (missed.length) {
        failed += missed.length;
        await recordOutcome(missed.map(x => x.e.g?.id).filter((x): x is string => !!x), 'failed');
        await recordPracticeOutcome(p.org.id, missed.map(x => x.e.p?.id).filter((x): x is string => !!x), 'failed');
      }
      const copies = await sendSecondParentServiceCopies({
        kind, orgId: p.org.id, fromName: face?.sendOpts.fromName ?? null, replyTo: face?.sendOpts.replyTo ?? null, results,
        households: batch.map((x, i) => ({ firstEmail: x.email, registrationIds: x.registrationIds, message: batch[i].message })),
      });
      for (const c of copies) for (const t of batch[c.household].teams) (reachedEmails.get(t) ?? reachedEmails.set(t, new Set()).get(t)!).add(c.to);
    }

    // The coaches' copy (call 6): game lines and practice lines, by team.
    const facts = g?.facts ?? { names: pr?.names ?? new Map<string, string>(), linesByTeam: new Map<string, string[]>(), note: [] as string[] };
    const names = new Map([...(pr?.names ?? []), ...facts.names]);
    const coachesMissed = await copyCoaches(p.org, p.season, p.actorId, { ...facts, names }, reachedEmails, reachedByTeam, face?.sendOpts.replyTo ?? null, pr?.teamLines ?? new Map());
    return finishCombined(notice, p.practiceNotice, { families: entries.length, reached, failed, silent: gIds.length + pIds.length > 0 && entries.length === 0, coachesMissed });
  } catch (err) {
    console.error('[league-schedule-mail] a combined send failed after its claim (its rows are marked failed):', err instanceof Error ? err.message : String(err));
    if (gIds.length) await recordOutcome(gIds, 'failed');
    if (pIds.length) await recordPracticeOutcome(p.org.id, pIds, 'failed');
    return finishCombined(notice, p.practiceNotice, { families: 0, reached: 0, failed: gIds.length + pIds.length, silent: false, coachesMissed: 0 });
  }
}

/** Both notices recounted from their rows (the history's lines), and the press's own outcome returned. */
async function finishCombined(notice: NoticeRow | null, practiceNotice: string | null, out: { families: number; reached: number; failed: number; silent: boolean; coachesMissed: number }) {
  await Promise.all([notice ? refreshCounts(notice) : null, practiceNotice ? recountPracticeNotice(practiceNotice) : null]);
  return out;
}

// ── "See the email" (e2) and "See their email" (f2) ─────────────────────────────────────────────────────────────

/** A sample family's email before the press: `teams` are the teams the email is about. */
export interface ScheduleSample { to: string; words: EmailWords }

async function sampleFor(org: ScheduleMailOrg, season: ScheduleMailSeason, kind: NoticeKind, teamIds: ReadonlySet<string>,
  names: ReadonlyMap<string, string>, linesByTeam: ReadonlyMap<string, string[]>, pick?: (families: RegRow[][]) => RegRow[] | undefined,
  note: readonly string[] = []): Promise<ScheduleSample | null> {
  const regs = await fetchAllIn<RegRow & { guardian_email: string | null }>([...teamIds], (c, a, b) => supabaseAdmin.from('league_registrations')
    .select('id, player_first_name, player_last_name, guardian_first_name, team_id, status, guardian_email')
    .eq('season_id', season.id).eq('status', 'active').in('team_id', c).order('id').range(a, b));
  const children = regs.map(r => ({ ...r, registrationId: r.id, email: r.guardian_email ?? '', childName: `${r.player_first_name} ${r.player_last_name}`, teamId: r.team_id ?? '' }));
  const list = [...familiesFor(children, teamIds).values()].map(f => f.sort((a, b) => a.childName.localeCompare(b.childName)));
  // The family with the most children (the email's fullest shape), then by name — or the caller's own pick.
  const family = pick?.(list) ?? [...list].sort((a, b) => b.length - a.length || a[0].player_first_name.localeCompare(b[0].player_first_name))[0];
  if (!family) return null;
  const byId = new Map(family.map(r => [r.id, r]));
  const parts = partsOf(family.map(r => r.id), byId, names, linesByTeam);
  if (!parts.length) return null;
  return {
    to: family[0].player_last_name ? SW.oneFamilyTo(family[0].player_last_name) : (family[0].guardian_first_name ?? ''),
    words: wordsFor(org, season, kind, family[0].guardian_first_name, parts, note),
  };
}

/**
 * 4d · "See their email" with practice changes waiting: one household as the press will email it — the fullest shape first
 * (both kinds, then children on two teams, then the most children, then by name), in the words `sendCombinedNotices` picks
 * (combined, games alone, or practices alone). Households are the practice send's readers' for practice teams and the game
 * send's grouping for game teams, keyed on the same normalized address.
 */
async function combinedSample(org: ScheduleMailOrg, season: ScheduleMailSeason, divisionId: string, held: readonly HeldGameOf[],
  nets: readonly TeamsNet[], practices: PracticeChangesRead): Promise<ScheduleSample | null> {
  const [names, placeOf, note] = await Promise.all([teamNames(divisionId), placeReader(org.id), rainoutLinesFor(held.flatMap(h => h.changeIds))]);
  const linesByTeam = nets.length ? changedLinesByTeam(nets, names, placeOf) : new Map<string, string[]>();
  const practiceByTeam = new Map(practices.teams.map(t => [t.teamId, t]));
  const teamIds = new Set([...linesByTeam.keys(), ...practiceByTeam.keys()]);
  const regs = await fetchAllIn<RegRow & { guardian_email: string | null }>([...teamIds], (c, a, b) => supabaseAdmin.from('league_registrations')
    .select('id, player_first_name, player_last_name, guardian_first_name, team_id, status, guardian_email')
    .eq('season_id', season.id).eq('status', 'active').in('team_id', c).order('id').range(a, b));
  const children = regs.map(r => ({ ...r, registrationId: r.id, email: r.guardian_email ?? '', childName: `${r.player_first_name} ${r.player_last_name}`, teamId: r.team_id ?? '' }));
  // A practice part reaches only an address the practice send can use (`readHouseholds`, published, sendable).
  const practiceEmails = new Set(practices.households.map(h => normalizeGuardianEmail(h.email) ?? h.email));
  const shapes = [...familiesFor(children, teamIds).entries()].map(([email, kids]) => {
    const sorted = kids.sort((a, b) => a.childName.localeCompare(b.childName));
    const games = partsOf(sorted.map(k => k.id), new Map(sorted.map(k => [k.id, k])), names, linesByTeam);
    const prac = practiceEmails.has(email) ? sorted.flatMap(k => {
      const t = practiceByTeam.get(k.team_id ?? '');
      return t && t.lines.length && t.change.firstDay
        ? [{ child: k.player_first_name.trim() || k.childName, team: t.name, lines: t.lines, firstDay: t.change.firstDay, teamId: t.teamId }]
        : [];
    }) : [];
    return { kids: sorted, games, prac, teams: new Set(sorted.map(k => k.teamId)).size };
  }).filter(s => s.games.length || s.prac.length);
  const pick =shapes.sort((a, b) => Number(!!(b.games.length && b.prac.length)) - Number(!!(a.games.length && a.prac.length))
    || b.teams - a.teams || b.kids.length - a.kids.length || a.kids[0].player_first_name.localeCompare(b.kids[0].player_first_name))[0];
  if (!pick) return null;
  const first = pick.kids[0];
  const to = first.player_last_name ? SW.oneFamilyTo(first.player_last_name) : (first.guardian_first_name ?? '');
  if (pick.games.length && pick.prac.length) {
    return { to, words: combinedScheduleEmailWords({ club: org.name, guardianFirst: first.guardian_first_name, games: pick.games, practices: pick.prac, zoneSentence: timesInZoneSentence(), schedulePath: schedulePath(org, season), note }) };
  }
  if (pick.games.length) return { to, words: wordsFor(org, season, 'games_changed', first.guardian_first_name, pick.games, note) };
  return {
    to,
    words: practiceTimesEmailWords({ club: org.name, season: season.name, guardianFirst: first.guardian_first_name, zoneSentence: timesInZoneSentence(),
      parts: pick.prac.map(x => ({ ...x, kind: 'change' as const })) }),
  };
}

/** e2's "See the email": the division's family with the most children, as Publish would email them now. */
export async function publishSample(org: ScheduleMailOrg, season: ScheduleMailSeason, divisionId: string): Promise<ScheduleSample | null> {
  const [names, placeOf] = await Promise.all([teamNames(divisionId), placeReader(org.id)]);
  const linesByTeam = await publishedLinesByTeam(season.id, divisionId, names, placeOf);
  return sampleFor(org, season, 'schedule_published', new Set(names.keys()), names, linesByTeam);
}

/** f2's "See their email": the family with children on two of the changed games' teams (else the fullest one). */
export async function changesSample(org: ScheduleMailOrg, season: ScheduleMailSeason, divisionId: string, held: readonly HeldGameOf[],
  practices?: PracticeChangesRead): Promise<ScheduleSample | null> {
  const nets: TeamsNet[] = held.filter(h => h.news).map(h => ({ net: h.news!, homeTeamId: h.homeTeamId, awayTeamId: h.awayTeamId }));
  // 4d: with practice changes waiting, the sample is the press's own email — combined for a household with both kinds.
  if (practices?.teams.length) return combinedSample(org, season, divisionId, held, nets, practices);
  if (!nets.length) return null;
  const [names, placeOf, note] = await Promise.all([teamNames(divisionId), placeReader(org.id), rainoutLinesFor(held.flatMap(h => h.changeIds))]);
  const linesByTeam = changedLinesByTeam(nets, names, placeOf);
  const teams = new Set([...linesByTeam.keys()]);
  return sampleFor(org, season, 'games_changed', teams, names, linesByTeam,
    list => list.filter(f => new Set(f.map(r => r.team_id)).size > 1).sort((a, b) => a[0].player_first_name.localeCompare(b[0].player_first_name))[0],
    note);
}
