import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrgMemberDisplayNames } from './db';
import {
  PHOTOS_PER_CLUB, countKeptPhotos, discardPhotoFile, photoEventKind, photoQuestionContact, photosShowingNow,
  savePhotoFile, type PhotoPlace,
} from './club-photos';
import {
  PHOTO_NO_GAME, PHOTO_NO_GAME_OPTION, PHOTO_SEND_MAX, PHOTO_SENDER_TICK_VERSION, fromDay, type CoachPhotoChip,
  type CoachPhotoEventKind, type PhotoFromOption,
} from './club-photo-words';
import { COACH_GAME_EVENT_TYPES } from './coach-tournament-games';
import { resolveSeasonFloor } from './rep-tournament-game-mirror';
import { tournamentReachesSeason } from './tournament-game-mirror';
import { coachChipFor } from './club-photos-coach-chip';
import { getActiveTeamMembership } from './coach-membership';
import { addCalendarDays, orgDayKey, tournamentToday } from './timezone';
import { postsUp } from './club-photos-news';
import { fetchAllIn } from './supabase-paging';
import { isUuid } from './utils';

/**
 * THE COACH'S SIDE OF THE PHOTO SHELF (Club Website Stage 3, Session 3D; drawing tab 5, tab 9's take-off, tab 10's states).
 * Every read and write a Coaches Portal surface makes about club photos goes through here: whether the shelf is open on a
 * team, what the team has sent and what became of each photo, sending one photo, recording a send refused by a full shelf,
 * a coach taking a team photo off the site, and the one photo a coach may look at.
 *
 * ⚠ A COACH NEVER LEARNS WHY A PHOTO IS HELD (the build rule; Q5; the /ux review). The chips are worked out here from the
 *   photo's own state, its placements and the one rule's yes/no (`photosShowingNow`), and nothing else: this module never
 *   imports the answers module, never reads a subject or a player, and returns no reason. "Held" is every placed photo the
 *   rule says no to, whatever the cause (`tests/unit/club-photos-guard.test.ts`).
 *
 * Rep staff only in Stage 3: the shelf is open only where the family's question is asked (`photoQuestionContact`: the switch,
 * the public site's plan, a families' email — owner 2026-11-27, 3D call 7: a club that can never show a photo gets no sends).
 * That same plan check keeps it shut on a coach's own standalone team: the Team plan carries no `module_public_site`
 * (lib/plan-config.ts), so its photos have no club site to go to. No second "is this a workspace" test is asked here.
 */

/** Is the shelf open on this club's team? The club's name for the words when it is, else null. */
export async function coachPhotoShelf(org: { id: string; name: string }): Promise<{ club: string } | null> {
  return (await photoQuestionContact(org.id)) ? { club: org.name } : null;
}

// ── What the team has sent ──────────────────────────────────────────────────────────────────────────────────────────

export type { CoachPhotoEventKind, PhotoFromOption };

export interface CoachPhoto {
  id: string;
  chip: CoachPhotoChip;
  sentAt: string;
  /** passed: when the club passed on it; removed: when it was removed. */
  decidedAt: string | null;
  clearAfter: string;
  /** On the site / Held / Taken off: the team page placement's start. */
  placedAt: string | null;
  place: PhotoPlace | null;
  /** Taken off: who took it off (a coach of this team, named as the club knows them). */
  takenOffBy: string | null;
  /** False once the file is gone (removed). */
  hasFile: boolean;
  /** In a News post that is up, as well as (or instead of) its team page (Stage 4, r2: "In a News post" under the chip). */
  inPost: boolean;
}

export interface CoachPhotoGroup {
  key: string;
  kind: CoachPhotoEventKind;
  /** Name-free: "Whitecliff game", "Fall Classic", "No game". */
  label: string;
  /** The game's day, the tournament's first day, or the send day for "No game". */
  on: string | null;
  /** A tournament's last day. */
  endOn: string | null;
  /** Newest send in the group (the list is newest first). */
  lastSentAt: string;
  photos: CoachPhoto[];
}

