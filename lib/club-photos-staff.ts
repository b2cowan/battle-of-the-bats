import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { onePlacePerPhoto, photoTeamNames, photosShowingNow, type PhotoPlace } from './club-photos';
import { clubPhotosOn } from './club-photos-switch';
import { staffDeadline, staffTakeOffOpen } from './club-photo-staff-clock';
import { addCalendarDays, formatStoredDate, isCalendarDate, orgDayKey, tournamentToday } from './timezone';
import { fetchAll, fetchAllIn } from './supabase-paging';
import { forgetClubNews } from './club-news-server';
import { isUuid } from './utils';

/**
 * OUR STAFF'S PHOTO TAKE-DOWN (Club Website Stage 3, Session 3E; owner rulings Q6a–Q6f, the 3E drawing's tab 4 and the spec's
 * section 12). A parent wrote to FieldLogicHQ, not to the club, and asked for a photo on a club's website to come down.
 *
 *   Step 1  TELL THE CLUB — a notice on the club's own Photos screen (no email to anyone, Privacy: "nobody is emailed about
 *           photos"). The 10 days count from that moment (`staffDeadline`).
 *   Step 2  TAKE IT OFF — opens only after the 10th day (told Nov 28 → deadline Dec 8 → opens Dec 9).
 *   Urgent  The tick at step 1 tells the club AND takes the photo off at once ("needed to protect children", Terms §11).
 *   Put it back  Our staff can undo a take-off (a mistake). It refuses a photo that was deleted or is no longer kept.
 *
 * ⚠ NEVER KEPT: the parent's name or email, anywhere. The reason says what was asked, never who or why (it is kept for good on
 * the club's Story). Staff see the PHOTO (the Data Terms allow it to investigate a problem) but never an answer or a family's
 * name: this module does not read `photo_answers` (it is not the answers module, and nothing here asks for one).
 *
 * Every read and write of the photo tables for this door is here (the guard test: only lib/club-photo*.ts query them). The
 * routes under app/api/platform-admin/orgs/[id]/photos/ check the staff power first and then call this module. The door does
 * nothing while the photo switch is off.
 */

/** A request the club has acted on is still shown to staff for this many days, so the answer "already off" is read once. */
export const ACTED_SHOWN_DAYS = 30;

const REASON_MAX = 1000;

/** `inPosts`: the photo is live in a News post too (as well as `place`, when that is a page): our take-off clears it from all. */
export interface StaffPhotoFacts { photoId: string; place: PhotoPlace; team: string | null; inPosts: boolean }

/** A photo on the club's site now that staff may name in step 1. `since` is an ISO time: the console formats it. */
export interface StaffShowingPhoto extends StaffPhotoFacts { since: string }

export type StaffRequestState = 'waiting' | 'ready' | 'club_acted' | 'taken_off';
/** Why a request ended with nothing for staff to take off. No family or answer is ever named. */
export type StaffActedHow = 'club_took_down' | 'deleted' | 'coach' | 'staff' | 'other';

export interface StaffRequest extends StaffPhotoFacts {
  id: string;
  /** waiting: inside the 10 days · ready: after the 10th day · club_acted: off the site without us · taken_off: ours, can go back. */
  state: StaffRequestState;
  toldAt: string;
  toldBy: string;
  /** The last day of the 10 (a day key): step 2 opens the day after. */
  deadline: string;
  urgent: boolean;
  /** club_acted: when it came off and how. */
  actedAt: string | null;
  actedHow: StaffActedHow | null;
  /** taken_off: when and by whom. */
  takenOffAt: string | null;
  takenOffBy: string | null;
}

export interface StaffDoorState { showing: StaffShowingPhoto[]; requests: StaffRequest[] }

export type StaffRefusal = { ok: false; status: number; error: string };
const refuse = (status: number, error: string): StaffRefusal => ({ ok: false, status, error });

export interface StaffActor { userId: string; email: string }

type RequestRow = {
  id: string; photo_id: string; placement_id: string; told_at: string; told_by_email: string; urgent: boolean;
  taken_off_at: string | null; taken_off_by_email: string | null; put_back_at: string | null;
};
const REQUEST_COLUMNS = 'id, photo_id, placement_id, told_at, told_by_email, urgent, taken_off_at, taken_off_by_email, put_back_at';

