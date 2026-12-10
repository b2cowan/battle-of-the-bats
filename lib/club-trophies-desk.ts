import 'server-only';
/**
 * THE TROPHY CASE, THE CLUB'S SIDE (Club Website Stage 8, Session 8A; mig 609; plan §7 T2–T4, T13, T16, T20). The club keeps
 * its trophies by hand: add one, add several from one tournament, edit, hide with a reason, put back, remove.
 *
 * ⚖ A trophy is a SAVED COPY (finding 1). Picking one of the club's teams copies its name, age group and level AS TEXT, read
 *   here from the team at save, never from the window, and never read back (legal §1: the name only, no coach, roster or
 *   players). `rep_team_id` is a reference only.
 * ⚖ The club's own words (a typed team, the event, where, another finish) go through the News desk's one name check
 *   (`nameCheck`, finding 6). Asked once in each window, never refused (/legal MUST 1, T16); "Save anyway" records who and when
 *   (the mig 588 pattern), never the player's name. Hide never asks; Put back asks again, before the row goes back up.
 * ⚖ Our logic never writes or offers a name (MUST 2): every word stored here was typed or picked by the club.
 * ⚖ Nothing is sent to anyone when a row is added, hidden or removed (amended MUST 18). Nothing here is public (8C reads it).
 * ⚖ 8C-2, News both ways (T10): a trophy links to ONE of the club's own written posts (`news_post_id`), for a seat that opens
 *   News. "Also post it in News" starts a draft through the News desk's own save; it is never published from here.
 *
 * Every read and write is scoped `.eq('org_id', org.id)`. Unexpected database errors are thrown (withObservability has them).
 */
import { supabaseAdmin } from './supabase-admin';
import { formatStoredDate, orgDayKey, tournamentToday } from './timezone';
import { isUuid } from './utils';
import { names } from './club-photos-club';
import { nameChecks } from './club-name-check';
import { readTeamPlaces } from './team-order-server';
import { orderTeams, pickAges, placeByName, type PickAge } from './team-order';
import { fetchAll, fetchAllIn } from './supabase-paging';
import {
  SEVERAL_MAX, TROPHY_MAX, cleanText, readEventPart, readFinishPart, readTypedTeam,
  type FinishPart, type TeamCopy, type TrophyFinish, type TrophyInputRefusal, type TrophyLevel, type TrophyListRow,
} from './club-trophies-rules';
import { fromCoach, fromHouseLeague, fromOurTournament, newsDraftHeadline } from './club-trophies-words';
import { saveClubPost } from './club-news-desk';
import { NEWS_HEADLINE_MAX } from './club-news-rules';
import { postPhotos } from './club-photos-news';
import {
  closeReport, dismissReport, endedOutsideTournament, readClubReports, readDismissedReports, reopenDismissedReport, reopenReports, skipRemovedAnswer,
  type ReportRead, type WaitingItem,
} from './club-trophy-reports';
import {
  finishFor, offerKey, readChanged, readProductOffers, readTournamentLines, standingNow, type FactSeen, type TournamentLine,
} from './club-trophy-offers';
import { applyFix, isReady, readImport, type ImportFix, type ImportRead } from './club-trophies-import';
import type { Organization } from './types';
import { isHoldRefusal, readClubSiteHolds, resultHeld, type ClubSiteHolds } from './club-site-holds';

/** Is this offer a result our staff hold (a removed held trophy, offered again)? The offer's ids, in the row's column names. */
const offerHeld = (holds: ClubSiteHolds, a: { sourceIds: Parameters<typeof resultHeld>[1]; team: { repTeamId: string | null; leagueTeamId: string | null } }): boolean =>
  resultHeld(holds, { ...a.sourceIds, rep_team_id: a.team.repTeamId, league_team_id: a.team.leagueTeamId });

// ── Reading ────────────────────────────────────────────────────────────────────────────────────────────────────

const COLS = 'id, year, won_on, team_name, age_group, team_level, rep_team_id, league_team_id, event_name, event_level, where_text, finish, finish_text, '
  + 'source, source_event_id, source_tournament_id, source_division_id, source_league_division_id, fact_seen, '
  + 'state, hidden_reason, hidden_by, hidden_at, hidden_by_staff, created_by, created_at, names_player_confirmed_by, names_player_confirmed_at, news_post_id';

type DbRow = {
  id: string; year: number; won_on: string | null; team_name: string; age_group: string | null; team_level: string | null; rep_team_id: string | null;
  league_team_id: string | null;
  event_name: string; event_level: TrophyLevel; where_text: string | null; finish: TrophyFinish; finish_text: string | null;
  source: TrophySource; source_event_id: string | null; source_tournament_id: string | null; source_division_id: string | null;
  source_league_division_id: string | null; fact_seen: FactSeen | null;
  state: 'on_site' | 'hidden'; hidden_reason: string | null; hidden_by: string | null; hidden_at: string | null; hidden_by_staff: boolean;
  created_by: string | null; created_at: string; names_player_confirmed_by: string | null; names_player_confirmed_at: string | null;
  news_post_id: string | null;
};

export type TrophySource = 'typed' | 'coach_report' | 'our_tournament' | 'house_league' | 'import';

/** One row of the club's list. Who and when are the club's own (admin-side only, MUST 13); dates are day keys. */
export type TrophyDeskRow = TrophyListRow & {
  repTeamId: string | null;
  state: 'on_site' | 'hidden';
  source: TrophySource;
  /** Added from a coach's answer that still exists, so removing it leaves the answer in Skipped. */
  fromAnswer: boolean;
  /** Who added it: the admin who typed or imported it, or the coach who reported it (staff; the club's side only). */
  added: { on: string; by: string | null };
  hidden: { on: string; by: string | null; reason: string } | null;
  namesConfirmed: { on: string; by: string | null } | null;
  /** T14: a product result whose source says something else now. Never moves the row; the club decides. */
  changed: { league: boolean; teamName: string; now: string; canUpdate: boolean } | null;
  /** 8C-2 (T10): the club's News post this trophy links to (its story), or null. */
  newsPostId: string | null;
  /** Our staff hold it (mig 623; from the moment the club was told): no Put it back, no News link; the club may still edit or
   *  remove it (D1). */
  held: boolean;
  /** Our staff took it off (mig 623): hidden with no club reason. The window says so; only FieldLogicHQ puts it back. */
  staffHidden: boolean;
  /** Told, ten days running, and still on the site: the last of them, a day key. The row says "A name to take out by …". */
  told: string | null;
};
/** One of the club's own written posts, as the Add window's "News post" picker lists it (8C-2). Only a club post can be linked:
 *  the automatic posts (a win, tryouts, open spots) come and go by themselves (owner 2026-12-08). */
export type TrophyNewsPost = { id: string; headline: string; state: 'draft' | 'on_site' | 'taken_down'; day: string };
/** A trophy linked to a post, as the News window names it (the club's side; a hidden one is said so). */
export type LinkedTrophy = { id: string; year: number; teamName: string; event: string; hidden: boolean };
/** What "Add to the trophy case" on a News post opens on: the post linked, its year, and the team when its photos name one. */
export type TrophyPostSeed = { postId: string; year: number; repTeamId: string | null };
/** A team the Add window offers: the copy it would save today. */
/** `levelId`: the heading the Add windows' team list puts it under (the team picker standard, Stage 3b item 4). */
export type TrophyTeamOption = { id: string; name: string; ageGroup: string | null; levelId: string | null; level: string | null } & Partial<PickAge>;

