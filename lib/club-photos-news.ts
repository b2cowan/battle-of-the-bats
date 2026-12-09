import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { photosShowingNow } from './club-photos';
import { NEWS_PHOTOS_MAX } from './club-news-rules';
import { fetchAllIn } from './supabase-paging';
import { isUuid } from './utils';

/**
 * CLUB NEWS, THE PHOTO HALF (Club Website Stage 4, Session 4A; mig 585). A post's photos are `photo_placements` rows with
 * place = 'news', so Stage 3's one photo rule and every take-down it has (a recorded No, a coach's take-off, our staff's
 * take-off, the club's take-down, the 12-month clock) decide each post photo. This module is the only reader of a post's
 * places (the photo guard test keeps the photo tables inside lib/club-photo*.ts) and the only caller of the post doors that
 * move photos (mig 585: news_photo_place, news_post_take_down, news_post_put_back, news_post_delete).
 *
 * ⚠ Showing is asked of the rule every time (`photosShowingNow`, both halves): never a stored flag, never a count kept
 *   anywhere. "4 photos" is the photos showing NOW; a held photo is never counted publicly (/legal).
 * ⚠ Nothing here reads an answer, a name or a reason.
 */

/** One live photo of a post, in the post's order. `teamId` (null for a no-team photo) decides the club's half of the rule (S2). */
export interface PostPhoto { photoId: string; position: number; teamId: string | null }

/** Which of these posts are on the site now (a draft's or a taken-down post's place never counts): the one reading of "up". */
export async function postsUp(orgId: string, postIds: readonly string[]): Promise<Set<string>> {
  if (postIds.length === 0) return new Set();
  const rows = await fetchAllIn<{ id: string }>(postIds, (ids, from, to) => supabaseAdmin.from('news_posts').select('id')
    .eq('org_id', orgId).in('id', ids).eq('state', 'on_site').order('id').range(from, to));
  return new Set(rows.map(p => p.id));
}

/** Every post's live photos (any post state: a draft's too, which the rule never serves), in order. */
export async function postPhotos(orgId: string, postIds: readonly string[]): Promise<Map<string, PostPhoto[]>> {
  const out = new Map<string, PostPhoto[]>();
  const ids = [...new Set(postIds)].filter(isUuid);
  if (ids.length === 0) return out;
  // Chunked and paged (an .in() list is part of the request's address, an answer carries 1,000 rows at most): a club with
  // many wins must not fail the whole News read. Paged by id, then put in the post's order.
  const rows = await fetchAllIn<{ photo_id: string; post_id: string; position: number; chosen_at: string; photos: { team_id: string | null } }>(
    ids, (chunk, from, to) => supabaseAdmin.from('photo_placements')
      .select('photo_id, post_id, position, chosen_at, photos!inner(team_id)')
      .eq('org_id', orgId).eq('place', 'news').in('post_id', chunk)
      .is('taken_down_at', null).is('taken_off_at', null).order('id').range(from, to));
  rows.sort((a, b) => a.position - b.position || a.chosen_at.localeCompare(b.chosen_at));
  for (const row of rows) {
    const list = out.get(row.post_id) ?? [];
    list.push({ photoId: row.photo_id, position: row.position, teamId: row.photos?.team_id ?? null });
    out.set(row.post_id, list);
  }
  return out;
}

/**
 * Which of each post's photos show NOW (both halves of the one rule), in the post's order. A post that is not on the site
 * shows none (the rule's data half refuses a draft's or a taken-down post's place). The public pages, the "4 photos" caption
 * and a team page's "holds that team's photos" (N18) read this, never `postPhotos`.
 */
export async function postPhotosShowing(orgId: string, postIds: readonly string[]): Promise<Map<string, PostPhoto[]>> {
  const all = await postPhotos(orgId, postIds);
  const placed = [...all.values()].flat();
  const showing = await photosShowingNow(orgId, placed.map(p => ({ photoId: p.photoId, place: 'news' as const, teamPhoto: !!p.teamId })));
  return new Map([...all].map(([postId, list]) => [postId, list.filter(p => showing.has(p.photoId))]));
}