type PlacementRow = {
  id: string; photo_id: string; place: PhotoPlace; team_id: string | null; chosen_at: string;
  taken_down_at: string | null; taken_down_source: 'club' | 'platform' | 'answer' | 'season' | 'replaced' | 'post' | null; taken_off_at: string | null;
};
const PLACEMENT_COLUMNS = 'id, photo_id, place, team_id, chosen_at, taken_down_at, taken_down_source, taken_off_at';

type PhotoRow = { id: string; team_id: string | null; state: 'waiting' | 'kept' | 'passed' | 'removed'; removed_at: string | null };

/**
 * A photo our staff take off comes out of every place at once (mig 585); our put-back returns it to the posts that take-off
 * took it out of (the same instant, 'platform'), through the post door with our staff's pass. How many posts it went back to.
 */
async function staffPutBackIntoPosts(orgId: string, photoId: string, takenOffAt: string, userId: string): Promise<number> {
  const { data, error } = await supabaseAdmin.from('photo_placements').select('post_id, position')
    .eq('org_id', orgId).eq('photo_id', photoId).eq('place', 'news')
    .eq('taken_down_source', 'platform').eq('taken_down_at', takenOffAt);
  if (error) throw error;
  let n = 0;
  for (const row of (data ?? []) as Array<{ post_id: string; position: number }>) {
    const { data: placed, error: placeError } = await supabaseAdmin.rpc('news_photo_place', {
      p_post_id: row.post_id, p_photo_id: photoId, p_user_id: userId, p_position: row.position, p_staff: true,
    });
    if (placeError) throw placeError;
    if (placed === 'placed') n += 1;
  }
  return n;
}

/** The team each photo is filed under (a News place carries none of its own, mig 585). */
async function photoTeamsOf(orgId: string, photoIds: readonly string[]): Promise<Map<string, string | null>> {
  const ids = [...new Set(photoIds)];
  if (ids.length === 0) return new Map();
  const rows = await fetchAllIn<{ id: string; team_id: string | null }>(ids, (chunk, from, to) => supabaseAdmin.from('photos')
    .select('id, team_id').eq('org_id', orgId).in('id', chunk).order('id').range(from, to));
  return new Map(rows.map(p => [p.id, p.team_id ?? null]));
}

// ── The door's state ────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * What the door shows for a club: the photos on its site now (a photo that already has a request on its placement is a
 * request, not a choice), and the requests staff still have something to do with. Null while the photo switch is off.
 */