/** One item in "To approve" (T8, T12): a coach's answer or one of the product's own results, as the Add window would save it. */
export type TrophyApproveItem = {
  key: string;
  kind: 'coach_report' | 'our_tournament' | 'house_league';
  /** The coach's answer as the club saw it: the add and the skip are conditional on it (/db). */
  answeredAt: string | null;
  year: number; wonOn: string | null; teamName: string; ageGroup: string | null; teamLevel: string | null;
  event: string; eventLevel: TrophyLevel; finish: TrophyFinish; finishText: string | null; where: string | null;
  /** Where it came from, in fixed words (the coach's name is staff, the club's side only). */
  from: string;
};
/** One item the club skipped (the Skipped view, owner 2026-12-07): the item as To approve showed it, and who skipped it, when.
 *  Only what would be offered today if it had not been skipped; Put it back returns it to To approve. */
export type TrophySkippedItem = TrophyApproveItem & { skipped: { on: string; by: string | null } };
export type TrophyDesk = {
  rows: TrophyDeskRow[]; teams: TrophyTeamOption[]; toApprove: TrophyApproveItem[]; waiting: WaitingItem[]; skipped: TrophySkippedItem[];
  /** 8C-2: the club's written posts for the "News post" picker; null for a seat that does not open News (the lines don't show). */
  newsPosts: TrophyNewsPost[] | null;
  /** Follow-ups B1: one quiet line per finished tournament with public champions (lib/club-trophy-offers.ts readTournamentLines).
   *  Empty for a seat that cannot link a team, or a club with no rep teams: its "Open its teams" would lead nowhere. */
  lines: TournamentLine[];
};

const PAGE = 1000;
const MAX_ROWS = 20000;

async function trophyRows(orgId: string): Promise<DbRow[]> {
  const out: DbRow[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await supabaseAdmin.from('club_trophies').select(COLS).eq('org_id', orgId)
      .order('year', { ascending: false }).order('id').range(from, from + PAGE - 1);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as DbRow[]));
    if ((data ?? []).length < PAGE) break;
  }
  return out;
}

/** The club's teams the Add window offers (its rep teams, not archived), in the club's one team order, each with the copy a
 *  pick would save today. The age group shows only once the club has checked its list (the team list's rule). */
export async function trophyTeamOptions(org: Organization, onlyIds?: readonly string[]): Promise<TrophyTeamOption[]> {
  if (onlyIds && onlyIds.length === 0) return [];
  let q = supabaseAdmin.from('rep_teams').select('id, name, group_id, label_id, created_at').eq('org_id', org.id).eq('is_archived', false);
  if (onlyIds) q = q.in('id', [...onlyIds]);
  const { data, error } = await q;
  if (error) throw error;
  const teams = (data ?? []).map(t => ({
    id: t.id as string, name: t.name as string, groupId: (t.group_id as string | null) ?? null,
    labelId: (t.label_id as string | null) ?? null, createdAt: (t.created_at as string | null) ?? null,
  }));
  if (teams.length === 0) return [];
  const read = await readTeamPlaces(org, teams);
  const placeOf = (t: { id: string; name: string }) => read.places.get(t.id) ?? placeByName(t.name);
  const ages = pickAges(teams, t => t.id, placeOf, read.ordered);
  return orderTeams(teams, placeOf, read.ordered)
    .map(t => ({ id: t.id, name: t.name, ageGroup: placeOf(t).age?.name ?? null, levelId: placeOf(t).level?.id ?? null, level: placeOf(t).level?.name ?? null, ...ages.get(t.id) }));
}

/** The copies the given teams give today, read from the teams (never from the window), by id. A team that is not the club's,
 *  or is archived, is missing. */
async function teamCopies(org: Organization, ids: readonly unknown[]): Promise<Map<string, TeamCopy & { repTeamId: string }>> {
  const asked = [...new Set(ids.filter(isUuid))];
  const teams = await trophyTeamOptions(org, asked);
  // Cut to the saved copy's lengths (mig 609 CHECKs): a team or a place named longer than a trophy holds still saves.
  return new Map(teams.map(t => [t.id, {
    repTeamId: t.id, teamName: cut(t.name, TROPHY_MAX.team) ?? '', ageGroup: cut(t.ageGroup, TROPHY_MAX.age), teamLevel: cut(t.level, TROPHY_MAX.level),
  }]));
}

/** The copy one of the club's teams gives today. Null when it is not the club's. */
async function teamCopy(org: Organization, repTeamId: unknown): Promise<(TeamCopy & { repTeamId: string }) | null> {
  return isUuid(repTeamId) ? (await teamCopies(org, [repTeamId])).get(repTeamId) ?? null : null;
}

/** `news`: the seat opens News (the News door's own rule, read by the route): only then are the club's posts listed.
 *  `lines`: the seat can link a team (the route's rule), with the tournaments it may open; null shows no line (ruling B1). */
export async function readTrophyDesk(
  org: Organization, seesLeague: boolean, news = false, lines: { inScope: (tournamentId: string) => boolean } | null = null,
): Promise<TrophyDesk> {
  const today = tournamentToday();
  const [rows, teams, reports, dismissed, facts, newsPosts, holds, tournamentLines] = await Promise.all([
    trophyRows(org.id), trophyTeamOptions(org), readClubReports(org), readDismissedReports(org), productFacts(org, today, seesLeague),
    news ? clubPostsToLink(org.id) : Promise.resolve(null),
    readClubSiteHolds(org.id),
    // A failed read costs the club the line, never the tab (the offers' own rule).
    lines ? readTournamentLines(org.id, today, lines.inScope).catch(e => { console.error('[club-trophies-desk] tournament lines failed:', e); return []; })
      : Promise.resolve([]),
  ]);
  // To approve and Skipped split ONE read of the product's results and skips, so an item is never in both (review 2026-12-07).
  const approve = approvables(today, rows, reports.toApprove, teams, facts);
  const skippedItems = approvables(today, rows, dismissed, teams, facts, 'skipped');
  // The coach who reported a row is the one who answered (the report row), not the admin who added it.
  const reportedBy = await reportersOf(rows.flatMap(r => (r.source === 'coach_report' && r.source_event_id ? [r.source_event_id] : [])));
  // House league's standings are read only by a club that sees house league (the plan's door, review 2026-12-07).
  const changed = await readChanged(rows.filter(r => r.fact_seen && (seesLeague || r.source !== 'house_league'))
    .map(r => ({ id: r.id, source: r.source, fact: r.fact_seen!, tournamentId: r.source_tournament_id })));
  const people = await names(org.id, [
    ...rows.flatMap(r => [r.created_by, r.hidden_by, r.names_player_confirmed_by]), ...reportedBy.values(),
    ...reports.toApprove.map(a => a.answeredById), ...dismissed.map(a => a.answeredById), ...skippedItems.map(a => a.skipped?.by ?? null),
  ]);
  const person = (id: string | null | undefined): string | null => (id ? people[id] || null : null);
  return {
    teams,
    newsPosts,
    // Only a club with rep teams: the line asks it to link one of them.
    lines: teams.length > 0 ? tournamentLines : [],
    toApprove: approve.map(a => toItem(a, person)),
    skipped: skippedItems.map(a => ({ ...toItem(a, person), skipped: { on: orgDayKey(a.skipped!.at), by: person(a.skipped!.by) } })),
    waiting: reports.waiting,
    rows: rows.map(r => {
      const c = changed.get(r.id);
      return {
        id: r.id, year: r.year, wonOn: r.won_on, teamName: r.team_name, ageGroup: r.age_group, teamLevel: r.team_level, repTeamId: r.rep_team_id,
        event: r.event_name, eventLevel: r.event_level, where: r.where_text, finish: r.finish, finishText: r.finish_text,
        source: r.source, state: r.state, fromAnswer: r.source === 'coach_report' && !!r.source_event_id,
        added: {
          on: orgDayKey(r.created_at),
          by: r.source === 'coach_report' && r.source_event_id ? person(reportedBy.get(r.source_event_id)) : person(r.created_by),
        },
        hidden: r.state === 'hidden' && r.hidden_at && r.hidden_reason
          ? { on: orgDayKey(r.hidden_at), by: person(r.hidden_by), reason: r.hidden_reason } : null,
        namesConfirmed: r.names_player_confirmed_at
          ? { on: orgDayKey(r.names_player_confirmed_at), by: person(r.names_player_confirmed_by) } : null,
        changed: c ? { league: r.source === 'house_league', teamName: c.teamName || r.team_name, now: c.now, canUpdate: finishFor(c.now) !== null } : null,
        newsPostId: r.news_post_id,
        held: holds.trophies.has(r.id),
        staffHidden: r.hidden_by_staff,
        told: r.state === 'on_site' ? holds.toldTrophies.get(r.id) ?? null : null,
      };
    }),
  };
}