export interface TeamPhotoList {
  groups: CoachPhotoGroup[];
  onSite: number;
}

type PhotoRow = {
  id: string; state: 'waiting' | 'kept' | 'passed' | 'removed'; created_at: string; decided_at: string | null;
  removed_at: string | null; clear_after: string; event_label: string | null; event_on: string | null;
  rep_team_event_id: string | null; tournament_registration_id: string | null;
};
type PlacementRow = {
  photo_id: string; place: PhotoPlace; chosen_at: string; taken_off_at: string | null;
  taken_off_by: string | null;
};

/** Everything filed under this team for the season, grouped by game, tournament or send day, newest first. */
export async function teamPhotoList(orgId: string, teamId: string, programYearId: string): Promise<TeamPhotoList> {
  const { data: rows, error } = await supabaseAdmin
    .from('photos')
    .select('id, state, created_at, decided_at, removed_at, clear_after, event_label, event_on, rep_team_event_id, tournament_registration_id')
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .order('created_at', { ascending: false })
    .limit(PHOTOS_PER_CLUB);
  if (error) throw error;
  const photos = (rows ?? []) as PhotoRow[];
  if (photos.length === 0) return { groups: [], onSite: 0 };

  const { data: placeRows, error: placeError } = await supabaseAdmin
    .from('photo_placements')
    .select('photo_id, place, chosen_at, taken_off_at, taken_off_by')
    // By the team and season the photos share (a placement copies them), never a list of ids: a season's few hundred ids
    // would overflow the request's address.
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .is('taken_down_at', null)
    .order('chosen_at', { ascending: false });
  if (placeError) throw placeError;
  // The photo's latest placement the club has not taken down: live, or taken off by a coach and waiting on the club.
  const placementOf = new Map<string, PlacementRow>();
  for (const p of (placeRows ?? []) as PlacementRow[]) if (!placementOf.has(p.photo_id)) placementOf.set(p.photo_id, p);
  // A photo in a News post that is up (Session 4B carry-in 3): a post place carries no team, so it is read by the photos.
  // A photo with no team-page place speaks of its post place (on the site, held, or taken off by a coach).
  const posts = await teamPhotosInPostsUp(orgId, photos.filter(p => p.state === 'kept').map(p => p.id));
  for (const [photoId, p] of posts) if (!placementOf.has(photoId)) placementOf.set(photoId, p);

  const live = photos
    .filter(p => p.state === 'kept' && placementOf.get(p.id) && !placementOf.get(p.id)!.taken_off_at)
    .map(p => ({ photoId: p.id, place: placementOf.get(p.id)!.place, teamPhoto: true }));
  const inPostIds = [...posts.values()].filter(p => !p.taken_off_at).map(p => ({ photoId: p.photo_id, place: 'news' as const, teamPhoto: true }));
  const takenOffBy = [...new Set([...placementOf.values()].map(p => p.taken_off_by).filter((u): u is string => !!u))];
  const [showing, showingInPost, names, tripDates] = await Promise.all([
    photosShowingNow(orgId, live),
    photosShowingNow(orgId, inPostIds),
    takenOffBy.length ? getOrgMemberDisplayNames(orgId, takenOffBy) : Promise.resolve({} as Record<string, string>),
    tournamentDates([...new Set(photos.map(p => p.tournament_registration_id).filter((r): r is string => !!r))]),
  ]);

  const groups = new Map<string, CoachPhotoGroup>();
  let onSite = 0;
  for (const p of photos) {
    const placement = placementOf.get(p.id) ?? null;
    const chip = coachChipFor(p.state, placement, showing.has(p.id));
    if (chip === 'on_site') onSite += 1;
    const kind = photoEventKind(p);
    const key = p.rep_team_event_id ? `g:${p.rep_team_event_id}`
      : p.tournament_registration_id ? `t:${p.tournament_registration_id}`
      : `n:${p.event_label ?? ''}|${p.event_on ?? ''}`;
    let group = groups.get(key);
    if (!group) {
      const trip = p.tournament_registration_id ? tripDates.get(p.tournament_registration_id) : undefined;
      group = {
        key, kind, label: p.event_label ?? '', on: trip?.start ?? p.event_on, endOn: trip?.end ?? null, lastSentAt: p.created_at, photos: [],
      };
      groups.set(key, group);
    }
    group.photos.push({
      id: p.id,
      chip,
      sentAt: p.created_at,
      decidedAt: p.state === 'removed' ? p.removed_at : p.state === 'passed' ? p.decided_at : null,
      clearAfter: p.clear_after,
      placedAt: placement?.chosen_at ?? null,
      place: placement?.place ?? null,
      takenOffBy: placement?.taken_off_by ? (names[placement.taken_off_by] ?? null) : null,
      hasFile: p.state !== 'removed',
      inPost: showingInPost.has(p.id),
    });
  }
  return { groups: [...groups.values()], onSite };
}