export async function staffPhotoDoor(orgId: string): Promise<StaffDoorState | null> {
  if (!clubPhotosOn() || !isUuid(orgId)) return null;
  // Every live place, paged: a club's News posts hold up to six each, so a flat read would stop at 1,000 and a request whose
  // place fell past it would read as "off the site without us".
  const [requestsRes, live] = await Promise.all([
    supabaseAdmin.from('photo_staff_requests').select(REQUEST_COLUMNS).eq('org_id', orgId)
      .order('told_at', { ascending: false }).limit(200),
    fetchAll<PlacementRow>((from, to) => supabaseAdmin.from('photo_placements').select(PLACEMENT_COLUMNS).eq('org_id', orgId)
      .is('taken_down_at', null).is('taken_off_at', null).order('id').range(from, to)),
  ]);
  if (requestsRes.error) throw requestsRes.error;
  const requests = (requestsRes.data ?? []) as RequestRow[];

  // The placements and photos the requests are about (a request's placement may no longer be live).
  const wanted = requests.filter(r => !r.put_back_at);
  const livePlacementIds = new Set(live.map(p => p.id));
  const missing = wanted.map(r => r.placement_id).filter(id => !livePlacementIds.has(id));
  const [moreRes, photosRes] = await Promise.all([
    missing.length
      ? supabaseAdmin.from('photo_placements').select(PLACEMENT_COLUMNS).eq('org_id', orgId).in('id', missing)
      : Promise.resolve({ data: [] as PlacementRow[], error: null }),
    wanted.length
      ? supabaseAdmin.from('photos').select('id, team_id, state, removed_at').eq('org_id', orgId).in('id', [...new Set(wanted.map(r => r.photo_id))])
      : Promise.resolve({ data: [] as PhotoRow[], error: null }),
  ]);
  if (moreRes.error) throw moreRes.error;
  if (photosRes.error) throw photosRes.error;
  const placements = new Map<string, PlacementRow>([...live, ...((moreRes.data ?? []) as PlacementRow[])].map(p => [p.id, p]));
  const photos = new Map(((photosRes.data ?? []) as PhotoRow[]).map(p => [p.id, p]));

  // A photo may sit in several places at once — its team page or the banner, and News posts (mig 585). Staff name a PHOTO,
  // so it is listed once, by its page place when that place is showing, else by a post it shows in; a photo with an open
  // request is a request, not a choice.
  const teamOfPhoto = await photoTeamsOf(orgId, [...live.map(p => p.photo_id), ...wanted.map(r => r.photo_id)]);
  const askOf = (p: PlacementRow) => ({ photoId: p.photo_id, place: p.place, teamPhoto: !!teamOfPhoto.get(p.photo_id) });
  // Asked per kind of place: a held team page must not stand for a post that shows (the door would say "on the team page").
  const [pageShowing, newsShowing] = await Promise.all([
    photosShowingNow(orgId, live.filter(p => p.place !== 'news').map(askOf)),
    photosShowingNow(orgId, live.filter(p => p.place === 'news').map(askOf)),
  ]);
  const hasRequest = new Set(requests.map(r => r.placement_id));
  const openRequestPhotos = new Set(wanted.map(r => r.photo_id));
  const byPhoto = onePlacePerPhoto(live.filter(p => (p.place === 'news' ? newsShowing : pageShowing).has(p.photo_id)
    && !hasRequest.has(p.id) && !openRequestPhotos.has(p.photo_id)));
  // A News place carries no team of its own: the photo's team names it.
  const withTeam = (p: PlacementRow): PlacementRow => (p.place === 'news' ? { ...p, team_id: teamOfPhoto.get(p.photo_id) ?? null } : p);
  const showingRows = [...byPhoto.values()].map(withTeam);
  // Every live place of a requested photo: a request lasts while ANY of them is live (Session 4B carry-in 2), and the door says
  // where it is up now, and whether it is in a post too.
  const liveOfPhoto = onePlacePerPhoto(live);
  const inPosts = new Set(live.filter(p => p.place === 'news').map(p => p.photo_id));

  const teams = await photoTeamNames(orgId, [...teamOfPhoto.values()]);
  const today = tournamentToday();
  const teamName = (photoId: string) => { const t = teamOfPhoto.get(photoId); return t ? teams.get(t) ?? null : null; };

  const out: StaffRequest[] = [];
  for (const r of wanted) {
    const pinned = placements.get(r.placement_id);
    const photo = photos.get(r.photo_id);
    if (!pinned || !photo) continue;
    const upNow = photo.state === 'removed' ? undefined : liveOfPhoto.get(r.photo_id);
    const pl = upNow ?? pinned;
    const base = {
      id: r.id, photoId: r.photo_id, place: pl.place, team: teamName(r.photo_id), inPosts: inPosts.has(r.photo_id),
      toldAt: r.told_at, toldBy: r.told_by_email, deadline: staffDeadline(r.told_at), urgent: r.urgent,
      actedAt: null, actedHow: null, takenOffAt: null, takenOffBy: null,
    };
    if (r.taken_off_at) {
      // Ours, and not yet put back. A photo the club deleted, or one no longer kept, cannot go back: nothing to offer.
      if (photo.state !== 'kept') continue;
      out.push({ ...base, place: pinned.place, state: 'taken_off', takenOffAt: r.taken_off_at, takenOffBy: r.taken_off_by_email });
      continue;
    }
    if (upNow) {
      out.push({ ...base, state: staffTakeOffOpen(base.deadline, today) ? 'ready' : 'waiting' });
      continue;
    }
    // Off the site without us: the club (or a coach, or a deletion) got there first.
    const deleted = photo.state === 'removed';
    const actedAt = deleted ? photo.removed_at ?? r.told_at : pl.taken_off_at ?? pl.taken_down_at ?? r.told_at;
    if (addCalendarDays(orgDayKey(actedAt), ACTED_SHOWN_DAYS) < today) continue;
    const actedHow: StaffActedHow = deleted ? 'deleted'
      : pl.taken_off_at ? 'coach'
      // A photo the club replaced (mig 579) is still the club's own doing, as our console says it.
      : pl.taken_down_source === 'club' || pl.taken_down_source === 'replaced' ? 'club_took_down'
      : pl.taken_down_source === 'platform' ? 'staff' : 'other';
    out.push({ ...base, state: 'club_acted', actedAt, actedHow });
  }
  // Step 2 candidates first (oldest told first), then the club-acted notes, then the take-offs.
  const rank: Record<StaffRequestState, number> = { ready: 0, waiting: 1, club_acted: 2, taken_off: 3 };
  out.sort((a, b) => rank[a.state] - rank[b.state] || a.toldAt.localeCompare(b.toldAt));

  const showing: StaffShowingPhoto[] = showingRows.map(p => ({
    photoId: p.photo_id, place: p.place, team: teamName(p.photo_id), inPosts: inPosts.has(p.photo_id), since: p.chosen_at,
  }));
  showing.sort((a, b) => (a.place === b.place ? (a.team ?? '').localeCompare(b.team ?? '', 'en-CA', { numeric: true, sensitivity: 'base' }) : a.place === 'team_page' ? -1 : 1));
  return { showing, requests: out };
}