// ── The line about a finished tournament (follow-ups B1) ───────────────────────────────────────────────────────

/** The registrations of one tournament whose championship waits under To approve (follow-ups B1: the team record says so once
 *  linked). The same derivation To approve uses, without the coaches' answers, the names or the News list. */
export async function waitingRegistrations(org: Organization, tournamentId: string): Promise<string[]> {
  const today = tournamentToday();
  const [rows, teams, facts] = await Promise.all([trophyRows(org.id), trophyTeamOptions(org), productFacts(org, today, false)]);
  return approvables(today, rows, [], teams, facts)
    .flatMap(a => (a.kind === 'our_tournament' && a.sourceIds.source_tournament_id === tournamentId && a.factSeen ? [a.factSeen.team_id] : []));
}

/** Dismiss: the line goes for the whole club, for good (mig 627; the line itself is lib/club-trophy-offers.ts
 *  readTournamentLines). Only a tournament this club hosted (the table's trigger says the same); a second press is a no-op. */
export async function dismissTournamentLine(orgId: string, tournamentId: unknown): Promise<{ ok: true } | { ok: false; code: 'gone' }> {
  if (!isUuid(tournamentId)) return { ok: false, code: 'gone' };
  const { data: t, error: readErr } = await supabaseAdmin.from('tournaments').select('id').eq('org_id', orgId).eq('id', tournamentId).maybeSingle();
  if (readErr) throw readErr;
  if (!t) return { ok: false, code: 'gone' };
  const { error } = await supabaseAdmin.from('club_trophy_line_dismissals')
    .upsert({ tournament_id: tournamentId, org_id: orgId }, { onConflict: 'tournament_id', ignoreDuplicates: true });
  if (error) throw error;
  return { ok: true };
}

// ── News both ways (8C-2, T10) ─────────────────────────────────────────────────────────────────────────────────

/** The club's own written posts, newest first, for the picker. Only `kind = 'club'` (owner 2026-12-08). */
async function clubPostsToLink(orgId: string): Promise<TrophyNewsPost[]> {
  const rows = await fetchAll<{ id: string; headline: string | null; state: TrophyNewsPost['state']; posted_at: string | null; created_at: string }>(
    (from, to) => supabaseAdmin.from('news_posts').select('id, headline, state, posted_at, created_at')
      .eq('org_id', orgId).eq('kind', 'club').order('created_at', { ascending: false }).order('id').range(from, to));
  return rows.flatMap(p => (p.headline ? [{ id: p.id, headline: p.headline, state: p.state, day: orgDayKey(p.posted_at ?? p.created_at) }] : []));
}

/** Is this one of the club's own written posts (the only kind a trophy links to)? Any state: Story shows only while it is up. */
async function isClubPost(orgId: string, postId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('news_posts').select('id').eq('org_id', orgId).eq('id', postId).eq('kind', 'club').maybeSingle();
  if (error) throw error;
  return !!data;
}

/**
 * The trophies linked to one post, for its News window (the club's side, a seat that keeps the trophy case: the News route asks
 * `mayKeepTrophyCase`'s rule before calling). Hidden ones are named as hidden; nothing here is public.
 */
export async function linkedTrophies(orgId: string, postId: string): Promise<LinkedTrophy[]> {
  if (!isUuid(postId)) return [];
  const { data, error } = await supabaseAdmin.from('club_trophies').select('id, year, team_name, event_name, state')
    .eq('org_id', orgId).eq('news_post_id', postId).order('year', { ascending: false }).order('id').limit(50);
  if (error) throw error;
  return (data ?? []).map(t => ({ id: t.id as string, year: t.year as number, teamName: t.team_name as string, event: t.event_name as string, hidden: t.state === 'hidden' }));
}

/** "Add to the trophy case" on a News post (T10): the post linked, the year it went up (or was started), and the team when the
 *  post's photos are filed under exactly one of the club's teams. Null for anything but one of the club's own written posts. */
export async function trophySeedFromPost(org: Organization, postId: unknown): Promise<TrophyPostSeed | null> {
  if (!isUuid(postId)) return null;
  // The post and its photos side by side (the photos are dropped if it is not the club's own written post).
  const [{ data, error }, photos] = await Promise.all([
    supabaseAdmin.from('news_posts').select('id, kind, posted_at, created_at').eq('org_id', org.id).eq('id', postId).maybeSingle(),
    postPhotos(org.id, [postId]),
  ]);
  if (error) throw error;
  if (!data || data.kind !== 'club') return null;
  const teamIds = [...new Set((photos.get(postId) ?? []).map(p => p.teamId).filter((t): t is string => !!t))];
  const team = teamIds.length === 1 ? await teamCopy(org, teamIds[0]) : null;
  return { postId, year: Number(orgDayKey((data.posted_at ?? data.created_at) as string).slice(0, 4)), repTeamId: team?.repTeamId ?? null };
}

/** The link a save asks for: `undefined` leaves it as it is (a seat with no News, or a window that didn't send it), null clears
 *  it, an id must be one of the club's own written posts. */
async function readNewsLink(orgId: string, input: Record<string, unknown>, news: boolean, kept: string | null | undefined): Promise<{ ok: true; value: string | null | undefined } | { ok: false; code: 'post_gone' }> {
  // The link the trophy already has is left as it is (no re-read: a deleted post nulls it, a post's club and kind never change).
  if (!news || input.newsPostId === undefined || (kept !== undefined && (input.newsPostId || null) === kept)) return { ok: true, value: undefined };
  if (input.newsPostId === null || input.newsPostId === '') return { ok: true, value: null };
  return isUuid(input.newsPostId) && (await isClubPost(orgId, input.newsPostId)) ? { ok: true, value: input.newsPostId } : { ok: false, code: 'post_gone' };
}

/**
 * "Also post it in News" (T10): a News DRAFT in the fixed sentence, through the News desk's own save (a draft is never checked
 * there; the publish-time name check runs when the club posts), then linked to the trophy. Never published by itself. The draft
 * holds the headline only; the story box is the club's. Null when it could not start (the trophy is saved either way).
 */