/** How many of the team's photos show now (the glance row's figure). */
export async function teamPhotosOnSite(orgId: string, teamId: string, programYearId: string): Promise<number> {
  const { data: placeRows, error } = await supabaseAdmin
    .from('photo_placements')
    .select('photo_id, place')
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .eq('program_year_id', programYearId)
    .is('taken_down_at', null)
    .is('taken_off_at', null);
  if (error) throw error;
  const placed = (placeRows ?? []).map(r => ({ photoId: r.photo_id as string, place: r.place as PhotoPlace }));
  // And the season's photos showing only in a News post (a post place carries no team: read by the photos).
  const { data: kept, error: keptError } = await supabaseAdmin.from('photos').select('id').eq('org_id', orgId)
    .eq('team_id', teamId).eq('program_year_id', programYearId).eq('state', 'kept').limit(PHOTOS_PER_CLUB);
  if (keptError) throw keptError;
  const posts = [...(await teamPhotosInPostsUp(orgId, (kept ?? []).map(p => p.id as string))).values()]
    .filter(p => !p.taken_off_at).map(p => ({ photoId: p.photo_id, place: 'news' as const, teamPhoto: true }));
  const [onPage, inPost] = await Promise.all([photosShowingNow(orgId, placed), photosShowingNow(orgId, posts)]);
  return new Set([...onPage, ...inPost]).size;
}

/**
 * Each photo's place in a News post that is up (mig 585): live, or taken off by a coach and waiting on the club; the latest
 * per photo, preferring a live one. A draft's place is never read here (a draft shows nothing). Says nothing of why.
 */
async function teamPhotosInPostsUp(orgId: string, photoIds: readonly string[]): Promise<Map<string, PlacementRow>> {
  const out = new Map<string, PlacementRow>();
  if (photoIds.length === 0) return out;
  const rows = await fetchAllIn<PlacementRow & { post_id: string }>(photoIds, (ids, from, to) => supabaseAdmin.from('photo_placements')
    .select('photo_id, place, chosen_at, taken_off_at, taken_off_by, post_id').eq('org_id', orgId).eq('place', 'news')
    .in('photo_id', ids).is('taken_down_at', null).order('id').range(from, to));
  const postIds = [...new Set(rows.map(r => r.post_id))];
  if (postIds.length === 0) return out;
  const up = await postsUp(orgId, postIds);
  for (const r of rows.filter(p => up.has(p.post_id)).sort((a, b) => b.chosen_at.localeCompare(a.chosen_at))) {
    const had = out.get(r.photo_id);
    if (!had || (had.taken_off_at && !r.taken_off_at)) out.set(r.photo_id, r);
  }
  return out;
}

// ── Where a send is filed ("From") ──────────────────────────────────────────────────────────────────────────────────

// Where a send is filed: the choices are `PhotoFromOption` (lib/club-photo-words.ts, which the browser half reads too).

/** Held to the label column's 120 characters without splitting an emoji (a pair of UTF-16 units). */
const clip = (text: string, max: number): string => Array.from(text).slice(0, max).join('');