// ── What staff may see of a photo ───────────────────────────────────────────────────────────────────────────────────

/**
 * The thumbnail route's rule: this club's kept photo that is showing now, or the subject of one of our requests (a take-off
 * we may put back stays viewable). The storage path, or null: the route answers one not-found for every refusal.
 */
export async function staffPhotoToView(orgId: string, photoId: string): Promise<{ storagePath: string } | null> {
  if (!clubPhotosOn() || !isUuid(orgId) || !isUuid(photoId)) return null;
  const [photoRes, requestRes, liveRes] = await Promise.all([
    supabaseAdmin.from('photos').select('storage_path, state, team_id').eq('org_id', orgId).eq('id', photoId).maybeSingle(),
    supabaseAdmin.from('photo_staff_requests').select('id').eq('org_id', orgId).eq('photo_id', photoId).limit(1),
    // Every live place (a team page or the banner, and News posts since mig 585): showing in any one is showing.
    supabaseAdmin.from('photo_placements').select('id, place').eq('org_id', orgId).eq('photo_id', photoId)
      .is('taken_down_at', null).is('taken_off_at', null),
  ]);
  if (photoRes.error || requestRes.error || liveRes.error || !photoRes.data || photoRes.data.state !== 'kept') return null;
  const hasRequest = (requestRes.data?.length ?? 0) > 0;
  const livePlaces = [...new Set((liveRes.data ?? []).map(p => p.place as PhotoPlace))];
  const teamPhoto = !!photoRes.data.team_id;
  if (!hasRequest && !(livePlaces.length > 0
      && (await photosShowingNow(orgId, livePlaces.map(place => ({ photoId, place, teamPhoto })))).has(photoId))) return null;
  return { storagePath: photoRes.data.storage_path as string };
}

// ── Step 1: tell the club (and, with the urgent tick, take it off in the same breath) ──────────────────────────────────

const cleanReason = (v: unknown): string | null => {
  const s = typeof v === 'string' ? v.trim() : '';
  return s.length >= 1 && s.length <= REASON_MAX ? s : null;
};

export type TellResult = { ok: true; requestId: string; facts: StaffPhotoFacts; takenOff: boolean; deadline: string } | StaffRefusal;

