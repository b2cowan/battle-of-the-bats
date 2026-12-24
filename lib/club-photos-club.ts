import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { getOrgMemberDisplayNames } from './db';
import {
  PHOTOS_PER_CLUB, countKeptPhotos, discardPhotoFile, onePlacePerPhoto, photoEventKind, photoTeamNames, photosShowingNow,
  savePhotoFile, type PhotoPlace,
} from './club-photos';
import { clubPublicContact } from './club-email-context';
import {
  answersNaming, noAnswerCounts, photoPlacesById, photoSeasonKey, rosterPhotoAnswers, teamPhotoAnswers, writtenNoPlaces, childrenWhoSaidNo,
  type RosterPhotoAnswer, type WrittenNoPlace, type WrittenNoRemoved,
} from './club-photo-answers';
import { resolveFrom } from './club-photos-coach';
import { newsPostsHolding, postsUp } from './club-photos-news';
import { newsPostTitles } from './club-news-server';
import { staffDeadline } from './club-photo-staff-clock';
import {
  PHOTO_NO_ONE_RECOGNIZABLE_VERSION, PHOTO_SENDER_TICK_VERSION, type ClubPhotoChip, type CoachPhotoEventKind, type PhotoLabel,
} from './club-photo-words';
import { liveSeasonOf } from './season-live';
import { cleanNamePart, playerName } from './coach-roster-name';
import { chunked, fetchAll, fetchAllIn } from './supabase-paging';
import { orgDayKey, tournamentToday } from './timezone';
import { isUuid } from './utils';
import { NEWS_PICK_NO_TEAM, pickPage, type NewsPickRow, type NewsPickTeam } from './club-news-pick';
import { NEWS_CLUB_WORDS } from './club-news-words';
import { orderTeams, pickAges, placeOr, type PickAge } from './team-order';
import { readTeamPlaces, readTeamPlacesByIds, teamPicksByIds, type PlaceTeam, PLACE_TEAM_COLUMNS, placeTeamOf } from './team-order-server';
import type { AgeOrg } from './team-age-group-server';

/**
 * THE CLUB'S SIDE OF THE PHOTO SHELF (Club Website Stage 3, Session 3E; the Stage 3 drawing's tabs 6, 9, 10 and the 3E drawing,
 * ruled 2026-11-28). Every read and write the club's Photos tab makes goes through here or through the answers module: To look
 * at (the inbox, oldest first), the pick (W1), On the site (every photo the club holds that isn't waiting), a photo's window,
 * take-down, Choose it again, keep, delete, the club's own upload, and our staff's notice as the club sees it (Q6e).
 *
 * Who: owners, admins and the News and Photos holder (Q5). The routes check that (`clubPhotoRoute`,
 * lib/club-photos-route.ts); this module does not know who asks. Names appear here because the club already holds the
 * answers (d2) — ⚠ NO COACH ROUTE OR SCREEN IMPORTS THIS MODULE (it reads names and reasons; `tests/unit/club-photos-guard.test.ts`).
 *
 * In Pass 1 nothing here PUTS a photo on a page for the first time: "Keep it for later" is the only place (k5). Choose it again,
 * take-down and our staff's door act on placements, which Session 3F's team photo and banner make.
 */

// ── Shared reads ────────────────────────────────────────────────────────────────────────────────────────────────────

type PhotoRow = {
  id: string; team_id: string | null; program_year_id: string | null; rep_team_event_id: string | null;
  tournament_registration_id: string | null; event_label: string | null; event_on: string | null;
  sent_by_user_id: string | null; sent_by_staff_membership_id: string | null; width: number; height: number;
  clear_after: string; created_at: string; state: 'waiting' | 'kept' | 'passed' | 'removed'; label: PhotoLabel | null;
  decided_at: string | null;
};
const PHOTO_COLUMNS = 'id, team_id, program_year_id, rep_team_event_id, tournament_registration_id, event_label, event_on, sent_by_user_id, sent_by_staff_membership_id, width, height, clear_after, created_at, state, label, decided_at';

type PlacementRow = {
  id: string; photo_id: string; place: PhotoPlace; team_id: string | null; program_year_id: string | null; chosen_at: string;
  taken_down_at: string | null; taken_down_source: 'club' | 'platform' | 'answer' | 'season' | 'replaced' | 'post' | null; taken_down_answer_id: string | null;
  taken_off_at: string | null; taken_off_by: string | null; post_id: string | null;
};
const PLACEMENT_COLUMNS = 'id, photo_id, place, team_id, program_year_id, chosen_at, taken_down_at, taken_down_source, taken_down_answer_id, taken_off_at, taken_off_by, post_id';

type RequestRow = {
  id: string; photo_id: string; placement_id: string; told_at: string; urgent: boolean; taken_off_at: string | null;
  put_back_at: string | null; club_settled_at: string | null;
};
const REQUEST_COLUMNS = 'id, photo_id, placement_id, told_at, urgent, taken_off_at, put_back_at, club_settled_at';

export async function names(orgId: string, users: Iterable<string | null>): Promise<Record<string, string>> {
  const ids = [...new Set([...users].filter((u): u is string => !!u))];
  return ids.length ? getOrgMemberDisplayNames(orgId, ids) : {};
}

/** The rep teams a club's photos can be filed under, each with its working (live) season (the team's own year, A14).
 *  In the club's one order for a list; `{ order: false }` for a caller that only looks a team up (no place reads). */
export interface ClubPhotoTeam extends Partial<PickAge> {
  id: string; name: string; programYearId: string; programYearCreatedAt: string | null; year: number;
  /** Its level (the team picker standard, Stage 3b item 4: the upload's File under and the Answers pill head their teams
   *  by level). Null for a team with none, and on a `{ order: false }` read, which reads no places. */
  levelId: string | null; level: string | null;
}
/** `levels: false` — a reader limited to some levels (a level lead): the whole club's teams, in the one order, with no level
 *  names. Photos list every team, so a level heading would hand a lead other levels' names (the server is the guard). */
export async function clubPhotoTeams(org: AgeOrg, opts: { order?: boolean; levels?: boolean } = {}): Promise<ClubPhotoTeam[]> {
  const orgId = org.id;
  const [teams, seasons] = await Promise.all([
    supabaseAdmin.from('rep_teams').select(`${PLACE_TEAM_COLUMNS}, is_archived`).eq('org_id', orgId),
    supabaseAdmin.from('rep_program_years').select('id, team_id, year, status, created_at').eq('org_id', orgId).in('status', ['draft', 'active']),
  ]);
  if (teams.error) throw teams.error;
  if (seasons.error) throw seasons.error;
  const out: ClubPhotoTeam[] = [];
  const placeRows: PlaceTeam[] = [];
  for (const t of teams.data ?? []) {
    if (t.is_archived) continue;
    const live = liveSeasonOf((seasons.data ?? []).filter(s => s.team_id === t.id)
      .map(s => ({ id: s.id as string, year: s.year as number, status: s.status as string, createdAt: s.created_at as string })));
    if (live) {
      placeRows.push(placeTeamOf(t));
      out.push({
        id: t.id as string, name: (t.name as string) || 'Team', programYearId: live.id, programYearCreatedAt: live.createdAt, year: live.year,
        levelId: null, level: null,
      });
    }
  }
  // The club's one order (Team Structure Stage 3b): the Answers pill and the upload's team list read it.
  if (opts.order === false) return out;
  const placed = await readTeamPlaces(org, placeRows);
  const placeOf = (t: ClubPhotoTeam) => placeOr(placed.places, t.id, t.name);
  const ordered = orderTeams(out, placeOf, placed.ordered);
  const ages = pickAges(out, t => t.id, placeOf, placed.ordered);
  // No age headings without level headings: ages run level by level, so they would repeat and give the levels away.
  return opts.levels === false ? ordered
    : ordered.map(t => ({ ...t, levelId: placeOf(t).level?.id ?? null, level: placeOf(t).level?.name ?? null, ...ages.get(t.id) }));
}

// ── To look at (the inbox) ──────────────────────────────────────────────────────────────────────────────────────────

export interface ClubPhotoItem { id: string; width: number; height: number; sentAt: string; clearAfter: string; sender: string | null }
export interface ClubPhotoGroup {
  key: string;
  teamId: string | null;
  programYearId: string | null;
  team: string | null;
  kind: CoachPhotoEventKind;
  /** Name-free: "Whitecliff game", "Fall Classic", "No game". */
  label: string;
  on: string | null;
  firstSentAt: string;
  sender: string | null;
  /** Players on the team that season with no answer on file (k2: said before opening). */
  noAnswer: number;
  photos: ClubPhotoItem[];
}
export interface ClubPhotoBand { teamId: string | null; team: string | null; count: number; groups: ClubPhotoGroup[] }
/** A photo off the site that waits on the club's decision: a coach took it off, or our staff did. */
export interface ClubPhotoDecision { photoId: string; team: string | null; place: PhotoPlace; who: string | null; on: string }
/** Our staff's step one, as the club sees it (Q6e): the photo and the day after which our staff take it off. */
export interface ClubStaffNotice { requestId: string; place: PhotoPlace; team: string | null; deadline: string }

