import 'server-only';
import { cache } from 'react';
import { supabaseAdmin } from './supabase-admin';
import { effectiveOrgFactsForId } from './entitlement-grants';
import { hasModuleEntitlement } from './module-entitlements';
import { clubPublicContact } from './club-email-context';
import { usableContactEmail } from './email-club-identity';
import { getOrgPublicSiteContent } from './db';
import { clubPhotosOn } from './club-photos-switch';
import { isPreviewRow } from './preview-org';
import { isPublicClubSiteOpen } from './public-club-access';
import { resaveImage, type ResavedImage } from './org-image-resave';
import { PHOTO_EDGE, type CoachPhotoEventKind } from './club-photo-words';
import { isUuid } from './utils';

/**
 * THE ONE PHOTO RULE, the server half (Club Website Stage 3, Session 3B). A photo shows only when BOTH halves pass:
 *
 *  · the data half, the SQL function `photo_may_show` (mig 559): kept, placed live, not taken down, not taken off by a coach,
 *    every counted subject's effective answer is Yes (a blank counts as No, a removed player's NULL subject holds);
 *  · this half, `orgMayShowPhotos`: the photo switch is on (lib/club-photos-switch.ts), the club is not a test or preview
 *    club, its site is Online and not cancelled (`isPublicClubSiteOpen`, the pages' own rule: an Offline site's photo address
 *    must not answer either — found preparing walk §595), its public site has a contact email (D2: the parent's take-down line under every team photo quotes it — a club
 *    that shows no families' email shows no photos), its plan carries `module_public_site` (S1) and, for a team photo,
 *    `module_rep_teams` (S2).
 *
 * Computed at read time on every request; there is no stored "showable" flag. The photo route and every page that embeds a
 * photo call `photoToServe` / `photoShowingOn` and nothing else (`tests/unit/club-photos-guard.test.ts`).
 *
 * ⚠ This module never reads an answer, a player's name or a reason. It says only yes or no, so a coach's screen may use it to
 *   draw "Held" without learning why. The answers live in `lib/club-photo-answers.ts`, which no coach route imports.
 */

/** The private bucket (mig 559). Path `{org_id}/{photo_id}.jpg`. Never public, never a signed link. */
export const CLUB_PHOTO_BUCKET = 'club-photos';

/** One large web size: the only copy kept (no original, no thumbnails). Banner-wide on a large screen. */
export const PHOTO_BOX = { maxWidth: PHOTO_EDGE, maxHeight: PHOTO_EDGE } as const;

/** S3: photos a club may keep, on every plan. Full refuses new photos and never removes one (S4). */
export const PHOTOS_PER_CLUB = 2000;

/** Where a photo shows: its team's page, the home's banner, or (Stage 4, mig 585) a News post — team and no-team photos alike. */
export type PhotoPlace = 'team_page' | 'banner' | 'news';

export const photoStoragePath = (orgId: string, photoId: string): string => `${orgId}/${photoId}.jpg`;

/**
 * A photo may sit in several places at once: its team page or the banner, and any number of News posts (mig 585). A screen
 * that names a PHOTO (our staff's door, the club's To look at, a staff request) wants one row per photo: its team page or
 * banner place when it has one among `rows`, else a News place. The ONE home of that preference (Session 4B carry-in 9).
 */
export function onePlacePerPhoto<P extends { photo_id: string; place: PhotoPlace }>(rows: Iterable<P>): Map<string, P> {
  const out = new Map<string, P>();
  for (const p of rows) {
    const had = out.get(p.photo_id);
    if (!had || (had.place === 'news' && p.place !== 'news')) out.set(p.photo_id, p);
  }
  return out;
}

/**
 * The club's side of the rule, read once per club per render (React `cache`: a page showing several photos pays for it
 * once; a route handler has no render, so each request reads afresh). Three independent reads, side by side: the plan and
 * billing state the door sees (grants included), the test and preview marks with the site's switch, the public contact email.
 * Any failed read is a no.
 */