async function startNewsDraft(org: Organization, userId: string, trophyId: string, t: Parameters<typeof newsDraftHeadline>[0], seesLeague: boolean, today: string): Promise<string | null> {
  try {
    const saved = await saveClubPost(org, userId, { action: 'draft', headline: newsDraftHeadline(t, Number(today.slice(0, 4)), NEWS_HEADLINE_MAX) }, seesLeague);
    if (!saved.ok) return null;
    const { data, error } = await supabaseAdmin.from('club_trophies').update({ news_post_id: saved.postId })
      .eq('org_id', org.id).eq('id', trophyId).select('id');
    if (!error && (data ?? []).length > 0) return saved.postId;
    // The link did not land (an error, or the trophy went in between): take back the draft just made, so the window's "write it in
    // News" is true and a retry never leaves two. Only this fresh draft: nothing else points at it yet.
    const { error: undo } = await supabaseAdmin.from('news_posts').delete().eq('org_id', org.id).eq('id', saved.postId).eq('state', 'draft');
    if (undo) console.error('[club-trophies-desk] an unlinked News draft was left behind:', saved.postId, undo);
    if (error) throw error;
    return null;
  } catch (err) {
    console.error('[club-trophies-desk] the News draft did not start (the trophy is saved):', err);
    return null;
  }
}

/** Who answered each reported tournament (the coach), by event id. */
async function reportersOf(eventIds: readonly string[]): Promise<Map<string, string | null>> {
  const rows = await fetchAllIn<{ event_id: string; answered_by: string | null }>(eventIds, (chunk, from, to) =>
    supabaseAdmin.from('club_trophy_reports').select('event_id, answered_by').in('event_id', chunk).order('event_id').range(from, to));
  return new Map(rows.map(r => [r.event_id, r.answered_by]));
}

// ── To approve (T8, T12) ───────────────────────────────────────────────────────────────────────────────────────

/** An item as the server re-derives it: the words the Add window opens on, and the source the saved row will carry. */
type Approvable = {
  key: string; kind: TrophyApproveItem['kind']; answeredAt: string | null;
  team: TeamCopy & { repTeamId: string | null; leagueTeamId: string | null };
  event: string; eventLevel: TrophyLevel; finish: TrophyFinish; finishText: string | null; where: string | null; year: number; wonOn: string | null;
  sourceIds: { source_event_id?: string; source_tournament_id?: string; source_division_id?: string; source_league_division_id?: string };
  factSeen: FactSeen | null;
  from: { coachId?: string | null; answeredAt?: string; division?: string; shared?: boolean };
  /** The Skipped view's: who skipped it, when (a coach's answer: who closed it). Null in To approve. */
  skipped: { at: string; by: string | null } | null;
};

/** The day it was won, from the source's last day: only when it has passed and fits the year (mig 611). The club can clear it. */
const dayFor = (lastDay: string | null, year: number, today: string): string | null =>
  (lastDay && lastDay <= today && Math.abs(Number(lastDay.slice(0, 4)) - year) <= 1 ? lastDay : null);

/** A word cut to its column's length and trimmed again (mig 609 keeps every word trimmed); nothing left is null. */
function cut(v: string | null | undefined, max: number): string | null { return v ? v.slice(0, max).trim() || null : null; }

/**
 * Everything "To approve" holds today, re-derived on the server: the coaches' open answers, and the product's results the club
 * has not added (one-per-fact, mig 609's uniques) or skipped (mig 612). `rows` is the club's saved list (read once by the caller).
 * `which: 'skipped'` is the Skipped view (owner 2026-12-07): the same derivation, keeping only the results the club skipped, with
 * `reports` the coaches' DISMISSED answers. One derivation for both, so a put-back item reads exactly as it did before the skip.
 */
function approvables(
  today: string, rows: readonly DbRow[], reports: readonly ReportRead[], teams: readonly TrophyTeamOption[],
  { offers, skips }: ProductFacts, which: 'open' | 'skipped' = 'open',
): Approvable[] {
  // A coach's answer whose trophy is already saved is never offered again (a claim that outlived its write, review 2026-12-07).
  const reported = new Set(rows.flatMap(r => (r.source_event_id ? [r.source_event_id] : [])));
  const added = new Set(rows.flatMap(r => [
    r.source_division_id && r.rep_team_id ? `t:${r.source_division_id}:${r.rep_team_id}` : null,
    r.source_league_division_id && r.league_team_id ? `h:${r.source_league_division_id}:${r.league_team_id}` : null,
  ].filter((k): k is string => !!k)));
  // A team the club no longer keeps (archived) still reports its own name, with no age group or level.
  const repCopy = (repTeamId: string, name: string): Approvable['team'] => {
    const t = teams.find(x => x.id === repTeamId);
    return {
      repTeamId: t ? repTeamId : null, leagueTeamId: null, teamName: cut(t?.name ?? name, TROPHY_MAX.team) ?? '',
      ageGroup: cut(t?.ageGroup ?? null, TROPHY_MAX.age), teamLevel: cut(t?.level ?? null, TROPHY_MAX.level),
    };
  };
  const out: Approvable[] = reports.filter(r => (r.teamName || r.teamId) && !reported.has(r.eventId)).map(r => {
    const year = r.seasonYear ?? Number(r.lastDay.slice(0, 4));
    return {
      key: `r:${r.eventId}`, kind: 'coach_report', answeredAt: r.answeredAt,
      team: repCopy(r.teamId, r.teamName),
      event: cut(r.event, TROPHY_MAX.event) ?? '', eventLevel: 'tournament', finish: r.answer, finishText: r.finishText,
      where: cut(r.where, TROPHY_MAX.where), year, wonOn: dayFor(r.lastDay, year, today),
      sourceIds: { source_event_id: r.eventId }, factSeen: null,
      from: { coachId: r.answeredById, answeredAt: r.answeredAt },
      skipped: r.closedAt ? { at: r.closedAt, by: r.closedById ?? null } : null,
    };
  });
  for (const o of offers) {
    const skip = skips.get(offerKey(o)) ?? null;
    if (!!skip !== (which === 'skipped')) continue;
    if (o.kind === 'our_tournament') {
      if (added.has(`t:${o.divisionId}:${o.repTeamId}`)) continue;
      out.push({
        key: offerKey(o), kind: 'our_tournament', answeredAt: null, team: repCopy(o.repTeamId, ''),
        event: cut(o.tournamentName, TROPHY_MAX.event) ?? '', eventLevel: 'tournament', finish: 'champions', finishText: null, where: null,
        year: o.year, wonOn: dayFor(o.lastDay, o.year, today),
        sourceIds: { source_tournament_id: o.tournamentId, source_division_id: o.divisionId },
        factSeen: { team_id: o.teamId, division_id: o.divisionId, year: o.year, standing: 'champions' },
        from: { division: o.divisionName }, skipped: skip,
      });
    } else {
      if (added.has(`h:${o.leagueDivisionId}:${o.leagueTeamId}`)) continue;
      out.push({
        key: offerKey(o), kind: 'house_league', answeredAt: null,
        team: { repTeamId: null, leagueTeamId: o.leagueTeamId, teamName: cut(o.teamName, TROPHY_MAX.team) ?? '', ageGroup: cut(o.divisionName, TROPHY_MAX.age), teamLevel: null },
        event: cut(o.seasonName, TROPHY_MAX.event) ?? '', eventLevel: 'house_league', finish: 'champions', finishText: null, where: null,
        year: o.year, wonOn: dayFor(o.lastDay, o.year, today),
        sourceIds: { source_league_division_id: o.leagueDivisionId },
        factSeen: { team_id: o.leagueTeamId, league_division_id: o.leagueDivisionId, year: o.year, standing: o.shared ? 'first_shared' : 'first' },
        from: { division: o.divisionName, shared: o.shared }, skipped: skip,
      });
    }
  }
  return out.filter(a => a.team.teamName !== '' && a.event !== '');
}