/** A tournament's label: its name (public already), never blank (the column refuses an empty one). */
const tripLabel = (name: string | null): string => clip(name?.trim() || 'Tournament', 120);

/** A game's name-free label: the opponent is a team, never a child; a typed event name could be anything, so it is not used. */
const gameLabel = (opponent: string | null): string =>
  // Held to the column's 120 characters (`photos.event_label`), so a long opponent name can't fail the send (/legal S5).
  (opponent?.trim() ? `${clip(opponent.trim(), 115)} game` : 'Game');

async function tournamentDates(registrationIds: string[]): Promise<Map<string, { start: string | null; end: string | null }>> {
  const out = new Map<string, { start: string | null; end: string | null }>();
  if (registrationIds.length === 0) return out;
  const { data, error } = await supabaseAdmin
    .from('rep_team_tournament_registrations')
    .select('id, teams:tournament_team_id(tournaments(start_date, end_date))')
    .in('id', registrationIds);
  if (error) return out;
  for (const r of (data ?? []) as unknown as Array<{ id: string; teams: { tournaments: { start_date: string | null; end_date: string | null } | null } | null }>) {
    out.set(r.id, { start: r.teams?.tournaments?.start_date ?? null, end: r.teams?.tournaments?.end_date ?? null });
  }
  return out;
}

/** The team's working season: its id, and when it was made (where its tournaments start counting). */
export interface PhotoSeason { id: string; createdAt: string | null }

/** A tournament of this season, by the Tournaments page's own boundary (lib/rep-tournament-season-scope.ts, owner
 *  2026-09-12), so a photo can't be filed under last season's weekend. */
const reachesSeason = (t: { start_date: string | null; end_date: string | null }, floor: string | null): boolean =>
  tournamentReachesSeason({ startDate: t.start_date, endDate: t.end_date }, floor);

/**
 * "No game", then every one of the season's games up to today and every one of its tournaments that has started, mixed by
 * date, newest first (a tournament stands on its last day, above its own games). No cap: a long season lists whole, so
 * the game a door was opened from is always there. The pick a door opens with: the game or tournament it was opened from,
 * else today's game or the latest in the past 7 days, else "No game" (owner 2026-11-27, 3D call 6). A door whose game or
 * tournament isn't offered opens on "No game", never on some other game.
 */