export async function tellClub(orgId: string, actor: StaffActor, input: {
  photoId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown;
}): Promise<TellResult> {
  if (!clubPhotosOn()) return refuse(404, 'Photos are not on yet.');
  const reason = cleanReason(input.reason);
  if (!reason) return refuse(400, 'Reason is required.');
  if (!isUuid(input.photoId)) return refuse(400, 'Pick the photo.');
  if (typeof input.parentWroteOn !== 'string' || !isCalendarDate(input.parentWroteOn)) return refuse(400, 'Say the day the parent wrote to us.');
  if (input.parentWroteOn > tournamentToday()) return refuse(400, 'The day the parent wrote can’t be in the future.');
  const urgent = input.urgent === true;

  const door = await staffPhotoDoor(orgId);
  const photo = door?.showing.find(p => p.photoId === input.photoId);
  if (!door || !photo) return refuse(409, 'That photo isn’t on the club’s site now. Close this window and open it again.');

  const { data: places, error: placementError } = await supabaseAdmin.from('photo_placements').select('id, place')
    .eq('org_id', orgId).eq('photo_id', photo.photoId).is('taken_down_at', null).is('taken_off_at', null);
  if (placementError) throw placementError;
  // A photo may be in several places (mig 585); the take-off clears them all. The request is pinned to its team page or
  // banner place when it has one: a post can be deleted, and a place pinned in it would go with it. (The request lasts while
  // any place of the photo is live, whichever it is pinned to: staffPhotoDoor.)
  const placement = onePlacePerPhoto(((places ?? []) as Array<{ id: string; place: PhotoPlace }>).map(p => ({ ...p, photo_id: photo.photoId })))
    .get(photo.photoId);
  if (!placement) return refuse(409, 'That photo isn’t on the club’s site now. Close this window and open it again.');

  // `urgent` stays false at the insert (the table requires a take-off for an urgent one); the take-off below sets it.
  const { data: inserted, error } = await supabaseAdmin.from('photo_staff_requests').insert({
    org_id: orgId, photo_id: photo.photoId, placement_id: placement.id as string, parent_wrote_on: input.parentWroteOn,
    told_by_email: actor.email.trim(), told_reason: reason, urgent: false,
  }).select('id, told_at').single();
  if (error) {
    if (error.code === '23505') return refuse(409, 'The club was already told about this photo.');
    throw error;
  }
  const requestId = inserted.id as string;
  const facts: StaffPhotoFacts = { photoId: photo.photoId, place: photo.place, team: photo.team, inPosts: photo.inPosts };
  const deadline = staffDeadline(inserted.told_at as string);

  if (!urgent) return { ok: true, requestId, facts, takenOff: false, deadline };
  const { data: result, error: offError } = await supabaseAdmin.rpc('photo_staff_take_off', {
    p_request_id: requestId, p_user_id: actor.userId, p_email: actor.email.trim(), p_reason: reason, p_urgent: true,
  });
  if (offError) {
    // Never half-done: a request left behind would hold step 2 shut for 10 days with the photo still up. The telling is
    // undone (only while no take-off is written on it) and staff are told, so they can try again at once.
    console.error('[club-photos-staff] the urgent take-off failed after the club was told:', offError.message);
    const { data: undone, error: undoError } = await supabaseAdmin.from('photo_staff_requests').delete()
      .eq('org_id', orgId).eq('id', requestId).is('taken_off_at', null).select('id');
    if (undoError) {
      console.error('[club-photos-staff] the telling could not be undone:', undoError.message);
      return refuse(500, 'The club was told, but the photo is still on the site, and you can’t take it off from this window for 10 days. Don’t wait: ask the club to take it down now, or have it removed directly.');
    }
    if (undone?.length) return refuse(500, 'The photo is still on the site and the club was not told. Try again.');
    // Nothing to undo: the take-off is written, so it did happen.
    return { ok: true, requestId, facts, takenOff: true, deadline };
  }
  return { ok: true, requestId, facts, takenOff: result === 'taken_off', deadline };
}

// ── Step 2: take it off (after the 10th day) ────────────────────────────────────────────────────────────────────────────

export type TakeOffResult = { ok: true; facts: StaffPhotoFacts } | StaffRefusal;

export async function takeOff(orgId: string, actor: StaffActor, input: { requestId?: unknown; reason?: unknown }): Promise<TakeOffResult> {
  if (!clubPhotosOn()) return refuse(404, 'Photos are not on yet.');
  const reason = cleanReason(input.reason);
  if (!reason) return refuse(400, 'Reason is required.');
  if (!isUuid(input.requestId)) return refuse(404, 'That request is gone. Close this window and open it again.');
  const door = await staffPhotoDoor(orgId);
  const request = door?.requests.find(r => r.id === input.requestId);
  if (!request) return refuse(404, 'That request is gone. Close this window and open it again.');
  if (request.state === 'club_acted') return refuse(409, 'The photo is already off the site. Nothing to take off.');
  if (request.state === 'taken_off') return refuse(409, 'That photo is already taken off.');
  if (request.state === 'waiting') return refuse(409, `You can take it off after ${formatStoredDate(request.deadline, { withYear: false })}, 10 days after the club was told.`);

  const { data, error } = await supabaseAdmin.rpc('photo_staff_take_off', {
    p_request_id: request.id, p_user_id: actor.userId, p_email: actor.email.trim(), p_reason: reason, p_urgent: false,
  });
  if (error) throw error;
  if (data === 'already_off') return refuse(409, 'The photo is already off the site. Nothing to take off.');
  if (data !== 'taken_off') return refuse(404, 'That request is gone. Close this window and open it again.');
  return { ok: true, facts: { photoId: request.photoId, place: request.place, team: request.team, inPosts: request.inPosts } };
}

// ── Put it back ────────────────────────────────────────────────────────────────────────────────────────────────────────

export type PutBackResult = { ok: true; facts: StaffPhotoFacts } | StaffRefusal;