/** The product's results today and the ones the club skipped: what `approvables` splits. */
async function productFacts(org: Organization, today: string, seesLeague: boolean) {
  const [offers, skips] = await Promise.all([readProductOffers(org.id, today, { league: seesLeague }), offerSkips(org.id)]);
  return { offers, skips };
}
type ProductFacts = Awaited<ReturnType<typeof productFacts>>;

function toItem(a: Approvable, person: (id: string | null | undefined) => string | null): TrophyApproveItem {
  const from = a.kind === 'coach_report' ? fromCoach(person(a.from.coachId), formatStoredDate(orgDayKey(a.from.answeredAt!)))
    : a.kind === 'our_tournament' ? fromOurTournament(a.from.division ?? '')
    : fromHouseLeague(a.from.division ?? '', !!a.from.shared);
  return {
    key: a.key, kind: a.kind, answeredAt: a.answeredAt, year: a.year, wonOn: a.wonOn, teamName: a.team.teamName, ageGroup: a.team.ageGroup,
    teamLevel: a.team.teamLevel, event: a.event, eventLevel: a.eventLevel, finish: a.finish, finishText: a.finishText, where: a.where, from,
  };
}

/** The product results this club skipped, by offer key, with who skipped each and when (the Skipped view). */
async function offerSkips(orgId: string): Promise<Map<string, { at: string; by: string | null }>> {
  const { data, error } = await supabaseAdmin.from('club_trophy_offer_skips')
    .select('source, division_id, team_id, league_division_id, league_team_id, skipped_by, skipped_at').eq('org_id', orgId);
  if (error) throw error;
  return new Map((data ?? []).map(s => [
    s.source === 'our_tournament' ? `t:${s.division_id}:${s.team_id}` : `h:${s.league_division_id}:${s.league_team_id}`,
    { at: s.skipped_at as string, by: (s.skipped_by as string | null) ?? null },
  ]));
}

/** Remember a product result the club doesn't want offered again (a skip, or a product trophy removed). Already there is fine. */
async function rememberSkip(orgId: string, userId: string, fact: FactSeen): Promise<void> {
  const row = 'division_id' in fact
    ? { source: 'our_tournament', division_id: fact.division_id, team_id: fact.team_id }
    : { source: 'house_league', league_division_id: fact.league_division_id, league_team_id: fact.team_id };
  const { error } = await supabaseAdmin.from('club_trophy_offer_skips').insert({ org_id: orgId, skipped_by: userId, ...row });
  // 23505: already skipped. 23503: the division or team is gone, so it can never be offered again anyway.
  if (error && error.code !== '23505' && error.code !== '23503') throw error;
}

// ── The name check, at save (finding 6; T16) ───────────────────────────────────────────────────────────────────

/** The club's own words a trophy holds. A picked team's copy (name, age group, level) is the club's team, not typed words: it
 *  is not asked until the club changes it. */
export type TrophyWordField = 'team' | 'age' | 'teamLevel' | 'event' | 'where' | 'finishText';
/** One matched place: `row` is the team's row in Add several (null for the event's own words, or a single trophy). */
export type TrophyNameHit = { row: number | null; field: TrophyWordField; name: string | null; team: string | null };
export type TrophyRefusal =
  | TrophyInputRefusal
  | { ok: false; code: 'name_ask'; hits: TrophyNameHit[] }
  | { ok: false; code: 'gone' | 'team_gone' | 'offer_gone' | 'today' | 'post_gone' | 'held' };

/** Every matched place across the words given, one per row (the first matching field of each). One roster read in all. */
async function nameHits(
  orgId: string, parts: Array<{ row: number | null; fields: Partial<Record<TrophyWordField, string | null>> }>, seesLeague: boolean,
): Promise<TrophyNameHit[]> {
  const found = await nameChecks<TrophyWordField>(orgId, parts.map(p => p.fields), seesLeague);
  return parts.flatMap((p, i) => { const hit = found[i]; return hit ? [{ row: p.row, ...hit }] : []; });
}

/** Who confirmed, and when: only on a real hit the club saved anyway; a checked save with no hit clears both (mig 588). */
const confirmRecord = (confirm: boolean, userId: string, now: string) =>
  (confirm ? { names_player_confirmed_by: userId, names_player_confirmed_at: now } : { names_player_confirmed_by: null, names_player_confirmed_at: null });

// ── Writes ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** `draftId`: the News draft "Also post it in News" started (the window opens it); `draftFailed`: it was asked for and didn't start. */
export type TrophySaved = { ok: true; trophyId: string; draftId?: string; draftFailed?: true } | { ok: true; added: number };

async function ownRow(orgId: string, trophyId: unknown): Promise<DbRow | null> {
  if (!isUuid(trophyId)) return null;
  const { data, error } = await supabaseAdmin.from('club_trophies').select(COLS).eq('org_id', orgId).eq('id', trophyId).maybeSingle();
  if (error) throw error;
  return (data as unknown as DbRow | null) ?? null;
}

/** A team's three saved words as name-check fields. `was` is the row being edited: a picked team's word is asked only once
 *  the club has changed it; a typed team's words are always asked. */
function teamWords(t: TeamCopy, was?: Pick<DbRow, 'rep_team_id' | 'team_name' | 'age_group' | 'team_level'> | null) {
  const asked = (now: string | null, before: string | null) => !was?.rep_team_id || now !== before;
  return {
    ...(asked(t.teamName, was?.team_name ?? null) ? { team: t.teamName } : {}),
    ...(asked(t.ageGroup, was?.age_group ?? null) ? { age: t.ageGroup } : {}),
    ...(asked(t.teamLevel, was?.team_level ?? null) ? { teamLevel: t.teamLevel } : {}),
  };
}

const asRecord = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});

/**
 * Add one trophy, or change one (`trophyId`). A new one is either one of the club's teams (`repTeamId`: its copy is read here)
 * or a typed team; an edit changes the saved copy's words. `allowName` is the club's "Save anyway".
 * 8C-2 (T10), only for a seat that opens News (`news`): `newsPostId` links one of the club's written posts (or '' to clear it);
 * `alsoNews` with no post linked starts a News draft in the fixed sentence once the trophy is saved.
 */