export async function photoFromOptions(
  orgId: string, teamId: string, season: PhotoSeason,
  opened?: { game?: string; trip?: string },
  /** The club's zone (Club time zone, 2C-2): today, each game's day and the cut-off all read on its clock. Toronto's when none is given. */
  timeZone?: string,
): Promise<{ options: PhotoFromOption[]; picked: string }> {
  const today = tournamentToday(undefined, timeZone);
  // A game later today still counts: noon UTC the next day is past the club's midnight in every Canadian zone (UTC is ahead
  // of them all), and each row is filtered on its own day below, so this only has to be wide enough.
  const endOfToday = `${addCalendarDays(today, 1)}T12:00:00Z`;
  const [{ data: games, error: gameError }, { data: trips, error: tripError }, floor] = await Promise.all([
    supabaseAdmin
      .from('rep_team_events')
      .select('id, opponent, starts_at, status')
      .eq('org_id', orgId)
      .eq('team_id', teamId)
      .eq('program_year_id', season.id)
      .in('event_type', COACH_GAME_EVENT_TYPES)
      .lte('starts_at', endOfToday)
      .order('starts_at', { ascending: false }),
    supabaseAdmin
      .from('rep_team_tournament_registrations')
      .select('id, tournament_team_id, teams:tournament_team_id(tournaments(name, start_date, end_date))')
      .eq('org_id', orgId)
      .eq('rep_team_id', teamId),
    resolveSeasonFloor(teamId, season.id, season.createdAt),
  ]);
  if (gameError) throw gameError;
  if (tripError) throw tripError;

  const options: PhotoFromOption[] = [];
  for (const g of (games ?? []) as Array<{ id: string; opponent: string | null; starts_at: string; status: string | null }>) {
    const fromDoor = g.id === opened?.game;
    if (g.status === 'cancelled' && !fromDoor) continue;
    const on = orgDayKey(g.starts_at, timeZone);
    if (on > today) continue; // a send under a later day is refused (resolveFrom), whichever door asked
    options.push({
      value: `game:${g.id}`, kind: 'game', label: gameLabel(g.opponent), opponent: g.opponent?.trim() || null, on, endOn: null,
      at: g.starts_at,
    });
  }
  type TripRow = { id: string; tournament_team_id: string; teams: { tournaments: { name: string | null; start_date: string | null; end_date: string | null } | null } | null };
  for (const t of (trips ?? []) as unknown as TripRow[]) {
    const tour = t.teams?.tournaments;
    if (!tour || !reachesSeason(tour, floor)) continue;
    if ((tour.start_date ?? '9999') > today && t.tournament_team_id !== opened?.trip) continue;
    options.push({
      value: `trip:${t.tournament_team_id}`, kind: 'tournament', label: tripLabel(tour.name), opponent: null,
      on: tour.start_date, endOn: tour.end_date, at: null,
    });
  }
  options.sort((a, b) => fromDay(b).localeCompare(fromDay(a))
    || Number(b.kind === 'tournament') - Number(a.kind === 'tournament')
    || (b.at ? Date.parse(b.at) : 0) - (a.at ? Date.parse(a.at) : 0));
  options.unshift(PHOTO_NO_GAME_OPTION);

  let picked = 'none';
  const door = opened?.game ? `game:${opened.game}` : opened?.trip ? `trip:${opened.trip}` : null;
  if (door) {
    if (options.some(o => o.value === door)) picked = door;
  } else {
    // The latest game already under way in the past 7 days (photos come from a game that has started), else today's.
    const weekAgo = addCalendarDays(today, -7);
    const now = Date.now();
    const recentGames = options.filter(o => o.kind === 'game' && o.on && o.on >= weekAgo);
    const recent = recentGames.find(o => !!o.at && Date.parse(o.at) <= now) ?? recentGames.find(o => o.on === today);
    if (recent) picked = recent.value;
  }
  return { options, picked };
}

/** Resolve a "From" value to what is stored on the photo; null when it is not this team's this season. */
export async function resolveFrom(
  orgId: string, teamId: string, season: PhotoSeason, from: string, timeZone?: string,
): Promise<{ repTeamEventId: string | null; registrationId: string | null; label: string; on: string } | null> {
  const today = tournamentToday(undefined, timeZone);
  if (from === 'none') return { repTeamEventId: null, registrationId: null, label: PHOTO_NO_GAME, on: today };
  const [kind, id] = from.split(':');
  if (!isUuid(id ?? '')) return null;
  if (kind === 'game') {
    const { data } = await supabaseAdmin
      .from('rep_team_events')
      .select('id, opponent, starts_at, event_type')
      .eq('id', id).eq('org_id', orgId).eq('team_id', teamId).eq('program_year_id', season.id)
      .maybeSingle<{ id: string; opponent: string | null; starts_at: string; event_type: string }>();
    if (!data || !COACH_GAME_EVENT_TYPES.includes(data.event_type) || orgDayKey(data.starts_at, timeZone) > today) return null;
    return { repTeamEventId: data.id, registrationId: null, label: gameLabel(data.opponent), on: orgDayKey(data.starts_at, timeZone) };
  }
  if (kind === 'trip') {
    const [{ data }, floor] = await Promise.all([
      supabaseAdmin
        .from('rep_team_tournament_registrations')
        .select('id, teams:tournament_team_id(tournaments(name, start_date, end_date))')
        .eq('org_id', orgId).eq('rep_team_id', teamId).eq('tournament_team_id', id)
        .maybeSingle<{ id: string; teams: { tournaments: { name: string | null; start_date: string | null; end_date: string | null } | null } | null }>(),
      resolveSeasonFloor(teamId, season.id, season.createdAt),
    ]);
    const tour = data?.teams?.tournaments;
    if (!data || !tour || !reachesSeason(tour, floor)) return null;
    return { repTeamEventId: null, registrationId: data.id, label: tripLabel(tour.name), on: tour.start_date ?? today };
  }
  return null;
}