const clubSide = cache(async (orgId: string): Promise<{ publicSite: boolean; repTeams: boolean }> => {
  const closed = { publicSite: false, repTeams: false };
  const [facts, flags, contact] = await Promise.all([
    effectiveOrgFactsForId(orgId).catch(() => null),
    supabaseAdmin.from('organizations').select('is_test_organization, is_preview, is_public').eq('id', orgId).maybeSingle(),
    clubPublicContact(orgId),
  ]);
  if (!facts || flags.error || !flags.data || contact === null) return closed;
  if (flags.data.is_test_organization === true || isPreviewRow(flags.data)) return closed;
  // The pages' own reading: a missing switch is Online (lib/server-organizations.ts), and "cancelled" is what the plan door
  // says now (a billing grant keeps a club open), as the pages read it.
  if (!isPublicClubSiteOpen({ isPublic: (flags.data.is_public as boolean | null) ?? true, subscriptionStatus: facts.subscriptionStatus })) return closed;
  const publicSite = hasModuleEntitlement(facts, 'module_public_site');
  return { publicSite, repTeams: publicSite && hasModuleEntitlement(facts, 'module_rep_teams') };
});

/**
 * The server half of the rule, for one club and one kind of place: a team page needs rep teams, the banner the public site.
 * A News post is asked as the kind of photo it holds (S2; N20): a TEAM photo in a post needs rep teams as it does on its team
 * page, a no-team photo the public site — `photosShowingNow` maps it, so this takes the two page places only.
 */
export async function orgMayShowPhotos(orgId: string, place: Exclude<PhotoPlace, 'news'>): Promise<boolean> {
  if (!clubPhotosOn()) return false;
  const side = await clubSide(orgId);
  return place === 'team_page' ? side.repTeams : side.publicSite;
}

/**
 * Is the family's photo question asked at this club (Session 3C)? The families' email the question's change lines name when
 * it is, else null: the switch is on, the plan carries the photo shelf (S1, `module_public_site`), and the club's public
 * site shows a families' email — a family is never asked for an answer it has no way to change (R3: a rep family changes
 * it by writing to that address; the saved line on Your sign-up names it). Unlike `orgMayShowPhotos`, a test club is asked:
 * asking shows nothing, and the build is tried on one. The form's page and the route that writes the answer both ask this.
 */
export async function photoQuestionContact(orgId: string): Promise<string | null> {
  try {
    return await readPhotoQuestionContact(orgId);
  } catch (e) {
    console.error('[club-photos] whether the photo question is asked could not be read (read as not asked):', e instanceof Error ? e.message : String(e));
    return null;
  }
}

/** The same answer, throwing on a failed read: for a caller to whom "not asked" would mean "no mark needed" (a camp's roster). */
export async function readPhotoQuestionContact(orgId: string): Promise<string | null> {
  if (!clubPhotosOn()) return null;
  const [facts, site] = await Promise.all([effectiveOrgFactsForId(orgId), getOrgPublicSiteContent(orgId)]);
  const contact = usableContactEmail(site?.contactEmail);
  return facts && contact && hasModuleEntitlement(facts, 'module_public_site') ? contact : null;
}

/** The data half, through the SQL function. A failed read is a no. */
async function photoMayShowData(photoId: string, place: PhotoPlace): Promise<boolean> {
  const { data, error } = await supabaseAdmin.rpc('photo_may_show', { p_photo_id: photoId, p_place: place });
  if (error) {
    console.error('[club-photos] photo_may_show failed (read as not showing):', error.message);
    return false;
  }
  return data === true;
}

/**
 * The photo route's question: may this photo be served now? The storage path when it may, else null. The place is the
 * photo's own shape (a team photo shows on a team page, a no-team photo is the banner; the database holds that shape), and
 * then (Stage 4) a News post when it has no such place showing — a post on the site, never a draft's.
 */