/**
 * The photo window's "In 2 News posts" (Session 4B): for each photo, the posts it is live in that are up or a draft, with
 * their ids (a door to each). A taken-down post's places are already down, so it is never listed.
 */
export async function newsPostsHolding(orgId: string, photoIds: readonly string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  const ids = [...new Set(photoIds)].filter(isUuid);
  if (ids.length === 0) return out;
  const rows = await fetchAllIn<{ photo_id: string; post_id: string }>(ids, (chunk, from, to) => supabaseAdmin
    .from('photo_placements').select('photo_id, post_id')
    .eq('org_id', orgId).eq('place', 'news').in('photo_id', chunk)
    .is('taken_down_at', null).is('taken_off_at', null).order('id').range(from, to));
  for (const row of rows) {
    const list = out.get(row.photo_id);
    if (list) list.push(row.post_id); else out.set(row.photo_id, [row.post_id]);
  }
  return out;
}

/** Ready to post's "3 photos sent from this game" (w2): each game's photos the club holds or still has to look at. */
export async function photosSentFromGames(orgId: string, eventIds: readonly string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const ids = [...new Set(eventIds)].filter(isUuid);
  if (ids.length === 0) return out;
  const rows = await fetchAllIn<{ rep_team_event_id: string }>(ids, (chunk, from, to) => supabaseAdmin.from('photos')
    .select('rep_team_event_id').eq('org_id', orgId).in('rep_team_event_id', chunk).in('state', ['waiting', 'kept']).order('id').range(from, to));
  for (const r of rows) out.set(r.rep_team_event_id, (out.get(r.rep_team_event_id) ?? 0) + 1);
  return out;
}

/** The game a photo was sent from, if any (the photo window's "In a News post" opens Post this win for a win's photo). */
export async function photoGameOf(orgId: string, photoId: string): Promise<string | null> {
  if (!isUuid(photoId)) return null;
  const { data, error } = await supabaseAdmin.from('photos').select('rep_team_event_id').eq('org_id', orgId).eq('id', photoId).maybeSingle();
  if (error) throw error;
  return (data?.rep_team_event_id as string | null) ?? null;
}

// ── The doors (mig 585). Each first checks the post is this club's: the database functions take a post id alone. ──────

async function postIsTheClubs(orgId: string, postId: string): Promise<boolean> {
  if (!isUuid(postId)) return false;
  const { data, error } = await supabaseAdmin.from('news_posts').select('id').eq('id', postId).eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return !!data;
}

/** How many photos came down WITH this post (Put it back brings them up again): the name question's "next to 3 photos". */
export async function postPhotosToReturn(orgId: string, postId: string): Promise<number> {
  if (!(await postIsTheClubs(orgId, postId))) return 0;
  const { count, error } = await supabaseAdmin.from('photo_placements').select('id', { count: 'exact', head: true })
    .eq('org_id', orgId).eq('post_id', postId).eq('place', 'news').eq('taken_down_source', 'post').is('taken_off_at', null);
  if (error) throw error;
  return count ?? 0;
}

export type NewsPhotoPlaced = 'placed' | 'gone' | 'already' | 'told' | 'held' | 'full';

/**
 * Put one of the club's kept photos into one of its posts, at a position (1–6). The database refuses ('told') a photo our
 * staff told the club about, ('held') one a recorded No holds or that counts a removed player, and ('full') a seventh. A
 * BLANK answer is not a refusal (N12): the photo goes in and shows on a Yes.
 */