// ── Sending one photo ───────────────────────────────────────────────────────────────────────────────────────────────

export type SendPhotoResult =
  | { ok: true; photoId: string }
  | { ok: false; reason: 'full' | 'unreadable' | 'bad_from' | 'failed' };

/**
 * Record that a coach's send met a full shelf (S4; mig 563), so the club hears it. Best-effort: a failed write never turns
 * the coach's refusal into an error. One row per coach and team in ten minutes: tapping Send again on the same picks is not
 * a second refusal (/db, 3D).
 */
async function recordFullShelf(orgId: string, teamId: string, userId: string, stillToGo: number): Promise<void> {
  try {
    const since = new Date(Date.now() - 10 * 60_000).toISOString();
    const { data: recent } = await supabaseAdmin
      .from('photo_send_refusals')
      .select('id')
      .eq('org_id', orgId).eq('team_id', teamId).eq('user_id', userId)
      .gte('created_at', since)
      .limit(1);
    if (recent && recent.length > 0) return;
    const photoCount = Math.min(PHOTO_SEND_MAX, Math.max(1, Math.floor(stillToGo) || 1));
    const { error } = await supabaseAdmin.from('photo_send_refusals').insert({ org_id: orgId, team_id: teamId, user_id: userId, photo_count: photoCount });
    if (error) console.error('[club-photos-coach] a full-shelf refusal could not be recorded:', error.message);
  } catch (e) {
    console.error('[club-photos-coach] a full-shelf refusal could not be recorded:', e instanceof Error ? e.message : e);
  }
}

/**
 * Send one photo to the club's shelf. The caller has checked the coach's seat, the season, `canSendPhotos` and the shelf. The
 * picture is re-saved through the one helper (no location, no original, HEIC read) before anything is stored; the row is
 * written with the same id, and a failed row removes the file. Waiting for the club; nothing public.
 */
export async function sendTeamPhoto(input: {
  orgId: string; teamId: string; programYearId: string; programYearCreatedAt: string | null; userId: string;
  from: string; bytes: ArrayBuffer; stillToGo: number;
  /** The window's own id for this photo (a uuid), kept across Try again: a photo that arrived but whose answer was lost
   *  is answered "sent" again, never stored twice. It becomes the photo's id, so the stored name is still ours. */
  clientKey: string;
  /** The club's zone: the day the photo is filed under ("From") reads on its clock. Toronto's when none is given. */
  timeZone?: string;
}): Promise<SendPhotoResult> {
  if (!isUuid(input.clientKey)) return { ok: false, reason: 'failed' };
  // Independent reads side by side; the expensive re-save waits until they pass (a full shelf skips it).
  const [already, count, filed, staff] = await Promise.all([
    supabaseAdmin.from('photos').select('org_id, team_id').eq('id', input.clientKey).maybeSingle<{ org_id: string; team_id: string | null }>(),
    countKeptPhotos(input.orgId).catch(() => null),
    resolveFrom(input.orgId, input.teamId, { id: input.programYearId, createdAt: input.programYearCreatedAt }, input.from, input.timeZone),
    // The sender's staff place, through the one membership module (kept on the photo; SET NULL when they leave).
    getActiveTeamMembership(input.orgId, input.teamId, input.userId).catch(() => null),
  ]);
  if (already.error) return { ok: false, reason: 'failed' };
  if (already.data) {
    // Try again after a lost answer: this photo is already with the club. Another team's or club's id is refused.
    return already.data.org_id === input.orgId && already.data.team_id === input.teamId
      ? { ok: true, photoId: input.clientKey } : { ok: false, reason: 'failed' };
  }
  if (count === null) return { ok: false, reason: 'failed' };
  if (count >= PHOTOS_PER_CLUB) {
    await recordFullShelf(input.orgId, input.teamId, input.userId, input.stillToGo);
    return { ok: false, reason: 'full' };
  }
  if (!filed) return { ok: false, reason: 'bad_from' };
  const staffId = staff?.id ?? null;

  const photoId = input.clientKey;
  const saved = await savePhotoFile(input.orgId, photoId, input.bytes);
  if (!saved.ok) return { ok: false, reason: saved.reason === 'upload_failed' ? 'failed' : 'unreadable' };
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from('photos').insert({
    id: photoId,
    org_id: input.orgId,
    team_id: input.teamId,
    program_year_id: input.programYearId,
    rep_team_event_id: filed.repTeamEventId,
    tournament_registration_id: filed.registrationId,
    event_label: filed.label,
    event_on: filed.on,
    sent_by_user_id: input.userId,
    sent_by_staff_membership_id: staffId,
    sender_tick_at: now,
    sender_tick_version: PHOTO_SENDER_TICK_VERSION,
    storage_path: saved.storagePath,
    width: saved.width,
    height: saved.height,
  });
  if (error) {
    console.error('[club-photos-coach] a sent photo could not be recorded:', error.message);
    await discardPhotoFile(saved.storagePath);
    return { ok: false, reason: 'failed' };
  }
  return { ok: true, photoId };
}