export async function photoToServe(photoId: string): Promise<{ storagePath: string } | null> {
  if (!isUuid(photoId) || !clubPhotosOn()) return null;
  const { data: photo, error } = await supabaseAdmin
    .from('photos')
    .select('org_id, team_id, storage_path')
    .eq('id', photoId)
    .maybeSingle();
  if (error || !photo) return null;
  const teamPhoto = !!photo.team_id;
  const place = teamPhoto ? 'team_page' as const : 'banner' as const;
  // The two halves need nothing from each other: ask them side by side. The club's half is the same for the photo's own place
  // and a post (a team photo needs rep teams either way, a no-team photo the public site), so it is asked once.
  const [clubOk, dataOk] = await Promise.all([orgMayShowPhotos(photo.org_id as string, place), photoMayShowData(photoId, place)]);
  if (!clubOk) return null;
  if (dataOk || (await photoMayShowData(photoId, 'news'))) return { storagePath: photo.storage_path as string };
  return null;
}

/**
 * A page's question: which photo shows on this place now? The photo's id, or null (the page then shows no photo — never an
 * empty frame). A team page passes the team and the season it is showing.
 */
export async function photoShowingOn(
  orgId: string,
  where: { place: 'banner' } | { place: 'team_page'; teamId: string; programYearId: string },
): Promise<string | null> {
  let query = supabaseAdmin
    .from('photo_placements')
    .select('photo_id')
    .eq('org_id', orgId)
    .eq('place', where.place)
    .is('taken_down_at', null)
    .is('taken_off_at', null);
  if (where.place === 'team_page') query = query.eq('team_id', where.teamId).eq('program_year_id', where.programYearId);
  // The placement first: most clubs have none here, and then the page pays for nothing else.
  const { data, error } = await query.maybeSingle();
  if (error || !data) return null;
  const photoId = data.photo_id as string;
  const [clubOk, dataOk] = await Promise.all([orgMayShowPhotos(orgId, where.place), photoMayShowData(photoId, where.place)]);
  return clubOk && dataOk ? photoId : null;
}

/**
 * A sender's question (Session 3D): of these placed photos, which show now? The ids that pass both halves. Yes or no only — the
 * coach's one cause-free "Held" is every placed photo NOT in the answer, whatever the reason (Q5; the /ux review: on a
 * two-player photo any cause names the family).
 */
export async function photosShowingNow(
  orgId: string,
  placed: ReadonlyArray<{ photoId: string; place: PhotoPlace; /** A News place: is it a team photo (S2)? */ teamPhoto?: boolean }>,
): Promise<Set<string>> {
  const showing = new Set<string>();
  if (placed.length === 0) return showing;
  // The club's half depends only on whether the photo is a team photo where it shows (team page, or a team photo in a post).
  const isTeam = (p: (typeof placed)[number]) => p.place === 'team_page' || (p.place === 'news' && p.teamPhoto === true);
  const kinds = [...new Set(placed.map(isTeam))];
  const clubOk = new Map(await Promise.all(kinds.map(async team =>
    [team, await orgMayShowPhotos(orgId, team ? 'team_page' : 'banner')] as const)));
  // The data half takes only the photo and the place, so a photo in several posts (or twice in a list) is asked once.
  const asked = new Map<string, Promise<boolean>>();
  const dataOk = (p: (typeof placed)[number]) => {
    const key = `${p.photoId}|${p.place}`;
    if (!asked.has(key)) asked.set(key, photoMayShowData(p.photoId, p.place));
    return asked.get(key)!;
  };
  const answers = await Promise.all(placed.map(async p => (clubOk.get(isTeam(p)) && (await dataOk(p)) ? p.photoId : null)));
  for (const id of answers) if (id) showing.add(id);
  return showing;
}