/**
 * Staff undo a take-off. Refused for a photo the club deleted or that is no longer kept, and for a place another photo holds
 * now (putting this one back would push that photo off the club's site, a choice that belongs to the club).
 */
export async function putBack(orgId: string, actor: StaffActor, input: { requestId?: unknown; reason?: unknown }): Promise<PutBackResult> {
  if (!clubPhotosOn()) return refuse(404, 'Photos are not on yet.');
  const reason = cleanReason(input.reason);
  if (!reason) return refuse(400, 'Reason is required.');
  if (!isUuid(input.requestId)) return refuse(404, 'That request is gone. Close this window and open it again.');

  const { data: row, error } = await supabaseAdmin.from('photo_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).eq('id', input.requestId).maybeSingle();
  if (error) throw error;
  const request = row as RequestRow | null;
  if (!request || !request.taken_off_at || request.put_back_at) return refuse(404, 'That take-off is gone, or already put back. Close this window and open it again.');

  const [photoRes, placementRes] = await Promise.all([
    supabaseAdmin.from('photos').select('id, team_id, program_year_id, state').eq('org_id', orgId).eq('id', request.photo_id).maybeSingle(),
    supabaseAdmin.from('photo_placements').select('id, place, team_id, program_year_id').eq('org_id', orgId).eq('id', request.placement_id).maybeSingle(),
  ]);
  if (photoRes.error) throw photoRes.error;
  if (placementRes.error) throw placementRes.error;
  const photo = photoRes.data;
  const placement = placementRes.data;
  if (!photo || photo.state !== 'kept' || !placement) return refuse(409, 'The club deleted this photo, so it can’t go back on the site.');

  if (placement.place !== 'news') {
    // The slot's holder: another live placement on the same place (the banner, or this team and season).
    let holder = supabaseAdmin.from('photo_placements').select('id').eq('org_id', orgId).eq('place', placement.place)
      .neq('photo_id', request.photo_id).is('taken_down_at', null).is('taken_off_at', null);
    if (placement.place === 'team_page') holder = holder.eq('team_id', placement.team_id as string).eq('program_year_id', placement.program_year_id as string);
    const { data: held, error: heldError } = await holder.limit(1);
    if (heldError) throw heldError;
    if ((held?.length ?? 0) > 0) return refuse(409, 'Another photo is in that place now. The club has to choose between them, so this one can’t be put back.');

    const { data: placed, error: placeError } = await supabaseAdmin.rpc('photo_place', {
      p_org_id: orgId, p_photo_id: request.photo_id, p_user_id: actor.userId, p_staff: true,
    });
    if (placeError) throw placeError;
    // No answer or name reaches this door: only that the photo is held.
    if (placed === 'held') return refuse(409, 'This photo is held right now, so it can’t go back on the site. Nothing was changed.');
    if (placed === 'past') return refuse(409, 'No page shows this photo’s team and season now, so it can’t go back on the site. Nothing was changed.');
    if (placed !== 'placed') return refuse(409, 'The photo is no longer kept by the club, so it can’t go back on the site.');
  }
  // Our take-off took it out of every News post too (mig 585): it goes back into each post still up or a draft, through the
  // one door. A photo that was only in posts must go back into at least one of them.
  const intoPosts = await staffPutBackIntoPosts(orgId, request.photo_id, request.taken_off_at, actor.userId);
  // A photo back in an up post changes what the public News shows: the cached read must not hold the post's old (photo-less)
  // name check for its minute.
  if (intoPosts > 0) forgetClubNews(orgId);
  if (placement.place === 'news' && intoPosts === 0) {
    return refuse(409, 'The News post this photo was in is down, deleted, or full, or the photo is held, so it can’t go back. Nothing was changed.');
  }

  const { error: writeError } = await supabaseAdmin.from('photo_staff_requests')
    .update({ put_back_at: new Date().toISOString(), put_back_by_email: actor.email.trim(), put_back_reason: reason })
    .eq('id', request.id).is('put_back_at', null);
  if (writeError) console.error('[club-photos-staff] a put-back could not be recorded on its request:', writeError.message);
  // The photo's own team names it (a News place carries none).
  const teamId = (photo.team_id as string | null) ?? null;
  const teams = await photoTeamNames(orgId, [teamId]);
  return { ok: true, facts: { photoId: request.photo_id, place: placement.place as PhotoPlace, team: teamId ? teams.get(teamId) ?? null : null, inPosts: intoPosts > 0 } };
}