export async function saveTrophy(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string, news = false,
): Promise<TrophySaved | TrophyRefusal> {
  const existing = input.trophyId !== undefined ? await ownRow(org.id, input.trophyId) : null;
  if (input.trophyId !== undefined && !existing) return { ok: false, code: 'gone' };
  // 8B: an item from To approve, opened in this window ("Edit"): its source rides along; every word is the club's to check.
  const offer = !existing && input.fromOffer ? await findApprovable(org, today, asRecord(input.fromOffer), seesLeague) : null;
  if (!existing && input.fromOffer && !offer) return { ok: false, code: 'offer_gone' };
  // 8B: "Add it yourself" from Waiting on coaches: a typed trophy that closes the coach's question. Only an ended, uncancelled
  // outside tournament the coach has not answered (the claim below holds the last part).
  const waiting = !existing && !offer && input.fromWaiting ? await endedOutsideTournament(org.id, input.fromWaiting) : null;
  if (!existing && input.fromWaiting && !offer && !waiting) return { ok: false, code: 'offer_gone' };

  // The team: picked (a new trophy only), or the club's words.
  let team: TeamCopy & { repTeamId: string | null };
  let teamFields: Partial<Record<TrophyWordField, string | null>>;
  if (offer) {
    const typed = readTypedTeam(input);
    if (!typed.ok) return typed;
    team = { ...typed.value, repTeamId: offer.team.repTeamId };
    teamFields = teamWords(typed.value);
  } else if (!existing && input.repTeamId) {
    const copy = await teamCopy(org, input.repTeamId);
    if (!copy) return { ok: false, code: 'team_gone' };
    team = copy;
    teamFields = {};
  } else {
    const typed = readTypedTeam(input);
    if (!typed.ok) return typed;
    team = { ...typed.value, repTeamId: existing?.rep_team_id ?? null };
    teamFields = teamWords(typed.value, existing);
  }
  const ev = readEventPart(input, today);
  if (!ev.ok) return ev;
  const fin = readFinishPart(input);
  if (!fin.ok) return fin;
  const link = await readNewsLink(org.id, input, news, existing?.news_post_id);
  if (!link.ok) return link;
  const newsLink = link.value === undefined ? {} : { news_post_id: link.value };
  // Our staff's hold (mig 623), asked before the name question: an edit is the club's (D1), but a story post or "Also post it in
  // News" on a held trophy would be a way round it; and a held result the club removed is not added again from To approve.
  // Read only when the save could meet a hold: a plain edit never can.
  const linksNews = !!existing && ((news && input.alsoNews === true) || (!!link.value && link.value !== existing.news_post_id));
  if (linksNews || offer) {
    const holds = await readClubSiteHolds(org.id);
    if ((linksNews && holds.trophies.has(existing!.id)) || (offer && offerHeld(holds, offer))) return { ok: false, code: 'held' };
  }

  const hits = await nameHits(org.id, [{
    row: null,
    fields: { ...teamFields, event: ev.value.event, where: ev.value.where, finishText: fin.value.finishText },
  }], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };

  const now = new Date().toISOString();
  const words = {
    year: ev.value.year, won_on: ev.value.wonOn, team_name: team.teamName, age_group: team.ageGroup, team_level: team.teamLevel,
    event_name: ev.value.event, event_level: ev.value.eventLevel, where_text: ev.value.where,
    finish: fin.value.finish, finish_text: fin.value.finishText,
    ...confirmRecord(hits.length > 0, userId, now),
    ...newsLink,
  };
  // "Also post it in News": only when the trophy is linked to no post after this save.
  const linkedAfter = link.value === undefined ? existing?.news_post_id ?? null : link.value;
  const wantsDraft = news && input.alsoNews === true && !linkedAfter;
  const withDraft = async (trophyId: string): Promise<TrophySaved> => {
    if (!wantsDraft) return { ok: true, trophyId };
    const draftId = await startNewsDraft(org, userId, trophyId, {
      teamName: team.teamName, ageGroup: team.ageGroup, eventLevel: ev.value.eventLevel, event: ev.value.event,
      finish: fin.value.finish, finishText: fin.value.finishText, year: ev.value.year,
    }, seesLeague, today);
    return draftId ? { ok: true, trophyId, draftId } : { ok: true, trophyId, draftFailed: true };
  };
  if (existing) {
    const { data, error } = await supabaseAdmin.from('club_trophies')
      .update({ ...words, edited_by: userId, edited_at: now })
      .eq('org_id', org.id).eq('id', existing.id).select('id');
    if (isHoldRefusal(error)) return { ok: false, code: 'held' };
    if (error) throw error;
    if (!data || data.length === 0) return { ok: false, code: 'gone' };
    return withDraft(existing.id);
  }
  // The coach's question is CLAIMED before the trophy is written (review 2026-12-07): a coach who changed the answer, or answered
  // after Waiting was read, refuses the save rather than leaving a trophy and a still-open answer. A failed write reopens it.
  // "Add it yourself" answers the tournament's question only with that tournament's OWN team (review 2026-12-07): the window lets
  // the club pick another, and that team's finish must never close this one's question or reach its coach. Another team = an
  // ordinary add, and the row stays in Waiting. (A team the picker can't offer is typed, and that still counts as its own.)
  const own = waiting && (team.repTeamId === waiting.team_id || (!team.repTeamId && !(await teamCopy(org, waiting.team_id))))
    ? waiting : null;
  const claim = offer?.kind === 'coach_report' ? { id: offer.sourceIds.source_event_id!, how: 'added' as const }
    : own ? { id: own.id, how: 'added_by_club' as const } : null;
  if (claim && !(await closeReport(claim.id, claim.how, userId, claim.how === 'added' ? offer!.answeredAt! : undefined))) {
    return { ok: false, code: 'offer_gone' };
  }
  const { data, error } = await supabaseAdmin.from('club_trophies').insert({
    ...words, org_id: org.id, rep_team_id: team.repTeamId,
    // "Add it yourself" keeps its tournament (mig 614), so the coach's card can read the finish the club saved.
    ...(offer ? sourceOf(offer) : { source: 'typed', source_event_id: own?.id ?? null }),
    created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
  }).select('id').single();
  if (error && claim) await reopenReports([claim.id], claim.how, userId);
  // 23505: the same result was added a moment ago (mig 609's one-per-fact uniques).
  if (error?.code === '23505') return { ok: false, code: 'offer_gone' };
  // Our staff hold this result (mig 623's insert check; "Add it yourself" for a game whose trophy they hold).
  if (isHoldRefusal(error)) return { ok: false, code: 'held' };
  if (error) throw error;
  return withDraft(data.id as string);
}

/** What an added item's row carries beyond the words: its source, the source's ids, the league team, and what was read. */
const sourceOf = (a: Approvable) => ({
  source: a.kind, ...a.sourceIds, league_team_id: a.team.leagueTeamId, fact_seen: a.factSeen,
});

/** One item of To approve, re-derived now from its key (and, for a coach's answer, the answer the club saw). Null when it is no
 *  longer offered: added, skipped, changed by the coach, or the result itself changed. */
async function findApprovable(org: Organization, today: string, ref: Record<string, unknown>, seesLeague: boolean): Promise<Approvable | null> {
  return (await currentApprovables(org, today, seesLeague)).find(a => a.key === ref.key && (a.kind !== 'coach_report' || a.answeredAt === ref.answeredAt)) ?? null;
}
async function currentApprovables(org: Organization, today: string, seesLeague: boolean): Promise<Approvable[]> {
  const [rows, teams, reports, facts] = await Promise.all([
    trophyRows(org.id), trophyTeamOptions(org), readClubReports(org), productFacts(org, today, seesLeague),
  ]);
  return approvables(today, rows, reports.toApprove, teams, facts);
}

/**
 * "Add it" and "Add all N" (T8, T12; owner 2026-12-07: one tap, as drawn): each item goes in as offered, at its shown level. The name
 * check runs again over every word, as the club's confirm (/legal Redraw §1): one question listing each flagged item.
 */