export async function placePhotoInPost(orgId: string, postId: string, photoId: string, userId: string, position: number): Promise<NewsPhotoPlaced> {
  if (!isUuid(photoId) || !(await postIsTheClubs(orgId, postId))) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('news_photo_place', {
    p_post_id: postId, p_photo_id: photoId, p_user_id: userId, p_position: position, p_staff: false,
  });
  if (error) throw error;
  return data === 'placed' || data === 'already' || data === 'told' || data === 'held' || data === 'full' ? data : 'gone';
}

/** Take one photo out of a post (the club's edit, N10): that place only, as the club's; the photo stays in Photos. */
export async function takePhotoOutOfPost(orgId: string, postId: string, photoId: string, userId: string): Promise<boolean> {
  if (!isUuid(photoId) || !(await postIsTheClubs(orgId, postId))) return false;
  const { data, error } = await supabaseAdmin.from('photo_placements')
    .update({ taken_down_at: new Date().toISOString(), taken_down_source: 'club', taken_down_by: userId })
    .eq('org_id', orgId).eq('post_id', postId).eq('photo_id', photoId).eq('place', 'news')
    .is('taken_down_at', null).is('taken_off_at', null).select('id');
  if (error) throw error;
  return (data?.length ?? 0) > 0;
}

/** Reorder a post's live photos: positions 1… in the order given (a reorder is an update, never a take-down). */
export async function orderPostPhotos(orgId: string, postId: string, photoIds: readonly string[]): Promise<void> {
  if (!(await postIsTheClubs(orgId, postId))) return;
  for (const [i, photoId] of photoIds.slice(0, NEWS_PHOTOS_MAX).entries()) {
    if (!isUuid(photoId)) continue;
    const { error } = await supabaseAdmin.from('photo_placements').update({ position: i + 1 })
      .eq('org_id', orgId).eq('post_id', postId).eq('photo_id', photoId).eq('place', 'news')
      .is('taken_down_at', null).is('taken_off_at', null);
    if (error) throw error;
  }
}

/** The club's Take it down (N10, one press): the post and its photos come down together. (A row with no person on it came
 *  from the name re-check retired 2026-12-02.) */
export async function takePostDown(orgId: string, postId: string, userId: string): Promise<'taken_down' | 'gone'> {
  if (!(await postIsTheClubs(orgId, postId))) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('news_post_take_down', { p_post_id: postId, p_reason: 'club', p_user_id: userId });
  if (error) throw error;
  return data === 'taken_down' ? 'taken_down' : 'gone';
}

/** Put it back: up again with the photos that came down with it; a skipped win back to Ready to post. 'held': our staff hold
 *  it (mig 623), and only they put it back. */
export async function putPostBack(orgId: string, postId: string, userId: string): Promise<'put_back' | 'ready' | 'not_a_win' | 'held' | 'gone'> {
  if (!(await postIsTheClubs(orgId, postId))) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('news_post_put_back', { p_post_id: postId, p_user_id: userId });
  if (error) throw error;
  return data === 'put_back' || data === 'ready' || data === 'not_a_win' || data === 'held' ? data : 'gone';
}

/** Reopen a club post the club took down as a draft, with the photos that came off with it (mig 587, owner 2026-12-02 Q-C). */
export async function reopenPost(orgId: string, postId: string, userId: string): Promise<'draft' | 'gone'> {
  if (!(await postIsTheClubs(orgId, postId))) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('news_post_reopen', { p_post_id: postId, p_user_id: userId });
  if (error) throw error;
  return data === 'draft' ? 'draft' : 'gone';
}

/** Delete a club post that is a draft or down (w19): never its photos; refused while our staff act on a photo in it. */
export async function deletePost(orgId: string, postId: string): Promise<'deleted' | 'told' | 'gone'> {
  if (!(await postIsTheClubs(orgId, postId))) return 'gone';
  const { data, error } = await supabaseAdmin.rpc('news_post_delete', { p_post_id: postId });
  if (error) throw error;
  return data === 'deleted' || data === 'told' ? data : 'gone';
}