export interface ClubPhotoInbox {
  kept: number;
  limit: number;
  /** Photos coaches tried to send while the shelf was full, not yet seen (mig 563). */
  refused: number;
  /** D2: a club that shows no families' email shows no photos. */
  noEmail: boolean;
  notices: ClubStaffNotice[];
  coachOff: ClubPhotoDecision[];
  staffOff: ClubPhotoDecision[];
  bands: ClubPhotoBand[];
  waiting: number;
}

/** One game, tournament or send day within a team's SEASON: the pick reads that season's roster. */
const groupKey = (p: PhotoRow) => `${p.team_id ?? 'none'}|${p.program_year_id ?? ''}|${p.rep_team_event_id ? `g:${p.rep_team_event_id}`
  : p.tournament_registration_id ? `t:${p.tournament_registration_id}` : `n:${p.event_label ?? ''}|${p.event_on ?? ''}`}`;

/** The sidebar's count (W4): everything To look at asks the club to look at. */
export const inboxCount = (i: Pick<ClubPhotoInbox, 'waiting' | 'coachOff' | 'staffOff' | 'notices'>): number =>
  i.waiting + i.coachOff.length + i.staffOff.length + i.notices.length;

/** Our staff's requests the club still sees: a notice (told, the photo still up) or a take-off it hasn't settled. */
async function openRequests(orgId: string): Promise<RequestRow[]> {
  return fetchAll<RequestRow>((from, to) => supabaseAdmin.from('photo_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).is('club_settled_at', null).is('put_back_at', null).order('told_at', { ascending: true }).order('id').range(from, to));
}

/**
 * What waits on the club besides the waiting photos: a coach's take-off of a photo still kept, our staff's notice while the
 * photo is still up, and our take-off the club hasn't settled. The sidebar's count and To look at's list both read this one
 * answer, so the badge can't disagree with the list.
 */
async function openDecisions(orgId: string): Promise<{
  coachOff: Array<{ placement: PlacementRow; photo: PhotoRow }>;
  staff: Array<{ request: RequestRow; placement: PlacementRow; photo: PhotoRow }>;
}> {
  // Every row: a take-off whose photo was later deleted stays unsettled, so a cap would fill with them.
  const [coachOffRows, requests] = await Promise.all([
    fetchAll<PlacementRow>((from, to) => supabaseAdmin.from('photo_placements').select(PLACEMENT_COLUMNS).eq('org_id', orgId)
      .not('taken_off_at', 'is', null).is('taken_down_at', null).order('taken_off_at', { ascending: true }).order('id').range(from, to)),
    openRequests(orgId),
  ]);
  const photoIds = [...new Set([...coachOffRows.map(p => p.photo_id), ...requests.map(r => r.photo_id)])];
  const requestPhotoIds = [...new Set(requests.map(r => r.photo_id))];
  const [photoRows, requestPlacements, requestPhotosLive] = await Promise.all([
    fetchAllIn<PhotoRow>(photoIds, (ids, from, to) => supabaseAdmin.from('photos').select(PHOTO_COLUMNS)
      .eq('org_id', orgId).in('id', ids).neq('state', 'removed').order('id').range(from, to)),
    fetchAllIn<PlacementRow>(requests.map(r => r.placement_id), (ids, from, to) => supabaseAdmin.from('photo_placements')
      .select(PLACEMENT_COLUMNS).eq('org_id', orgId).in('id', ids).order('id').range(from, to)),
    // A request is pinned to one place, but the photo may still be up elsewhere (a post's copy after its team page was
    // replaced): the notice lasts while ANY place of the photo is live (Session 4B carry-in 2).
    fetchAllIn<PlacementRow>(requestPhotoIds, (ids, from, to) => supabaseAdmin.from('photo_placements').select(PLACEMENT_COLUMNS)
      .eq('org_id', orgId).in('photo_id', ids).is('taken_down_at', null).is('taken_off_at', null).order('id').range(from, to)),
  ]);
  const photoOf = new Map(photoRows.map(p => [p.id, p]));
  const placementOf = new Map(requestPlacements.map(p => [p.id, p]));
  const liveOf = onePlacePerPhoto(requestPhotosLive);
  // A coach's take-off reaches the photo's team page AND its News post places (mig 585): one decision per photo.
  const coachOffByPhoto = onePlacePerPhoto(coachOffRows);
  return {
    coachOff: [...coachOffByPhoto.values()].flatMap(placement => {
      const photo = photoOf.get(placement.photo_id);
      return photo?.state === 'kept' ? [{ placement, photo }] : [];
    }),
    staff: requests.flatMap(request => {
      const photo = photoOf.get(request.photo_id);
      if (!photo) return [];
      // A take-off waiting on the club reads its pinned place; a notice reads where the photo is up now.
      if (request.taken_off_at) {
        const placement = placementOf.get(request.placement_id);
        return placement ? [{ request, placement, photo }] : [];
      }
      const live = liveOf.get(photo.id);
      return live ? [{ request, placement: live, photo }] : [];
    }),
  };
}

/** The sidebar count alone, for the club's morning brief: no names, no sizes. */
export async function clubPhotoInboxCount(orgId: string): Promise<number> {
  const [waiting, open] = await Promise.all([
    supabaseAdmin.from('photos').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('state', 'waiting'),
    openDecisions(orgId),
  ]);
  if (waiting.error) throw waiting.error;
  return (waiting.count ?? 0) + open.coachOff.length + open.staff.length;
}

export async function clubPhotoInbox(orgId: string, viewerId: string): Promise<ClubPhotoInbox> {
  const [waiting, kept, contact, refusalsRead, open] = await Promise.all([
    fetchAll<PhotoRow>((from, to) => supabaseAdmin.from('photos').select(PHOTO_COLUMNS).eq('org_id', orgId).eq('state', 'waiting')
      .order('created_at', { ascending: true }).order('id').range(from, to)),
    countKeptPhotos(orgId),
    clubPublicContact(orgId),
    supabaseAdmin.from('photo_send_refusals').select('id, photo_count').eq('org_id', orgId).is('seen_at', null).limit(500),
    openDecisions(orgId),
  ]);
  if (refusalsRead.error) throw refusalsRead.error;

  // The full-shelf line (mig 563): shown while unseen and the shelf is still full. Once there is room again it has done its
  // job — the coaches can send — so it is marked seen by whoever looked.
  let refused = (refusalsRead.data ?? []).reduce((n, r) => n + (r.photo_count as number), 0);
  if (refused > 0 && kept < PHOTOS_PER_CLUB) {
    const ids = (refusalsRead.data ?? []).map(r => r.id as string);
    const { error } = await supabaseAdmin.from('photo_send_refusals').update({ seen_at: new Date().toISOString(), seen_by: viewerId })
      .in('id', ids).is('seen_at', null);
    if (error) console.error('[club-photos-club] the full-shelf refusals could not be marked seen:', error.message);
    refused = 0;
  }

  const [teams, who, noAnswer] = await Promise.all([
    photoTeamNames(orgId, [...waiting, ...open.coachOff.map(d => d.photo), ...open.staff.map(d => d.photo)].map(p => p.team_id)),
    names(orgId, [...waiting.map(p => p.sent_by_user_id), ...open.coachOff.map(d => d.placement.taken_off_by)]),
    noAnswerCounts(orgId, waiting.flatMap(p => (p.team_id && p.program_year_id ? [{ teamId: p.team_id, programYearId: p.program_year_id }] : []))),
  ]);
  const teamOf = (p: PhotoRow) => (p.team_id ? teams.get(p.team_id) ?? null : null);

  // Our staff's requests: a notice while the photo is still up; a take-off waiting on the club's decision.
  const notices: ClubStaffNotice[] = [];
  const staffOff: ClubPhotoDecision[] = [];
  for (const { request, placement, photo } of open.staff) {
    if (request.taken_off_at) {
      staffOff.push({ photoId: photo.id, team: teamOf(photo), place: placement.place, who: null, on: orgDayKey(request.taken_off_at) });
    } else {
      notices.push({ requestId: request.id, place: placement.place, team: teamOf(photo), deadline: staffDeadline(request.told_at) });
    }
  }
  const coachOff: ClubPhotoDecision[] = open.coachOff.map(({ placement, photo }) => ({
    photoId: photo.id, team: teamOf(photo), place: placement.place,
    who: placement.taken_off_by ? who[placement.taken_off_by] ?? null : null, on: orgDayKey(placement.taken_off_at!),
  }));

  // The groups: one game, tournament or send day within a team, oldest first; the bands follow their oldest group (W4).
  const groups = new Map<string, ClubPhotoGroup>();
  for (const p of waiting) {
    const key = groupKey(p);
    let g = groups.get(key);
    if (!g) {
      g = {
        key, teamId: p.team_id, programYearId: p.program_year_id, team: teamOf(p), kind: photoEventKind(p),
        label: p.event_label ?? '', on: p.event_on ?? orgDayKey(p.created_at),
        firstSentAt: p.created_at, sender: p.sent_by_user_id ? who[p.sent_by_user_id] ?? null : null,
        noAnswer: p.team_id && p.program_year_id ? noAnswer.get(photoSeasonKey(p.team_id, p.program_year_id)) ?? 0 : 0,
        photos: [],
      };
      groups.set(key, g);
    }
    g.photos.push({
      id: p.id, width: p.width, height: p.height, sentAt: p.created_at, clearAfter: p.clear_after,
      sender: p.sent_by_user_id ? who[p.sent_by_user_id] ?? null : null,
    });
  }
  const bands = new Map<string, ClubPhotoBand>();
  for (const g of groups.values()) {
    const key = g.teamId ?? 'none';
    let b = bands.get(key);
    if (!b) { b = { teamId: g.teamId, team: g.team, count: 0, groups: [] }; bands.set(key, b); }
    b.groups.push(g);
    b.count += g.photos.length;
  }
  return {
    kept, limit: PHOTOS_PER_CLUB, refused, noEmail: contact === null, notices, coachOff, staffOff,
    bands: [...bands.values()], waiting: waiting.length,
  };
}

/** Who is in a waiting team photo (Look at these): the team's roster that season with each player's answer. */
export async function clubPhotoPickRoster(orgId: string, teamId: string, programYearId: string): Promise<RosterPhotoAnswer[]> {
  if (!isUuid(teamId) || !isUuid(programYearId)) return [];
  return teamPhotoAnswers(orgId, teamId, programYearId);
}

// ── The pick, and passing on ────────────────────────────────────────────────────────────────────────────────────────

/** Where the pick puts a photo (k5): the team's photo (F3, a team photo only), or nowhere yet. */
export type PhotoPickWhere = 'team_page' | 'later';

/**
 * Choose a waiting photo (W1): Kept, its label, and for a team photo the whole roster counted but the players unticked. With
 * `where: 'team_page'` it then goes on the team page through the one door, `photo_place` (F3: the photo there now goes back to
 * Kept). The pick only offers that once everyone ticked has said yes; if an answer changed in between, the database refuses
 * it ('held') and the photo stays Kept, never placed (a held photo is never put on a page, owner 2026-11-29).
 */
export async function chooseClubPhoto(
  orgId: string, photoId: string, userId: string, label: PhotoLabel | null, unticked: readonly string[], where: PhotoPickWhere = 'later',
): Promise<'chosen' | 'placed' | 'held' | 'gone'> {
  if (!isUuid(photoId)) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('photo_choose', {
    p_org_id: orgId, p_photo_id: photoId, p_user_id: userId, p_label: label, p_unticked: unticked.filter(isUuid),
  });
  if (error) throw error;
  if (data !== 'chosen') return 'gone';
  if (where !== 'team_page') return 'chosen';
  const placed = await placeKeptPhoto(orgId, photoId, userId);
  return placed === 'placed' ? 'placed' : placed === 'held' ? 'held' : 'chosen';
}

/** Does a window offer to place this photo? The banner always; a team photo only on the working season of a team that isn't
 *  archived, which is all the team page reads (the database refuses the rest: 'past', mig 573). */
async function onAPageNow(orgId: string, photo: Pick<PhotoRow, 'team_id' | 'program_year_id'>): Promise<boolean> {
  if (!photo.team_id) return true;
  return (await clubPhotoTeams({ id: orgId }, { order: false })).some(t => t.id === photo.team_id && t.programYearId === photo.program_year_id);
}

/** The one door onto a page for the club's hand (`photo_place`): 'placed', 'held' (someone in it isn't Yes), 'told' (our staff
 *  told the club a parent asked for it to come down), 'past' (a team photo whose season no page shows, mig 573) or 'gone'. A
 *  banner is a no-team photo; a team photo goes on its team's page for its season. */
async function placeKeptPhoto(orgId: string, photoId: string, userId: string): Promise<'placed' | 'held' | 'told' | 'past' | 'gone'> {
  const { data, error } = await supabaseAdmin.rpc('photo_place', { p_org_id: orgId, p_photo_id: photoId, p_user_id: userId });
  if (error) throw error;
  return data === 'placed' || data === 'held' || data === 'told' || data === 'past' ? data : 'gone';
}

/** Is a team photo on this team's page for this season now (the pick's "Replaces the team photo there now")? */
export async function teamPhotoPlacedNow(orgId: string, teamId: string, programYearId: string): Promise<boolean> {
  if (!isUuid(teamId) || !isUuid(programYearId)) return false;
  const { count, error } = await supabaseAdmin.from('photo_placements').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('place', 'team_page').eq('team_id', teamId).eq('program_year_id', programYearId)
    .is('taken_down_at', null).is('taken_off_at', null);
  if (error) throw error;
  return (count ?? 0) > 0;
}

/** Pass on waiting photos (no reason is asked, tab 5). How many were passed. */
export async function passClubPhotos(orgId: string, photoIds: readonly string[], userId: string): Promise<number> {
  const ids = [...new Set(photoIds)].filter(isUuid).slice(0, PHOTOS_PER_CLUB);
  const now = new Date().toISOString();
  let passed = 0;
  // In slices: a long list of ids rides in the request's address.
  for (const slice of chunked(ids)) {
    const { data, error } = await supabaseAdmin.from('photos')
      .update({ state: 'passed', decided_by: userId, decided_at: now })
      .eq('org_id', orgId).eq('state', 'waiting').in('id', slice).select('id');
    if (error) throw error;
    passed += data?.length ?? 0;
  }
  return passed;
}

// ── On the site (every photo the club holds that isn't waiting) ─────────────────────────────────────────────────────

/** What a shelf row says under its title. Names only where the club already holds the answer (d2). */
export type ClubShelfLine =
  | { kind: 'on_site'; place: PhotoPlace; since: string }
  | { kind: 'held'; place: PhotoPlace }
  | { kind: 'held_answer'; name: string; clears: string }
  | { kind: 'held_coach'; who: string | null; clears: string }
  | { kind: 'held_staff'; clears: string }
  | { kind: 'kept'; clears: string }
  | { kind: 'passed'; clears: string };

export interface ClubShelfRow {
  id: string; team: string | null; kind: CoachPhotoEventKind; label: string; on: string | null;
  photoLabel: PhotoLabel | null; chip: ClubPhotoChip; line: ClubShelfLine;
}
export interface ClubShelfBand { teamId: string | null; team: string | null; rows: ClubShelfRow[] }
/** A No that took photos down (d2): the player, the day, how many photos. Kept while any of them is still in Photos. */
export interface ClubWithdrawn { answerId: string; name: string; first: string; on: string; count: number }

/** Not taken down by anyone and not taken off by a coach: the photo is on its place. */
const isLive = (p: Pick<PlacementRow, 'taken_down_at' | 'taken_off_at'>): boolean => !p.taken_down_at && !p.taken_off_at;

/** Each photo's latest placement among `rows`. */
function latestPlacements<P extends PlacementRow>(rows: readonly P[]): Map<string, P> {
  const out = new Map<string, P>();
  for (const p of [...rows].sort((a, b) => b.chosen_at.localeCompare(a.chosen_at))) if (!out.has(p.photo_id)) out.set(p.photo_id, p);
  return out;
}

/** A place with, for a News place, whether its post is on the site now (a draft's place is never served). */
type PlaceRow = PlacementRow & { postUp: boolean };

/** Every place of these photos: the team page, the banner, and News posts (mig 585), each News place with its post's state. */
async function placementsOf(orgId: string, photoIds: readonly string[]): Promise<PlaceRow[]> {
  const rows = await fetchAllIn<PlacementRow>(photoIds, (ids, from, to) => supabaseAdmin.from('photo_placements').select(PLACEMENT_COLUMNS)
    .eq('org_id', orgId).in('photo_id', ids).order('id').range(from, to));
  const postIds = [...new Set(rows.flatMap(r => (r.place === 'news' && r.post_id ? [r.post_id] : [])))];
  const up = await postsUp(orgId, postIds);
  return rows.map(r => ({ ...r, postUp: r.place === 'news' && !!r.post_id && up.has(r.post_id) }));
}

/** Each photo's latest team-page or banner place: what Choose it again and Put it on the team page act on. */
const pagePlaces = (rows: readonly PlaceRow[]): Map<string, PlaceRow> => latestPlacements(rows.filter(p => p.place !== 'news'));

/** When a place came off (or, for a live one, went up). */
const offAt = (p: PlacementRow): string => p.taken_off_at ?? p.taken_down_at ?? p.chosen_at;

/**
 * The ONE place a photo's row and window speak of (Session 4B carry-in 1: a photo whose only place is a post is on the site
 * too). Its team page or banner place while that is live; else a News place in a post that is up; else the latest way it came
 * off — its page place (taken down, replaced, a season's end), or a News place a coach, a recorded No or our staff took it
 * out of. A post coming down, or the club taking a photo out of one post, is the post's story, not the photo's: those never
 * speak. None: Kept (a photo only in drafts is Kept, as a draft shows nothing).
 */
function rowPlaces(rows: readonly PlaceRow[]): Map<string, PlaceRow> {
  const byPhoto = new Map<string, PlaceRow[]>();
  for (const r of rows) byPhoto.set(r.photo_id, [...(byPhoto.get(r.photo_id) ?? []), r]);
  const out = new Map<string, PlaceRow>();
  for (const [photoId, list] of byPhoto) {
    const page = pagePlaces(list).get(photoId);
    if (page && isLive(page)) { out.set(photoId, page); continue; }
    const news = list.filter(p => p.place === 'news');
    const up = latestPlacements(news.filter(p => isLive(p) && p.postUp)).get(photoId);
    if (up) { out.set(photoId, up); continue; }
    const off = [
      ...(page ? [page] : []),
      ...news.filter(p => (!p.taken_down_at && p.taken_off_at) || p.taken_down_source === 'answer' || p.taken_down_source === 'platform'),
    ].sort((a, b) => offAt(b).localeCompare(offAt(a)))[0];
    if (off) out.set(photoId, off);
  }
  return out;
}

/** A place's question for the rule: a News place is asked as the kind of photo it holds (S2). */
const askOf = (photo: Pick<PhotoRow, 'id' | 'team_id'>, pl: PlacementRow) => ({ photoId: photo.id, place: pl.place, teamPhoto: !!photo.team_id });

const clearsOn = (clearAfter: string) => orgDayKey(clearAfter);

function shelfLine(
  photo: PhotoRow, pl: PlacementRow | undefined, showing: boolean, named: Map<string, { name: string }>, who: Record<string, string>,
): { chip: ClubPhotoChip; line: ClubShelfLine } {
  const clears = clearsOn(photo.clear_after);
  if (photo.state === 'passed') return { chip: 'passed', line: { kind: 'passed', clears } };
  if (pl && isLive(pl)) {
    return showing
      ? { chip: 'on_site', line: { kind: 'on_site', place: pl.place, since: orgDayKey(pl.chosen_at) } }
      : { chip: 'held', line: { kind: 'held', place: pl.place } };
  }
  if (pl && !pl.taken_down_at && pl.taken_off_at) {
    return { chip: 'held', line: { kind: 'held_coach', who: pl.taken_off_by ? who[pl.taken_off_by] ?? null : null, clears } };
  }
  if (pl?.taken_down_source === 'answer') {
    const n = pl.taken_down_answer_id ? named.get(pl.taken_down_answer_id) : undefined;
    return { chip: 'held', line: n ? { kind: 'held_answer', name: n.name, clears } : { kind: 'kept', clears } };
  }
  if (pl?.taken_down_source === 'platform') return { chip: 'held', line: { kind: 'held_staff', clears } };
  return { chip: 'kept', line: { kind: 'kept', clears } };
}

export async function clubPhotoShelf(org: AgeOrg): Promise<{ bands: ClubShelfBand[]; withdrawn: ClubWithdrawn[] }> {
  const orgId = org.id;
  const photos = await fetchAll<PhotoRow>((from, to) => supabaseAdmin.from('photos').select(PHOTO_COLUMNS).eq('org_id', orgId)
    .in('state', ['kept', 'passed']).order('created_at', { ascending: false }).order('id').range(from, to));
  const placements = rowPlaces(await placementsOf(orgId, photos.map(p => p.id)));
  const live = photos.filter(p => p.state === 'kept').flatMap(p => {
    const pl = placements.get(p.id);
    return pl && isLive(pl) ? [askOf(p, pl)] : [];
  });
  const answerIds = [...placements.values()].filter(p => p.taken_down_source === 'answer' && p.taken_down_answer_id).map(p => p.taken_down_answer_id!);
  const [showing, named, teams, who] = await Promise.all([
    photosShowingNow(orgId, live),
    answersNaming(orgId, answerIds),
    photoTeamNames(orgId, photos.map(p => p.team_id)),
    names(orgId, [...placements.values()].map(p => p.taken_off_by)),
  ]);
  const bands = new Map<string, ClubShelfBand>();
  const withdrawn = new Map<string, ClubWithdrawn>();
  for (const p of photos) {
    const pl = placements.get(p.id);
    const { chip, line } = shelfLine(p, pl, showing.has(p.id), named, who);
    const key = p.team_id ?? 'none';
    let b = bands.get(key);
    if (!b) { b = { teamId: p.team_id, team: p.team_id ? teams.get(p.team_id) ?? null : null, rows: [] }; bands.set(key, b); }
    b.rows.push({
      id: p.id, team: b.team, kind: photoEventKind(p),
      label: p.event_label ?? '', on: p.event_on ?? orgDayKey(p.created_at), photoLabel: p.label, chip, line,
    });
    if (line.kind === 'held_answer' && pl?.taken_down_answer_id) {
      const n = named.get(pl.taken_down_answer_id)!;
      const w = withdrawn.get(pl.taken_down_answer_id) ?? { answerId: pl.taken_down_answer_id, name: n.name, first: n.first, on: n.on, count: 0 };
      w.count += 1;
      withdrawn.set(pl.taken_down_answer_id, w);
    }
  }
  // Teams in the club's one order (Team Structure Stage 3b), then No team last; the No that is newest first.
  const teamBands = [...bands.values()].filter((b): b is ClubShelfBand & { teamId: string } => !!b.teamId);
  const placed = await readTeamPlacesByIds(org, teamBands.map(b => b.teamId))
    .catch(e => { console.error('[photos] the team order could not be read:', e); return null; });
  const ordered = [
    ...orderTeams(teamBands, b => placeOr(placed?.places, b.teamId, b.team ?? ''), !!placed?.ordered),
    ...[...bands.values()].filter(b => !b.teamId),
  ];
  return { bands: ordered, withdrawn: [...withdrawn.values()].sort((a, b) => b.on.localeCompare(a.on)) };
}

// ── One photo's window ──────────────────────────────────────────────────────────────────────────────────────────────

export type ClubPhotoStatus =
  | { kind: 'waiting' }
  | { kind: 'on_site'; place: PhotoPlace; since: string }
  /** Placed, but the rule says no now: who holds it, by name (Q5). */
  | { kind: 'held'; place: PhotoPlace; since: string }
  | { kind: 'off_answer'; since: string; name: string | null }
  | { kind: 'off_coach'; since: string; who: string | null }
  | { kind: 'off_staff'; since: string; urgent: boolean }
  | { kind: 'off_club'; since: string }
  /** Another photo took its place on the team page or as the banner (mig 579). */
  | { kind: 'off_replaced'; since: string; place: PhotoPlace }
  | { kind: 'kept' }
  | { kind: 'passed' };

/**
 * One player holding a chosen photo back (3F-2 tab 4). `why`: 'said_no', 'no_answer', 'gone' (the roster place was deleted;
 * named from the child the photo kept, mig 572) or 'left_team' (that, with no child kept: no name, never unticked here).
 * `left`: the player was marked as having left the team (their answer still counts). `removed`: 'said_no' for a player whose
 * roster place was deleted (4h tab 3: "Said no · No longer on the roster"). `subjectId` is what the untick sends;
 * null for the nameless line. Names reach owners, admins and the News and Photos holder only (Q5); never a coach.
 */
export interface ClubPhotoHold {
  subjectId: string | null; name: string; first: string; left: boolean; removed: boolean;
  why: 'no_answer' | 'said_no' | 'gone' | 'left_team';
}

export interface ClubPhotoDetail {
  id: string; teamId: string | null; team: string | null; kind: CoachPhotoEventKind; label: string;
  on: string | null; photoLabel: PhotoLabel | null; sender: string | null; sentOn: string; width: number; height: number;
  clears: string; status: ClubPhotoStatus; holds: ClubPhotoHold[];
  /** A team photo with every player unticked: it can never show, so nothing offers to place it. */
  nobody: boolean;
  /** Our staff told the club a parent asked for it to come down (and haven't put it back): it can't go back by the club's hand. */
  told: boolean;
  /** A replaced team photo someone still counted in it says No to: the social media line comes back (2026-11-30). */
  replacedSaidNo: boolean;
  /** A coach sent it (the club's own upload has no sender on a team's staff). */
  fromCoach: boolean;
  /** The page place it is live on now (the take-down window says where it comes off), or null. */
  livePage: 'team_page' | 'banner' | null;
  /** "In 2 News posts" (w21): the posts it is live in, up or a draft, each a door. Take down takes it out of all of them. */
  posts: Array<{ id: string; title: string; up: boolean }>;
  /** What the window offers (the server checks each again). `place`: a kept team photo never yet on a page goes on its team's
   *  page (F3); it waits, with `holds`, while anyone counted in it isn't Yes. */
  can: { place: boolean; chooseAgain: boolean; takeDown: boolean; keep: boolean; delete: boolean; untick: boolean };
}

/** Does the window offer Put it on the team page? A kept team photo that has never been on a page. */
const placeOpen = (photo: Pick<PhotoRow, 'state' | 'team_id'>, pl: PlacementRow | undefined): boolean =>
  photo.state === 'kept' && !!photo.team_id && !pl;

/** Does the window offer Choose it again? A kept photo that was placed and came off, by anyone's hand but our staff's (Q6d: a
 *  photo our staff took off never goes back by the club's hand). The window and the action both ask this. */
const chooseAgainOpen = (state: PhotoRow['state'], pl: PlacementRow | undefined): boolean =>
  state === 'kept' && !!pl && !isLive(pl) && !(pl.taken_down_at && pl.taken_down_source === 'platform');

/**
 * Who holds a chosen team photo back now, by name (the counted subjects whose answer isn't Yes). A player who left the team
 * (marked inactive) keeps their answer and is named with it; a player whose roster place was deleted is named from the child
 * the photo kept (mig 572, C3 A), shown as "Said no" where that child's latest answer is No (2A), and can never say yes here,
 * so only an untick clears them; one with no child kept (deleted
 * before 572, or the child deleted since) is the nameless line, and holds the photo for good.
 */
async function holdsOf(orgId: string, photo: Pick<PhotoRow, 'id' | 'team_id' | 'program_year_id'>): Promise<{ counted: number; holds: ClubPhotoHold[] }> {
  const { data, error } = await supabaseAdmin.from('photo_subjects').select('id, roster_player_id, child_id')
    .eq('photo_id', photo.id).eq('org_id', orgId).is('unticked_at', null);
  if (error) throw error;
  const subjects = (data ?? []) as Array<{ id: string; roster_player_id: string | null; child_id: string | null }>;
  const subjectOfPlace = new Map(subjects.filter(s => s.roster_player_id).map(s => [s.roster_player_id!, s.id]));
  const places = await photoPlacesById(orgId, [...subjectOfPlace.keys()]);
  const answers = await rosterPhotoAnswers(orgId, places);
  const holds: ClubPhotoHold[] = answers.filter(a => a.answer !== 'yes').map(a => ({
    subjectId: subjectOfPlace.get(a.id) ?? null, name: a.name, first: a.first, left: a.left, removed: false,
    why: a.answer === 'no' ? 'said_no' as const : 'no_answer' as const,
  }));
  // A subject whose place is gone (or not this club's any more): named from its kept child where there is one.
  const placeIds = new Set(places.map(p => p.id));
  const gone = subjects.filter(s => !s.roster_player_id || !placeIds.has(s.roster_player_id));
  const childIds = [...new Set(gone.map(s => s.child_id).filter((c): c is string => !!c))];
  const children = new Map<string, { name: string; first: string }>();
  if (childIds.length) {
    const read = await supabaseAdmin.from('org_children').select('id, first_name, last_name').eq('org_id', orgId).in('id', childIds);
    if (read.error) throw read.error;
    for (const c of read.data ?? []) {
      children.set(c.id as string, {
        name: playerName({ playerFirstName: c.first_name as string, playerLastName: (c.last_name as string | null) ?? '' }),
        first: cleanNamePart(c.first_name as string),
      });
    }
  }
  // 4h tab 4: a No kept on the child's own record, on a place they still have, or on their tryout for this photo's season.
  const saidNo = photo.team_id && photo.program_year_id
    ? await childrenWhoSaidNo(orgId, [...children.keys()], { teamId: photo.team_id, programYearId: photo.program_year_id })
    : new Set<string>();
  for (const s of gone) {
    const child = s.child_id ? children.get(s.child_id) : undefined;
    if (!child) holds.push({ subjectId: null, name: '', first: '', left: false, removed: true, why: 'left_team' });
    else if (saidNo.has(s.child_id!)) holds.push({ subjectId: s.id, name: child.name, first: child.first, left: false, removed: true, why: 'said_no' });
    else holds.push({ subjectId: s.id, name: child.name, first: child.first, left: false, removed: true, why: 'gone' });
  }
  // Named first, alphabetically; the nameless line last.
  holds.sort((a, b) => (a.name === '' ? 1 : b.name === '' ? -1 : a.name.localeCompare(b.name, 'en-CA', { sensitivity: 'base' })));
  return { counted: subjects.length, holds };
}

export async function clubPhotoDetail(orgId: string, photoId: string): Promise<ClubPhotoDetail | null> {
  if (!isUuid(photoId)) return null;
  const { data, error } = await supabaseAdmin.from('photos').select(PHOTO_COLUMNS).eq('org_id', orgId).eq('id', photoId).maybeSingle();
  if (error) throw error;
  const photo = data as PhotoRow | null;
  if (!photo || photo.state === 'removed') return null;
  const [rows, requests] = await Promise.all([
    placementsOf(orgId, [photoId]),
    supabaseAdmin.from('photo_staff_requests').select(REQUEST_COLUMNS).eq('org_id', orgId).eq('photo_id', photoId),
  ]);
  if (requests.error) throw requests.error;
  const pl = rowPlaces(rows).get(photoId);
  const page = pagePlaces(rows).get(photoId);
  const requestRows = (requests.data ?? []) as RequestRow[];
  // The request on the place the window speaks of; else (pinned to a place that has since gone) the photo's open one.
  const request = requestRows.find(r => r.placement_id === pl?.id) ?? requestRows.find(r => !r.put_back_at);
  // "In 2 News posts" (w21): every post the photo is live in, up or a draft, with a door to each.
  const postIds = [...new Set(rows.filter(r => r.place === 'news' && isLive(r) && r.post_id).map(r => r.post_id!))];
  const [teams, who, showing, posts] = await Promise.all([
    photoTeamNames(orgId, [photo.team_id]),
    names(orgId, [photo.sent_by_user_id, pl?.taken_off_by ?? null]),
    pl && isLive(pl) ? photosShowingNow(orgId, [askOf(photo, pl)]) : Promise.resolve(new Set<string>()),
    newsPostTitles(orgId, postIds),
  ]);
  let status: ClubPhotoStatus;
  if (photo.state === 'waiting') status = { kind: 'waiting' };
  else if (photo.state === 'passed') status = { kind: 'passed' };
  else if (!pl) status = { kind: 'kept' };
  else if (isLive(pl)) {
    status = showing.has(photoId) ? { kind: 'on_site', place: pl.place, since: orgDayKey(pl.chosen_at) } : { kind: 'held', place: pl.place, since: orgDayKey(pl.chosen_at) };
  } else if (!pl.taken_down_at) status = { kind: 'off_coach', since: orgDayKey(pl.taken_off_at!), who: pl.taken_off_by ? who[pl.taken_off_by] ?? null : null };
  else if (pl.taken_down_source === 'platform') status = { kind: 'off_staff', since: orgDayKey(pl.taken_down_at), urgent: request?.urgent === true };
  else if (pl.taken_down_source === 'answer') {
    const n = pl.taken_down_answer_id ? (await answersNaming(orgId, [pl.taken_down_answer_id])).get(pl.taken_down_answer_id) : undefined;
    status = { kind: 'off_answer', since: orgDayKey(pl.taken_down_at), name: n?.name ?? null };
  } else if (pl.taken_down_source === 'season') status = { kind: 'kept' }; // back in Photos: nobody took it down
  else if (pl.taken_down_source === 'replaced') status = { kind: 'off_replaced', since: orgDayKey(pl.taken_down_at), place: pl.place };
  else status = { kind: 'off_club', since: orgDayKey(pl.taken_down_at) };

  // Our staff told the club a parent asked for it to come down: it never goes back by the club's hand.
  const told = requestRows.some(r => !r.put_back_at);
  // Choose it again puts a photo back on its PAGE place, so it is offered only while the window speaks of that place; Put it on
  // the team page reads the page place alone (a photo in a post may still go on its team page).
  const chooseAgain = !told && pl?.place !== 'news' && chooseAgainOpen(photo.state, pl);
  const place = !told && placeOpen(photo, page);
  // A past season's photo has no page to go on: nothing offers it, and nobody is listed as holding it back.
  const current = chooseAgain || place ? await onAPageNow(orgId, photo) : false;
  // A held photo's window names who holds it; one that can go (back) on the site says it waits while anyone in it isn't Yes.
  const asked = !!photo.team_id && (status.kind === 'held' || (current && (chooseAgain || place)));
  // A replaced photo is read too, for one thing: has someone counted in it said No since? Past season or not, listed or not.
  const replaced = status.kind === 'off_replaced' && !!photo.team_id;
  const read = asked || replaced ? await holdsOf(orgId, photo) : null;
  const held = asked ? read : null;
  const holds = held?.holds ?? [];
  const replacedSaidNo = replaced && !!read?.holds.some(h => h.why === 'said_no');
  const nobody = held?.counted === 0;
  const offered = current && !nobody; // a page can draw it, and someone is counted
  // The untick after the pick (4c): offered where the window lists who holds it back, never on a photo our staff told the
  // club about (it can't go back by the club's hand whatever is unticked; photo_untick refuses it too), and only for a named
  // player (the nameless line has nobody to untick by name, C3 A).
  const untick = !told && holds.some(h => h.subjectId !== null);
  const staffDown = status.kind === 'off_staff';
  return {
    id: photo.id, teamId: photo.team_id, team: photo.team_id ? teams.get(photo.team_id) ?? null : null,
    kind: photoEventKind(photo), label: photo.event_label ?? '',
    on: photo.event_on, photoLabel: photo.label, sender: photo.sent_by_user_id ? who[photo.sent_by_user_id] ?? null : null,
    sentOn: orgDayKey(photo.created_at), width: photo.width, height: photo.height, clears: clearsOn(photo.clear_after), status, holds, nobody, told, replacedSaidNo,
    fromCoach: !!photo.sent_by_staff_membership_id,
    livePage: page && isLive(page) && page.place !== 'news' ? page.place : null,
    posts: postIds.flatMap(id => { const p = posts.get(id); return p ? [{ id, ...p }] : []; }),
    can: {
      place: place && offered,
      chooseAgain: chooseAgain && offered,
      takeDown: status.kind === 'on_site' || status.kind === 'held',
      keep: status.kind === 'off_coach' || (staffDown && !!request && !request.club_settled_at),
      delete: true,
      untick,
    },
  };
}

/**
 * The untick after the pick (3F-2, 4c; C4 A: owners, admins and the News and Photos holder, as at the pick — the route checks).
 * `photo_untick` (mig 572) unticks only subjects of this photo still counted, keeps who and when, and refuses a photo our staff
 * told the club about. It places nothing: Choose it again is a separate step through `photo_place`.
 */
export async function untickClubPhoto(orgId: string, photoId: string, subjectIds: readonly string[], userId: string): Promise<number | 'gone' | 'refused'> {
  const ids = [...new Set(subjectIds)].filter(isUuid);
  if (!isUuid(photoId) || ids.length === 0) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('photo_untick', { p_org_id: orgId, p_photo_id: photoId, p_subject_ids: ids, p_user_id: userId });
  if (error) throw error;
  const n = typeof data === 'number' ? data : -1;
  return n === -2 ? 'refused' : n < 0 ? 'gone' : n;
}

/** A written No's step 2 (3F-2 tab 3): each of the child's places with how many photos count them, and how many are on the
 *  site now; for photos not on the site, the last day one clears (B4 A: one already off its page keeps its date; one still
 *  placed comes down with the No and gets 90 days). Owners and admins only. */
export interface ClubWrittenNoPlace extends WrittenNoPlace { photos: number; onSite: number; clearsLast: string | null }
/** 4h tab 3: a team and season a photo still counts the child in after their place there was removed. None of these photos
 *  shows (a removed subject holds it); one still placed on a page comes down with the No and clears 90 days later (566, 573). */
export interface ClubWrittenNoRemoved extends WrittenNoRemoved { photos: number; onSite: number; clearsLast: string | null }
export async function clubWrittenNoPlayer(orgId: string, childId: string): Promise<{
  name: string; first: string; places: ClubWrittenNoPlace[]; removed: ClubWrittenNoRemoved[];
} | null> {
  const child = await writtenNoPlaces(orgId, childId);
  if (!child) return null;
  const removedIds = child.removed.flatMap(g => g.photoIds);
  const subjects = await fetchAllIn<{ photo_id: string; roster_player_id: string }>(child.places.map(p => p.id),
    (ids, from, to) => supabaseAdmin.from('photo_subjects').select('photo_id, roster_player_id').eq('org_id', orgId)
      .in('roster_player_id', ids).is('unticked_at', null).order('id').range(from, to));
  const photoIds = [...new Set([...subjects.map(s => s.photo_id), ...removedIds])];
  const photos = photoIds.length
    ? await fetchAllIn<{ id: string; state: PhotoRow['state']; clear_after: string }>(photoIds, (ids, from, to) =>
      supabaseAdmin.from('photos').select('id, state, clear_after').eq('org_id', orgId).in('id', ids).neq('state', 'removed').order('id').range(from, to))
    : [];
  const kept = new Map(photos.map(p => [p.id, p]));
  const [placementRows, inPosts] = await Promise.all([placementsOf(orgId, [...kept.keys()]), newsPostsHolding(orgId, [...kept.keys()])]);
  const placements = pagePlaces(placementRows);
  // A photo in a News post (mig 585) is on the site there too, and the No takes it out of every post as well.
  const live = [...kept.values()].flatMap(p => {
    if (p.state !== 'kept') return [];
    const pl = placements.get(p.id);
    return [
      ...(pl && isLive(pl) ? [{ photoId: p.id, place: pl.place as PhotoPlace }] : []),
      ...(inPosts.has(p.id) ? [{ photoId: p.id, place: 'news' as const, teamPhoto: true }] : []),
    ];
  });
  const showing = await photosShowingNow(orgId, live);
  // A placed photo the No takes down clears 90 days from the day it's recorded (photo_placements_clock, mig 573), showing
  // or not. Any other keeps the date it has.
  const ninetyDays = clearsOn(new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString());
  const lastClear = (ids: readonly string[], comesDown: boolean): string | null => ids.map(id => {
    const pl = placements.get(id);
    return comesDown && ((pl && isLive(pl)) || inPosts.has(id)) ? ninetyDays : clearsOn(kept.get(id)!.clear_after);
  }).sort().pop() ?? null;
  return {
    name: child.name, first: child.first,
    removed: child.removed.map(g => {
      const ids = g.photoIds.filter(id => kept.has(id));
      const off = ids.filter(id => !showing.has(id));
      // Recording takes down every photo still placed that counts them through a removed place (mig 576).
      return { ...g, photos: ids.length, onSite: ids.length - off.length, clearsLast: lastClear(off, true) };
    }),
    places: child.places.map(place => {
      const ids = [...new Set(subjects.filter(s => s.roster_player_id === place.id).map(s => s.photo_id))].filter(id => kept.has(id));
      const off = ids.filter(id => !showing.has(id));
      // A place already No gets no second No, so nothing of its comes down (mig 576 skips it).
      return { ...place, photos: ids.length, onSite: ids.length - off.length, clearsLast: lastClear(off, place.answer !== 'no') };
    }),
  };
}

// ── Take-down, Choose it again, keep, delete ────────────────────────────────────────────────────────────────────────

/** The club takes a photo down (D1): off its place at once, kept in Photos; 12 months count from now (the database sets that
 *  with the placement, mig 573). False when not live. */
export async function takeClubPhotoDown(orgId: string, photoId: string, userId: string): Promise<boolean> {
  if (!isUuid(photoId)) return false;
  const { data, error } = await supabaseAdmin.from('photo_placements')
    .update({ taken_down_at: new Date().toISOString(), taken_down_source: 'club', taken_down_by: userId })
    .eq('org_id', orgId).eq('photo_id', photoId).is('taken_down_at', null).is('taken_off_at', null).select('id');
  if (error) throw error;
  return !!data && data.length > 0;
}

type PlaceAgainResult = 'placed' | 'gone' | 'refused' | 'held';

/** A window's placing of a kept photo: refused unless `open` says the window offers it, then the one door. The database holds
 *  the other two refusals (a photo we told the club about, a player who isn't Yes). */
async function placeIfOpen(
  orgId: string, photoId: string, userId: string,
  open: (photo: Pick<PhotoRow, 'state' | 'team_id'>, pl: PlacementRow | undefined) => boolean,
): Promise<PlaceAgainResult> {
  if (!isUuid(photoId)) return 'gone';
  const [photoRead, placements] = await Promise.all([
    supabaseAdmin.from('photos').select('state, team_id').eq('org_id', orgId).eq('id', photoId)
      .maybeSingle<Pick<PhotoRow, 'state' | 'team_id'>>(),
    placementsOf(orgId, [photoId]),
  ]);
  if (photoRead.error) throw photoRead.error;
  if (!photoRead.data || photoRead.data.state === 'removed') return 'gone';
  if (!open(photoRead.data, pagePlaces(placements).get(photoId))) return 'refused';
  const placed = await placeKeptPhoto(orgId, photoId, userId);
  // The club's choosing is the answer to a coach's take-off: it reaches the photo's News places too (the database's place door
  // settles only the page ones), so the decision does not stay open in To look at with nothing to press.
  if (placed === 'placed') await settleNewsTakeOffs(orgId, photoId, userId);
  return placed === 'told' || placed === 'past' ? 'refused' : placed;
}

/** A coach's take-off that is still waiting on the club, in a News post: settled (down for good, as Keep does). The post stays;
 *  the photo does not rejoin it, and the club can add it again. */
async function settleNewsTakeOffs(orgId: string, photoId: string, userId: string): Promise<void> {
  const { error } = await supabaseAdmin.from('photo_placements')
    .update({ taken_down_at: new Date().toISOString(), taken_down_source: 'club', taken_down_by: userId })
    .eq('org_id', orgId).eq('photo_id', photoId).eq('place', 'news').is('taken_down_at', null).not('taken_off_at', 'is', null);
  if (error) throw error;
}

/** Choose it again: back on the place it last had (F3: the slot's photo now goes back to Kept). The database refuses a photo
 *  someone in it hasn't said Yes to ('held'), and one our staff told the club about ('refused'). */
export async function chooseClubPhotoAgain(orgId: string, photoId: string, userId: string): Promise<PlaceAgainResult> {
  return placeIfOpen(orgId, photoId, userId, (photo, pl) => chooseAgainOpen(photo.state, pl));
}

/** Put it on the team page: a kept team photo's first placing, from its window (F3: the slot's photo goes back to Kept). The
 *  database refuses a photo someone in it hasn't said Yes to ('held'), and one our staff told the club about ('refused'). */
export async function placeClubPhoto(orgId: string, photoId: string, userId: string): Promise<PlaceAgainResult> {
  return placeIfOpen(orgId, photoId, userId, placeOpen);
}

/** Keep a photo a coach or our staff took off (it leaves To look at, stays in Photos). */
export async function keepClubPhoto(orgId: string, photoId: string, userId: string): Promise<boolean> {
  if (!isUuid(photoId)) return false;
  const now = new Date().toISOString();
  const [coach, staff] = await Promise.all([
    supabaseAdmin.from('photo_placements').update({ taken_down_at: now, taken_down_source: 'club', taken_down_by: userId })
      .eq('org_id', orgId).eq('photo_id', photoId).is('taken_down_at', null).not('taken_off_at', 'is', null).select('id'),
    supabaseAdmin.from('photo_staff_requests').update({ club_settled_at: now, club_settled_by: userId })
      .eq('org_id', orgId).eq('photo_id', photoId).not('taken_off_at', 'is', null).is('club_settled_at', null).select('id'),
  ]);
  if (coach.error) throw coach.error;
  if (staff.error) throw staff.error;
  return (coach.data?.length ?? 0) + (staff.data?.length ?? 0) > 0;
}

/**
 * Delete a photo for good (D1): removed, which takes it off every place, queues its file for removal (mig 559's trigger) and
 * keeps the row so its sender reads "Removed by the club on …". Our staff's request for it is settled with it.
 */
export async function deleteClubPhoto(orgId: string, photoId: string, userId: string): Promise<boolean> {
  if (!isUuid(photoId)) return false;
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('photos').update({ state: 'removed', removed_by: userId, removed_at: now })
    .eq('org_id', orgId).eq('id', photoId).neq('state', 'removed').select('id');
  if (error) throw error;
  if (!data || data.length === 0) return false;
  // N4 (4h): a No kept on a child's own record goes with the last photo it covers.
  const { error: tidyError } = await supabaseAdmin.rpc('photo_child_nos_tidy', { p_org_id: orgId });
  if (tidyError) console.error('[club-photos-club] a deleted photo’s child-record No could not be tidied (the clear-out retries):', tidyError.message);
  const { error: settleError } = await supabaseAdmin.from('photo_staff_requests').update({ club_settled_at: now, club_settled_by: userId })
    .eq('org_id', orgId).eq('photo_id', photoId).is('club_settled_at', null).not('taken_off_at', 'is', null);
  if (settleError) console.error('[club-photos-club] a deleted photo\'s staff request could not be settled:', settleError.message);
  return true;
}

// ── Add from Photos: the post window's second level (Stage 4, Session 4B; drawing tab 6, w7–w8) ──────────────────────────

/**
 * Whether a kept photo can go in a post now, as the post door (`news_photo_place`, mig 585) and the one rule will read it:
 *  · can_show — it shows the moment the post is up;
 *  · waits    — someone counted in it has no answer on file: it may go in and joins the post on their Yes (N12);
 *  · refused  — a recorded No, a player no longer on the roster, or nobody counted: the door refuses it;
 *  · told     — our staff told the club a parent asked for it to come down: never by the club's hand.
 */
export type NewsPickState = 'can_show' | 'waits' | 'refused' | 'told';
export interface NewsPickPhoto { id: string; state: NewsPickState; /** waits: how many haven't said yes. */ waiting: number }
/** One photo in the picker: its state, and what its tile says about it (team, then the game or day). */
export interface NewsPickItem extends NewsPickPhoto, NewsPickRow {}
/** One page of the picker, with what the Team pill needs: every team that has a photo, counted over what Search admits. */
export interface NewsPickPage {
  photos: NewsPickItem[]; total: number; teams: NewsPickTeam[];
  /** The game a "Post this win" is for: every photo from it, in full (the window shows them on itself). */
  game: NewsPickItem[]; waitingFromGame: number;
  /** The state of each photo the post already holds (offset 0 only): the window shows them before the picker is ever opened. */
  known: NewsPickPhoto[];
}

/** The pick states of these photos (kept or not; a photo that isn't kept reads 'refused'). */
export async function newsPickStates(orgId: string, photoIds: readonly string[]): Promise<Map<string, NewsPickPhoto>> {
  const ids = [...new Set(photoIds)].filter(isUuid);
  const out = new Map<string, NewsPickPhoto>();
  if (ids.length === 0) return out;
  const [photos, subjects, requests] = await Promise.all([
    fetchAllIn<{ id: string; team_id: string | null; state: PhotoRow['state'] }>(ids, (chunk, from, to) => supabaseAdmin.from('photos')
      .select('id, team_id, state').eq('org_id', orgId).in('id', chunk).order('id').range(from, to)),
    fetchAllIn<{ photo_id: string; roster_player_id: string | null }>(ids, (chunk, from, to) => supabaseAdmin.from('photo_subjects')
      .select('photo_id, roster_player_id').eq('org_id', orgId).in('photo_id', chunk).is('unticked_at', null).order('id').range(from, to)),
    fetchAllIn<{ photo_id: string }>(ids, (chunk, from, to) => supabaseAdmin.from('photo_staff_requests')
      .select('photo_id').eq('org_id', orgId).in('photo_id', chunk).is('put_back_at', null).order('id').range(from, to)),
  ]);
  const placeIds = [...new Set(subjects.flatMap(s => (s.roster_player_id ? [s.roster_player_id] : [])))];
  const answers = placeIds.length ? await rosterPhotoAnswers(orgId, await photoPlacesById(orgId, placeIds)) : [];
  const answerOf = new Map(answers.map(a => [a.id, a.answer]));
  const told = new Set(requests.map(r => r.photo_id));
  const subjectsOf = new Map<string, Array<string | null>>();
  for (const s of subjects) subjectsOf.set(s.photo_id, [...(subjectsOf.get(s.photo_id) ?? []), s.roster_player_id]);
  for (const p of photos) {
    let state: NewsPickState = 'can_show';
    let waiting = 0;
    if (p.state !== 'kept') state = 'refused';
    else if (told.has(p.id)) state = 'told';
    else if (p.team_id) {
      // The same reading as the one rule's data half and the post door: every counted place must still be on the roster.
      const subs = subjectsOf.get(p.id) ?? [];
      if (subs.length === 0 || subs.some(s => !s || !answerOf.has(s) || answerOf.get(s) === 'no')) state = 'refused';
      else {
        waiting = subs.filter(s => answerOf.get(s!) == null).length;
        if (waiting > 0) state = 'waits';
      }
    }
    out.set(p.id, { id: p.id, state, waiting });
  }
  return out;
}

/** The columns the picker lists by: what a tile says and how it sorts, none of the rest. */
const PICK_COLUMNS = 'id, team_id, rep_team_event_id, tournament_registration_id, event_label, event_on, created_at';
type PickPhotoRow = Pick<PhotoRow, 'id' | 'team_id' | 'rep_team_event_id' | 'tournament_registration_id' | 'event_label' | 'event_on' | 'created_at'>;

/** The picker's Team filter in the club's one order, each team with its level (the team picker standard, Team Structure
 *  Stage 3b item 4); "No team" stays last. Photos read the whole club's teams (as `clubPhotoTeams`); `levels: false` (a
 *  reader limited to some levels) gets them with no level names, as `clubPhotoTeams` does. */
async function newsPickTeamsInOrder(org: AgeOrg, teams: readonly NewsPickTeam[], levels: boolean): Promise<NewsPickTeam[]> {
  const byId = new Map(teams.map(t => [t.id, t]));
  const picks = await teamPicksByIds(org, teams.filter(t => t.id !== NEWS_PICK_NO_TEAM));
  return [
    ...picks.teams.map(p => ({ ...byId.get(p.id)!, levelId: levels ? p.levelId : null, level: levels ? p.level : null, ...(levels && p.sub ? { title: p.title, sub: p.sub } : {}) })),
    ...teams.filter(t => t.id === NEWS_PICK_NO_TEAM),
  ];
}

/**
 * Add from Photos: the club's kept photos as ONE list, newest first, found by Search and narrowed by team, 40 to a page
 * (owner 2026-12-02: a club of 30 teams and 750 games must not paint a block per game). The finding, counting and paging are
 * `pickPage` (pure, tested); this reads the rows and, for the page only, each photo's pick state — the costly part.
 * A game's photos (`firstEventId`, Post this win) and how many from that game still wait in To look at come with the first page.
 */
export async function clubNewsPickShelf(org: AgeOrg, o: {
  firstEventId: string | null; q?: string; teamIds?: readonly string[]; skip?: readonly string[]; offset?: number;
  /** False for a reader limited to some levels: the Team filter's teams come with no level names (`clubPhotoTeams`). */
  levels?: boolean;
}): Promise<NewsPickPage> {
  const orgId = org.id;
  const firstEventId = o.firstEventId && isUuid(o.firstEventId) ? o.firstEventId : null;
  const offset = o.offset ?? 0;
  const withGame = firstEventId !== null && offset === 0;
  const [photos, waitingRead] = await Promise.all([
    fetchAll<PickPhotoRow>((from, to) => supabaseAdmin.from('photos').select(PICK_COLUMNS).eq('org_id', orgId).eq('state', 'kept')
      .order('created_at', { ascending: false }).order('id').range(from, to)),
    withGame
      ? supabaseAdmin.from('photos').select('id', { count: 'exact', head: true }).eq('org_id', orgId).eq('state', 'waiting').eq('rep_team_event_id', firstEventId)
      : Promise.resolve({ count: 0, error: null }),
  ]);
  if (waitingRead.error) throw waitingRead.error;
  const names = await photoTeamNames(orgId, photos.map(p => p.team_id));
  const rows: NewsPickRow[] = photos.map(p => ({
    id: p.id, teamId: p.team_id, team: p.team_id ? names.get(p.team_id) ?? null : null, kind: photoEventKind(p),
    label: p.event_label ?? '', on: p.event_on ?? orgDayKey(p.created_at), eventId: p.rep_team_event_id,
  }));
  const skip = new Set((o.skip ?? []).filter(isUuid));
  const { page, total, teams } = pickPage(rows, {
    q: (o.q ?? '').slice(0, 80), teamIds: new Set(o.teamIds ?? []), skip, firstEventId, offset, noTeam: NEWS_CLUB_WORDS.noTeam,
  });
  const gameRows = withGame ? rows.filter(r => r.eventId === firstEventId) : [];
  const teamsInOrder = await newsPickTeamsInOrder(org, teams, o.levels !== false);

  const knownIds = offset === 0 ? [...skip] : [];
  const states = await newsPickStates(orgId, [...page.map(r => r.id), ...gameRows.map(r => r.id), ...knownIds]);
  const withState = (r: NewsPickRow): NewsPickItem => ({ ...r, ...(states.get(r.id) ?? { state: 'refused' as const, waiting: 0 }) });
  const known = knownIds.map(id => states.get(id) ?? { id, state: 'refused' as const, waiting: 0 });
  return { photos: page.map(withState), total, teams: teamsInOrder, game: gameRows.map(withState), waitingFromGame: waitingRead.count ?? 0, known };
}

// ── The club's own upload ───────────────────────────────────────────────────────────────────────────────────────────

export type ClubUploadResult = { ok: true; photoId: string } | { ok: false; reason: 'full' | 'unreadable' | 'bad_from' | 'bad_team' | 'failed' };

/**
 * One of the club's own photos onto the shelf. Under NO team it carries the "nobody can be recognized" tick (MUST-FIX 5) and is
 * Kept at once (nobody is in it, so there is no pick); it is what the banner may use (F2). Under a team it carries the sender's
 * tick and waits in To look at, where the club says who is in it — it follows that team's answers. Re-saved through the one
 * helper; one photo per request; the window's own id is the photo's id, so Try again never stores one twice.
 */
export async function uploadClubPhoto(input: {
  orgId: string; userId: string; bytes: ArrayBuffer; clientKey: string;
  file: { kind: 'none' } | { kind: 'team'; teamId: string; from: string };
  /** The club's zone: the day a team photo is filed under ("From") reads on its clock. Toronto's when none is given. */
  timeZone?: string;
}): Promise<ClubUploadResult> {
  if (!isUuid(input.clientKey)) return { ok: false, reason: 'failed' };
  const { data: already, error: alreadyError } = await supabaseAdmin.from('photos').select('org_id').eq('id', input.clientKey).maybeSingle();
  if (alreadyError) return { ok: false, reason: 'failed' };
  if (already) return already.org_id === input.orgId ? { ok: true, photoId: input.clientKey } : { ok: false, reason: 'failed' };
  if ((await countKeptPhotos(input.orgId)) >= PHOTOS_PER_CLUB) return { ok: false, reason: 'full' };

  let filed: { teamId: string; programYearId: string; repTeamEventId: string | null; registrationId: string | null; label: string; on: string } | null = null;
  if (input.file.kind === 'team') {
    const team = (await clubPhotoTeams({ id: input.orgId }, { order: false })).find(t => t.id === (input.file as { teamId: string }).teamId);
    if (!team) return { ok: false, reason: 'bad_team' };
    const from = await resolveFrom(input.orgId, team.id, { id: team.programYearId, createdAt: team.programYearCreatedAt }, input.file.from, input.timeZone);
    if (!from) return { ok: false, reason: 'bad_from' };
    filed = { teamId: team.id, programYearId: team.programYearId, ...from };
  }

  const saved = await savePhotoFile(input.orgId, input.clientKey, input.bytes);
  if (!saved.ok) return { ok: false, reason: saved.reason === 'upload_failed' ? 'failed' : 'unreadable' };
  const now = new Date().toISOString();
  const row = filed
    ? {
      team_id: filed.teamId, program_year_id: filed.programYearId, rep_team_event_id: filed.repTeamEventId,
      tournament_registration_id: filed.registrationId, event_label: filed.label, event_on: filed.on,
      sender_tick_at: now, sender_tick_version: PHOTO_SENDER_TICK_VERSION, state: 'waiting',
    }
    : {
      event_on: tournamentToday(undefined, input.timeZone), no_one_recognizable_at: now, no_one_recognizable_by: input.userId,
      no_one_recognizable_version: PHOTO_NO_ONE_RECOGNIZABLE_VERSION, state: 'kept', decided_by: input.userId, decided_at: now,
    };
  const { error } = await supabaseAdmin.from('photos').insert({
    id: input.clientKey, org_id: input.orgId, sent_by_user_id: input.userId,
    storage_path: saved.storagePath, width: saved.width, height: saved.height, ...row,
  });
  if (error) {
    console.error('[club-photos-club] an uploaded photo could not be recorded:', error.message);
    await discardPhotoFile(saved.storagePath);
    return { ok: false, reason: 'failed' };
  }
  return { ok: true, photoId: input.clientKey };
}

/** The storage path of any photo the club holds (not removed), for the club's own thumbnails and windows. */
export async function clubPhotoFile(orgId: string, photoId: string): Promise<{ storagePath: string } | null> {
  if (!isUuid(photoId)) return null;
  const { data, error } = await supabaseAdmin.from('photos').select('storage_path, state').eq('org_id', orgId).eq('id', photoId)
    .maybeSingle<{ storage_path: string; state: string }>();
  if (error || !data || data.state === 'removed') return null;
  return { storagePath: data.storage_path };
}

// ── The banner, from the site editor (Session 3F, tab 8: F2, A9 B) ─────────────────────────────────────────────────────

/** A photo the banner may use (F2): kept, filed under no team (so it carries the "nobody can be recognized" tick), and not one
 *  our staff told the club a parent asked to come down. */
export interface ClubBannerChoice { id: string; on: string | null; label: string }
export interface ClubBannerState {
  /** The shelf photo on the banner now (its placement is live), or null. */
  current: string | null;
  choices: ClubBannerChoice[];
}

/** The club's photos the banner may use, for either read below (F2: kept, no team, so ticked). */
const bannerEligible = <Q extends string>(orgId: string, columns: Q) => supabaseAdmin.from('photos').select(columns).eq('org_id', orgId)
  .eq('state', 'kept').is('team_id', null).not('no_one_recognizable_at', 'is', null);

export async function clubBannerState(orgId: string): Promise<ClubBannerState> {
  const [photos, live, told] = await Promise.all([
    fetchAll<{ id: string; event_on: string | null; event_label: string | null; created_at: string }>((from, to) =>
      bannerEligible(orgId, 'id, event_on, event_label, created_at')
        .order('created_at', { ascending: false }).order('id').range(from, to)),
    supabaseAdmin.from('photo_placements').select('photo_id').eq('org_id', orgId).eq('place', 'banner')
      .is('taken_down_at', null).is('taken_off_at', null).maybeSingle<{ photo_id: string }>(),
    supabaseAdmin.from('photo_staff_requests').select('photo_id').eq('org_id', orgId).is('put_back_at', null),
  ]);
  if (live.error) throw live.error;
  if (told.error) throw told.error;
  const held = new Set((told.data ?? []).map(r => r.photo_id as string));
  return {
    current: live.data?.photo_id ?? null,
    choices: photos.filter(p => !held.has(p.id)).map(p => ({
      id: p.id, on: p.event_on ?? orgDayKey(p.created_at), label: p.event_label ?? '',
    })),
  };
}

/** A banner choice's file, for the site editor's thumbnails: only a photo the banner may use. */
export async function clubBannerFile(orgId: string, photoId: string): Promise<{ storagePath: string } | null> {
  if (!isUuid(photoId)) return null;
  const { data, error } = await bannerEligible(orgId, 'storage_path').eq('id', photoId).maybeSingle<{ storage_path: string }>();
  if (error || !data) return null;
  return { storagePath: data.storage_path };
}

/** Use this photo as the banner (F2, through the one door): the banner there now goes back to Kept. 'placed', 'refused' (not a
 *  photo the banner may use, or one our staff told the club about) or 'gone'. */
export async function chooseClubBanner(orgId: string, photoId: string, userId: string): Promise<'placed' | 'refused' | 'gone'> {
  if (!(await clubBannerFile(orgId, photoId))) return 'refused';
  const placed = await placeKeptPhoto(orgId, photoId, userId);
  return placed === 'placed' ? 'placed' : placed === 'gone' ? 'gone' : 'refused';
}

/** Take the shelf banner down (the drawing's "Your home page goes back to no banner"): it stays in Photos, and its 12 months
 *  count from now. True when there was one. */
export async function takeClubBannerDown(orgId: string, userId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('photo_placements')
    .update({ taken_down_at: new Date().toISOString(), taken_down_source: 'club', taken_down_by: userId })
    .eq('org_id', orgId).eq('place', 'banner').is('taken_down_at', null).is('taken_off_at', null).select('photo_id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}