export async function addOffers(org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string): Promise<TrophySaved | TrophyRefusal> {
  const asked = Array.isArray(input.items) ? input.items.map(asRecord) : [];
  if (asked.length === 0) return { ok: false, code: 'offer_gone' };
  const all = await currentApprovables(org, today, seesLeague);
  const items: Approvable[] = [];
  for (const ref of asked) {
    const a = all.find(x => x.key === ref.key && (x.kind !== 'coach_report' || x.answeredAt === ref.answeredAt));
    if (!a) return { ok: false, code: 'offer_gone' };
    if (!items.includes(a)) items.push(a);
  }
  // A result our staff hold (removed, then offered again) refuses the whole Add, before the name question (mig 623).
  const holds = await readClubSiteHolds(org.id);
  if (items.some(a => offerHeld(holds, a))) return { ok: false, code: 'held' };
  const hits = await nameHits(org.id, items.map((a, i) => ({
    row: i, fields: { ...teamWords(a.team), event: a.event, where: a.where, finishText: a.finishText },
  })), seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };
  // Claim every coach's answer first (as saveTrophy): one that changed refuses the whole Add, and the claims made are let go.
  const claimed: string[] = [];
  for (const a of items) {
    if (a.kind !== 'coach_report') continue;
    const id = a.sourceIds.source_event_id!;
    if (!(await closeReport(id, 'added', userId, a.answeredAt!))) {
      await reopenReports(claimed, 'added', userId);
      return { ok: false, code: 'offer_gone' };
    }
    claimed.push(id);
  }
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophies').insert(items.map((a, i) => ({
    org_id: org.id, year: a.year, won_on: a.wonOn, team_name: a.team.teamName, age_group: a.team.ageGroup, team_level: a.team.teamLevel,
    rep_team_id: a.team.repTeamId, event_name: a.event, event_level: a.eventLevel, where_text: a.where, finish: a.finish, finish_text: a.finishText,
    ...sourceOf(a), created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
    ...confirmRecord(hits.some(h => h.row === i), userId, now),
  }))).select('id');
  if (error) await reopenReports(claimed, 'added', userId);
  if (error?.code === '23505') return { ok: false, code: 'offer_gone' };
  if (isHoldRefusal(error)) return { ok: false, code: 'held' };
  if (error) throw error;
  return { ok: true, added: (data ?? []).length };
}

/** "Skip it": a coach's answer is closed as dismissed; a product result is remembered so it is not offered again. */
export async function skipOffer(org: Organization, userId: string, input: Record<string, unknown>, today: string, seesLeague: boolean): Promise<TrophySaved | TrophyRefusal> {
  const key = typeof input.key === 'string' ? input.key : '';
  if (key.startsWith('r:')) {
    const r = await dismissReport(org, userId, { eventId: key.slice(2), answeredAt: input.answeredAt });
    return r.ok ? { ok: true, added: 0 } : { ok: false, code: 'offer_gone' };
  }
  const a = await findApprovable(org, today, { key }, seesLeague);
  if (!a?.factSeen) return { ok: false, code: 'offer_gone' };
  await rememberSkip(org.id, userId, a.factSeen);
  return { ok: true, added: 0 };
}

/**
 * "Put it back" in the Skipped view (owner 2026-12-07): the item returns to To approve as it was. A coach's answer reopens (the
 * coach may change it again, as before the skip); a product result forgets its skip. Only an item the Skipped view holds now:
 * one whose source no longer offers it (the result changed, the tournament was removed) is refused as gone.
 */
export async function unskipOffer(org: Organization, input: Record<string, unknown>, today: string, seesLeague: boolean): Promise<TrophySaved | TrophyRefusal> {
  const key = typeof input.key === 'string' ? input.key : '';
  if (key.startsWith('r:')) return (await reopenDismissedReport(org, key.slice(2))) ? { ok: true, added: 0 } : { ok: false, code: 'offer_gone' };
  const [rows, teams, facts] = await Promise.all([trophyRows(org.id), trophyTeamOptions(org), productFacts(org, today, seesLeague)]);
  const a = approvables(today, rows, [], teams, facts, 'skipped').find(x => x.key === key);
  if (!a?.factSeen) return { ok: false, code: 'offer_gone' };
  const f = a.factSeen;
  const q = supabaseAdmin.from('club_trophy_offer_skips').delete().eq('org_id', org.id);
  const { data, error } = await ('division_id' in f
    ? q.eq('source', 'our_tournament').eq('division_id', f.division_id).eq('team_id', f.team_id)
    : q.eq('source', 'house_league').eq('league_division_id', f.league_division_id).eq('league_team_id', f.team_id)).select('id');
  if (error) throw error;
  return (data ?? []).length > 0 ? { ok: true, added: 0 } : { ok: false, code: 'offer_gone' };
}

/**
 * The changed notice (T14): the club decides. Update brings the row to what its source says now (the finish, and what was read);
 * Keep leaves the row and records what was read, so the notice goes; Remove deletes it and remembers the result as skipped.
 */
export async function settleChanged(org: Organization, userId: string, input: Record<string, unknown>): Promise<TrophySaved | TrophyRefusal> {
  const row = await ownRow(org.id, input.trophyId);
  if (!row || !row.fact_seen) return { ok: false, code: 'gone' };
  if (input.choice === 'remove') return removeTrophy(org, userId, { trophyId: row.id });
  if (input.choice !== 'update' && input.choice !== 'keep') return { ok: false, code: 'bad', field: 'finish' };
  const now = await standingNow(row.source, row.fact_seen, row.source_tournament_id);
  // The source says what was read: the notice is gone (a stale tab, a second press). Update never rewrites the club's own words.
  if (now === row.fact_seen.standing) return { ok: false, code: 'gone' };
  const finish = finishFor(now);
  if (input.choice === 'update' && !finish) return { ok: false, code: 'gone' };
  const fact = { ...row.fact_seen, standing: now } as FactSeen;
  const { data, error } = await supabaseAdmin.from('club_trophies')
    .update(input.choice === 'update'
      ? { fact_seen: fact, finish, finish_text: null, edited_by: userId, edited_at: new Date().toISOString() }
      : { fact_seen: fact })
    .eq('org_id', org.id).eq('id', row.id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: row.id };
}

/**
 * Add several from one tournament (T13): the event, its level, its year, its day and where once; then a team and its finish per row.
 * One save, one name question covering every row whose words matched. All rows are written in one insert, or none.
 */
export async function saveSeveral(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string,
): Promise<TrophySaved | TrophyRefusal> {
  const ev = readEventPart(input, today);
  if (!ev.ok) return ev;
  const given = Array.isArray(input.teams) ? input.teams.map(asRecord) : [];
  if (given.length === 0) return { ok: false, code: 'missing', field: 'teams' };
  // Refused, never cut short: a save that dropped rows would say "added" for fewer than the club typed.
  if (given.length > SEVERAL_MAX) return { ok: false, code: 'bad', field: 'teams' };

  const picks = await teamCopies(org, given.map(t => t.repTeamId));
  const rows: Array<TeamCopy & FinishPart & { repTeamId: string | null; typed: boolean }> = [];
  for (const [row, t] of given.entries()) {
    let team: TeamCopy & { repTeamId: string | null; typed: boolean };
    if (t.repTeamId) {
      const pick = isUuid(t.repTeamId) ? picks.get(t.repTeamId) : undefined;
      if (!pick) return { ok: false, code: 'team_gone' };
      team = { ...pick, typed: false };
    } else {
      const typed = readTypedTeam(t);
      if (!typed.ok) return { ...typed, row };
      team = { ...typed.value, repTeamId: null, typed: true };
    }
    const fin = readFinishPart(t);
    if (!fin.ok) return { ...fin, row };
    rows.push({ ...team, ...fin.value });
  }

  const hits = await nameHits(org.id, [
    { row: null, fields: { event: ev.value.event, where: ev.value.where } },
    ...rows.map((r, i) => ({ row: i, fields: { ...(r.typed ? teamWords(r) : {}), finishText: r.finishText } })),
  ], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };

  // The confirm is recorded on each row whose words were asked about: all of them when the event's own words matched.
  const shared = hits.some(h => h.row === null);
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophies').insert(rows.map((r, i) => ({
    org_id: org.id, year: ev.value.year, won_on: ev.value.wonOn, team_name: r.teamName, age_group: r.ageGroup, team_level: r.teamLevel,
    rep_team_id: r.repTeamId, event_name: ev.value.event, event_level: ev.value.eventLevel, where_text: ev.value.where,
    finish: r.finish, finish_text: r.finishText, source: 'typed',
    created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
    ...confirmRecord(shared || hits.some(h => h.row === i), userId, now),
  }))).select('id');
  if (error) throw error;
  return { ok: true, added: (data ?? []).length };
}