/** Remove a stored file whose `photos` row was never written (see `savePhotoFile`). */
export async function discardPhotoFile(storagePath: string): Promise<void> {
  const { error } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).remove([storagePath]);
  if (error) console.error('[club-photos] an unsaved photo file could not be removed:', error.message);
}

/** The address a page embeds. The route checks the rule again on every request. */
export const photoSrc = (photoId: string): string => `/api/public/club-photos/${photoId}`;

/** The private bucket read, for the photo route only (after `photoToServe` passed). */
export async function readPhotoBytes(storagePath: string): Promise<ArrayBuffer | null> {
  const { data, error } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).download(storagePath);
  if (error || !data) {
    // A kept photo whose file can't be read is a fault worth seeing; the visitor still gets the one not-found. No path, no name.
    console.error('[club-photos] a photo file could not be read:', error?.message ?? 'no data');
    return null;
  }
  return data.arrayBuffer();
}

/** A small copy of a photo for a grid or a thumbnail (480 on its long side), made from the stored one as it is served and
 *  never kept: a season of photos shows without pulling each full web-size file. Null when it can't be made. */
export async function photoPreviewBytes(stored: ArrayBuffer | null): Promise<ArrayBuffer | null> {
  if (!stored) return null;
  const small = await resaveImage(stored, { maxWidth: 480, maxHeight: 480, format: 'jpeg' });
  return small.ok ? new Uint8Array(small.bytes).buffer : null;
}

/** How many photos the club keeps now (S3: removed ones are gone; every other state counts toward 2,000). Throws on a
 *  failed read. */
export async function countKeptPhotos(orgId: string): Promise<number> {
  const { count, error } = await supabaseAdmin.from('photos').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).neq('state', 'removed');
  if (error) throw error;
  return count ?? 0;
}

/** Team names by id, for the photo screens' headings. */
export async function photoTeamNames(orgId: string, teamIds: Iterable<string | null>): Promise<Map<string, string>> {
  const ids = [...new Set([...teamIds].filter((t): t is string => !!t))];
  if (ids.length === 0) return new Map();
  const { data, error } = await supabaseAdmin.from('rep_teams').select('id, name').eq('org_id', orgId).in('id', ids);
  if (error) throw error;
  return new Map((data ?? []).map(t => [t.id as string, (t.name as string) || 'Team']));
}

/** What a stored photo was filed under. */
export const photoEventKind = (p: { rep_team_event_id: string | null; tournament_registration_id: string | null }): CoachPhotoEventKind =>
  (p.rep_team_event_id ? 'game' : p.tournament_registration_id ? 'tournament' : 'none');

/**
 * Store a picture: re-saved through the one helper (no location data, no original kept, one large web-size JPEG), uploaded
 * with a zero cache time so no layer keeps a copy. The caller then writes the `photos` row with the same id; from then on
 * the row's delete trigger queues the file. ⚠ Until the row exists nothing does: if the row's insert fails, the caller
 * calls `discardPhotoFile`, and a retry uses a NEW id (the upload never overwrites).
 */
export async function savePhotoFile(
  orgId: string,
  photoId: string,
  input: ArrayBuffer | Uint8Array,
): Promise<{ ok: true; storagePath: string; width: number; height: number } | { ok: false; reason: Extract<ResavedImage, { ok: false }>['reason'] | 'upload_failed' }> {
  const saved = await resaveImage(input, { ...PHOTO_BOX, format: 'jpeg', acceptHeic: true });
  if (!saved.ok) return saved;
  const storagePath = photoStoragePath(orgId, photoId);
  const { error } = await supabaseAdmin.storage.from(CLUB_PHOTO_BUCKET).upload(storagePath, saved.bytes, {
    contentType: 'image/jpeg',
    cacheControl: '0',
    upsert: false,
  });
  if (error) {
    console.error('[club-photos] upload failed:', error.message);
    return { ok: false, reason: 'upload_failed' };
  }
  return { ok: true, storagePath, width: saved.width, height: saved.height };
}