// ── Taking a photo off the site (D1) ────────────────────────────────────────────────────────────────────────────────

/**
 * A coach of the team takes the team's photo off the site: protective and one-way. The live placement is marked taken off
 * (the rule stops serving it at once; the club's Photos shows it first as "needs your decision"); the 12-month clock starts
 * again from now, because the photo stopped showing. A coach never puts it back or deletes it. False when there is no
 * live placement of this team's photo (already off, never placed, another team's).
 */
export async function takeTeamPhotoOff(orgId: string, teamId: string, photoId: string, userId: string): Promise<boolean> {
  if (!isUuid(photoId) || !isUuid(teamId)) return false;
  // The photo is this team's (a News place carries no team of its own, mig 585).
  const { data: photo, error: photoError } = await supabaseAdmin.from('photos').select('id')
    .eq('org_id', orgId).eq('id', photoId).eq('team_id', teamId).maybeSingle();
  if (photoError) throw photoError;
  if (!photo) return false;
  // Off its team page AND out of every News post at once (Stage 4: every take-down Stage 3 has decides a post photo).
  const { data, error } = await supabaseAdmin
    .from('photo_placements')
    .update({ taken_off_by: userId, taken_off_at: new Date().toISOString() })
    .eq('org_id', orgId)
    .eq('photo_id', photoId)
    .in('place', ['team_page', 'news'])
    .is('taken_down_at', null)
    .is('taken_off_at', null)
    .select('id');
  if (error) {
    console.error('[club-photos-coach] a take-off failed:', error.message);
    throw error;
  }
  return !!data && data.length > 0;
}

// ── The one photo a coach may look at ───────────────────────────────────────────────────────────────────────────────

/**
 * The storage path of a photo filed under this team (any season), for the coach's own thumbnails, else null. The coach's
 * route streams it through the photo route's one answer (no-store, noindex, one not-found). A held photo is the team's own
 * picture: seeing it tells the coach nothing about why it is held.
 */
export async function teamPhotoFile(orgId: string, teamId: string, photoId: string): Promise<{ storagePath: string } | null> {
  if (!isUuid(photoId)) return null;
  const { data, error } = await supabaseAdmin
    .from('photos')
    .select('storage_path, state')
    .eq('id', photoId)
    .eq('org_id', orgId)
    .eq('team_id', teamId)
    .maybeSingle<{ storage_path: string; state: string }>();
  if (error || !data || data.state === 'removed') return null;
  return { storagePath: data.storage_path };
}