/** Hide a trophy with the club's reason: it comes off the site at once (MUST 14) and stays in the club's list. Never asks. */
export async function hideTrophy(org: Organization, userId: string, input: Record<string, unknown>): Promise<TrophySaved | TrophyRefusal> {
  if (!isUuid(input.trophyId)) return { ok: false, code: 'gone' };
  const reason = cleanText(input.reason, TROPHY_MAX.reason);
  if (reason === null) return { ok: false, code: 'missing', field: 'reason' };
  if (reason === 'too_long') return { ok: false, code: 'too_long', field: 'reason' };
  const { data, error } = await supabaseAdmin.from('club_trophies')
    .update({ state: 'hidden', hidden_reason: reason, hidden_by: userId, hidden_at: new Date().toISOString() })
    .eq('org_id', org.id).eq('id', input.trophyId).eq('state', 'on_site').select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: input.trophyId };
}

/** Put a hidden trophy back. Every word it holds is asked again before it goes back up (MUST 1: on Put back too), a picked
 *  team's saved copy among them: the club may have edited it while it was hidden. */
export async function putTrophyBack(
  org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean,
): Promise<TrophySaved | TrophyRefusal> {
  const row = await ownRow(org.id, input.trophyId);
  if (!row || row.state !== 'hidden') return { ok: false, code: 'gone' };
  // Our staff hold it (mig 623): only FieldLogicHQ puts it back (D1). Asked before the name question; the database refuses too.
  if ((await readClubSiteHolds(org.id)).trophies.has(row.id)) return { ok: false, code: 'held' };
  const hits = await nameHits(org.id, [{
    row: null,
    fields: { team: row.team_name, age: row.age_group, teamLevel: row.team_level, event: row.event_name, where: row.where_text, finishText: row.finish_text },
  }], seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask', hits };
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('club_trophies')
    .update({ state: 'on_site', hidden_reason: null, hidden_by: null, hidden_at: null, ...confirmRecord(hits.length > 0, userId, now) })
    .eq('org_id', org.id).eq('id', row.id).eq('state', 'hidden').select('id');
  if (isHoldRefusal(error)) return { ok: false, code: 'held' };
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: row.id };
}

/** Remove a trophy (confirmed in the window). Gone from the page at once (MUST 14). One of the product's own results is
 *  remembered as skipped, so removing it doesn't bring it straight back to To approve (/db 2026-12-07); a coach's answer is marked
 *  skipped. Both then wait in Skipped (owner 2026-12-07). A typed or imported trophy is gone for good. */
export async function removeTrophy(org: Organization, userId: string, input: Record<string, unknown>): Promise<TrophySaved | TrophyRefusal> {
  const row = await ownRow(org.id, input.trophyId);
  if (!row) return { ok: false, code: 'gone' };
  // Remembered BEFORE the delete (review 2026-12-07): a failed remember leaves the trophy, never a removed result offered again.
  if (row.fact_seen) await rememberSkip(org.id, userId, row.fact_seen);
  if (row.source === 'coach_report' && row.source_event_id) await skipRemovedAnswer(row.source_event_id, userId);
  const { data, error } = await supabaseAdmin.from('club_trophies').delete().eq('org_id', org.id).eq('id', row.id).select('id');
  if (error) throw error;
  if (!data || data.length === 0) return { ok: false, code: 'gone' };
  return { ok: true, trophyId: row.id };
}

// ── Import past years (T15, T16) ───────────────────────────────────────────────────────────────────────────────

/** One pasted row's words as the name check reads them (the club's own words, every one). */
const importWords = (r: { team: string; event: string; where: string | null; finishText: string | null }) =>
  ({ team: r.team, event: r.event, where: r.where, finishText: r.finishText });

/** The preview (step 2): how each row was read, and which ready rows name a player, by line. The paste is read here and NOT kept:
 *  it lives only in this request (/legal Redraw §4). */
export type ImportPreview = ImportRead & { hits: Array<TrophyNameHit & { line: number; words: string }> };

export async function checkImport(org: Organization, input: Record<string, unknown>, seesLeague: boolean, today: string): Promise<ImportPreview> {
  const read = readImport(typeof input.text === 'string' ? input.text : '', Number(today.slice(0, 4)), today);
  return { ...read, hits: await importHits(org.id, read.rows.filter(isReady), seesLeague) };
}

async function importHits(orgId: string, ready: ImportRead['rows'], seesLeague: boolean) {
  const hits = await nameHits(orgId, ready.map((r, i) => ({ row: i, fields: importWords(r) })), seesLeague);
  return hits.map(h => {
    const r = ready[h.row!];
    return { ...h, line: r.line, words: importWords(r)[h.field as 'team' | 'event' | 'where' | 'finishText'] ?? '' };
  });
}

/**
 * Import the confirmed rows. The paste is sent again with the club's fixes (by line) and read the same way, so nothing the preview
 * did not show can be stored; rows still to look at are left out. One name question per import, listing each flagged row (never a
 * blanket confirm); who confirmed and when is kept on each flagged row only (the mig 588 pattern). A team is kept as typed; one of the
 * club's teams with exactly that name is linked, never renamed.
 */
export async function importTrophies(org: Organization, userId: string, input: Record<string, unknown>, seesLeague: boolean, today: string): Promise<TrophySaved | TrophyRefusal | { ok: false; code: 'name_ask_import'; hits: ImportPreview['hits'] }> {
  const read = readImport(typeof input.text === 'string' ? input.text : '', Number(today.slice(0, 4)), today);
  const fixes = asRecord(input.fixes) as Record<string, ImportFix>;
  const ready = read.rows.map(r => applyFix(r, fixes[String(r.line)])).filter(isReady);
  if (ready.length === 0) return { ok: false, code: 'missing', field: 'teams' };
  const hits = await importHits(org.id, ready, seesLeague);
  if (hits.length > 0 && input.allowName !== true) return { ok: false, code: 'name_ask_import', hits };
  const teams = await trophyTeamOptions(org);
  const byName = new Map(teams.map(t => [t.name.toLowerCase(), t.id]));
  const flagged = new Set(hits.map(h => h.row));
  const now = new Date().toISOString();
  const rows = ready.map((r, i) => ({
    org_id: org.id, year: r.year, won_on: r.wonOn, team_name: r.team, age_group: null, team_level: null,
    rep_team_id: byName.get(r.team.toLowerCase()) ?? null, event_name: r.event, event_level: r.eventLevel, where_text: r.where,
    finish: r.finish, finish_text: r.finishText, source: 'import',
    created_by: userId, created_at: now, confirmed_by: userId, confirmed_at: now,
    ...confirmRecord(flagged.has(i), userId, now),
  }));
  // One insert (at most IMPORT_MAX_ROWS): all of the import goes in, or none of it.
  const { data, error } = await supabaseAdmin.from('club_trophies').insert(rows).select('id');
  if (error) throw error;
  return { ok: true, added: (data ?? []).length };
}
