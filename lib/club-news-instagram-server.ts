import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { staffDeadline, staffTakeOffOpen } from './club-photo-staff-clock';
import { instagramPostOf } from './club-news-rules';
import { forgetClubNews } from './club-news-server';
import { NEWS_INSTAGRAM_VERSION } from './club-news-words';
import type { InstagramRecord, InstagramStaffNotice } from './club-news-instagram';
import { fetchAll } from './supabase-paging';
import { isCalendarDate, tournamentToday } from './timezone';
import { openRequestOf as sharedOpenRequestOf, reasonOf, SAY_WHY, type StaffEmailActor, type StaffFail } from './club-staff-takedown';
import { isUuid } from './utils';

/**
 * A CLUB'S OWN INSTAGRAM POST SHOWN IN PLACE — THE SERVER HALF (Stage 4 add-on; the pure decision is `lib/club-news-instagram.ts`).
 *
 *  · `readInstagramRecord`: the post page's FRESH read of one post's two boxes and our staff's switch-off (MUST 12: decided at
 *    render from the stored record; never the cached News core, which the cards and the home read and which therefore never
 *    carries anything of the embed — MUST 6).
 *  · Our staff's 10-day step (owner call 9; /legal addendum (b), MUST 14), the photo take-down's shape (`lib/club-photos-staff.ts`):
 *      Step 1  TELL THE CLUB: a notice on its News tab and in the post's window (no email to anyone, as photos).
 *      Step 2  SWITCH IT OFF: only after the 10th day (the photo clock), or at once with the urgent tick at step 1.
 *      Switch it back on: our staff only, on a recorded reason. STICKY: keyed by the club and the Instagram post's CODE, so
 *              re-ticking, editing, re-saving, or deleting the news post and pasting the same link again changes nothing.
 *    Nothing is sent to Meta to do any of it; nothing comes off Instagram.
 * ⚠ NEVER KEPT: the parent's name or email. The reason says what was asked, never who.
 */

const REQUEST_COLUMNS = 'id, instagram_code, news_post_id, parent_wrote_on, told_at, told_by_email, told_reason, urgent, taken_off_at, taken_off_by_email, put_back_at';

type RequestRow = {
  id: string; instagram_code: string; news_post_id: string | null; parent_wrote_on: string; told_at: string; told_by_email: string;
  told_reason: string; urgent: boolean; taken_off_at: string | null; taken_off_by_email: string | null; put_back_at: string | null;
};

/** The club's open requests (told, or switched off and not switched back on), every one. */
async function openRequests(orgId: string): Promise<RequestRow[]> {
  return fetchAll<RequestRow>((from, to) => supabaseAdmin.from('news_instagram_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).is('put_back_at', null).order('id').range(from, to));
}

/** Is this club's Instagram post switched off by our staff? (MUST 14: by code, whichever news post carries it.) */
async function instagramSwitchedOff(orgId: string, code: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from('news_instagram_staff_requests').select('id')
    .eq('org_id', orgId).eq('instagram_code', code).not('taken_off_at', 'is', null).is('put_back_at', null).limit(1);
  if (error) throw error;
  return (data ?? []).length > 0;
}

/** One post's stored record of both boxes and whether its Instagram post is switched off. Null when the post is not this
 *  club's or carries no Instagram post. Read on every request (never cached): unticking or a switch-off shows at once. */
export async function readInstagramRecord(orgId: string, postId: string): Promise<{ record: InstagramRecord; switchedOff: boolean } | null> {
  if (!isUuid(postId)) return null;
  const { data, error } = await supabaseAdmin.from('news_posts')
    .select('link_url, link_own_post_at, link_own_post_version, link_nobody_said_no_at, link_nobody_said_no_version')
    // Up now, as the record says (the cached core that found the post may be up to a minute old; /review 2026-12-04).
    .eq('org_id', orgId).eq('id', postId).eq('kind', 'club').eq('state', 'on_site').maybeSingle();
  if (error) throw error;
  const post = instagramPostOf(data?.link_url as string | null | undefined);
  if (!data || !post) return null;
  return {
    record: {
      linkUrl: data.link_url, ownPostAt: data.link_own_post_at, ownPostVersion: data.link_own_post_version,
      nobodyAt: data.link_nobody_said_no_at, nobodyVersion: data.link_nobody_said_no_version,
    },
    switchedOff: await instagramSwitchedOff(orgId, post.code),
  };
}

// ── The club's side ────────────────────────────────────────────────────────────────────────────────────────────────


/** Every open request of the club, as the club reads it (never the reason, never who at FieldLogicHQ). A told request the club
 *  has already acted on (no up post shows that Instagram post's box now) says nothing more. */
export async function instagramNotices(orgId: string): Promise<InstagramStaffNotice[]> {
  try {
    return await readNotices(orgId);
  } catch (err) {
    // The notice is advisory: a failed read never takes the News tab or a post's window down with it (/review 2026-12-04). The
    // switch-off itself still holds: the post page reads it on its own, and fails closed to the plain link.
    console.error('[club-news-instagram] the staff notices could not be read:', err instanceof Error ? err.message : err);
    return [];
  }
}
async function readNotices(orgId: string): Promise<InstagramStaffNotice[]> {
  const open = await openRequests(orgId);
  if (open.length === 0) return [];
  // The posts are read only for a request still waiting (a switched-off one says so whatever the posts show).
  const showing = open.some(r => !r.taken_off_at)
    ? new Set((await staffInstagramDoor(orgId, undefined, open)).posts.filter(p => p.showsBox).map(p => p.code))
    : new Set<string>();
  return open.flatMap(r => (r.taken_off_at || showing.has(r.instagram_code) ? [{
    code: r.instagram_code, postId: r.news_post_id, state: r.taken_off_at ? 'switched_off' as const : 'told' as const,
    deadline: staffDeadline(r.told_at),
  }] : []));
}

// ── Our staff's door ───────────────────────────────────────────────────────────────────────────────────────────────

/** A club news post that carries an Instagram post, as staff pick it in step 1 (`showsBox`: its two boxes are ticked now). */
export interface StaffInstagramPost { postId: string; headline: string; code: string; showsBox: boolean }
/** waiting: inside the 10 days · ready: after them · club_acted: no news post of the club shows this Instagram post's box now
 *  (taken down, link out, a box unticked; it can still be switched off, which makes it stick) · switched_off: ours. */
export type StaffInstagramState = 'waiting' | 'ready' | 'club_acted' | 'switched_off';
export interface StaffInstagramRequest {
  id: string; code: string; postId: string | null; headline: string | null; state: StaffInstagramState;
  toldAt: string; toldBy: string; deadline: string; urgent: boolean; takenOffAt: string | null; takenOffBy: string | null;
}

/** The door's data: the club's up posts with an Instagram post, and its open requests. */
export async function staffInstagramDoor(orgId: string, today: string = tournamentToday(), openIn?: RequestRow[]): Promise<{ posts: StaffInstagramPost[]; requests: StaffInstagramRequest[] }> { // tz-default: platform staff takedown clock (platform admin stays Toronto)
  const [rows, open] = await Promise.all([
    fetchAll<{ id: string; headline: string | null; link_url: string | null; state: string; link_own_post_at: string | null;
      link_own_post_version: string | null; link_nobody_said_no_at: string | null; link_nobody_said_no_version: string | null }>(
      (from, to) => supabaseAdmin.from('news_posts')
        .select('id, headline, link_url, state, link_own_post_at, link_own_post_version, link_nobody_said_no_at, link_nobody_said_no_version')
        .eq('org_id', orgId).eq('kind', 'club').not('link_url', 'is', null).order('id').range(from, to)),
    openIn ?? openRequests(orgId),
  ]);
  const headlines = new Map(rows.map(r => [r.id, r.headline]));
  const posts: StaffInstagramPost[] = rows.flatMap(r => {
    const ig = r.state === 'on_site' ? instagramPostOf(r.link_url) : null;
    // Both boxes on the current words: the page's own record test (the policy switch and the families' email are the page's).
    const showsBox = !!r.link_own_post_at && r.link_own_post_version === NEWS_INSTAGRAM_VERSION
      && !!r.link_nobody_said_no_at && r.link_nobody_said_no_version === NEWS_INSTAGRAM_VERSION;
    return ig ? [{ postId: r.id, headline: r.headline ?? '', code: ig.code, showsBox }] : [];
  });
  const showing = new Set(posts.filter(p => p.showsBox).map(p => p.code));
  const requests = open.map((r): StaffInstagramRequest => {
    const deadline = staffDeadline(r.told_at);
    return {
      id: r.id, code: r.instagram_code, postId: r.news_post_id, headline: r.news_post_id ? headlines.get(r.news_post_id) ?? null : null,
      state: r.taken_off_at ? 'switched_off' : !showing.has(r.instagram_code) ? 'club_acted'
        : staffTakeOffOpen(deadline, today) ? 'ready' : 'waiting',
      toldAt: r.told_at, toldBy: r.told_by_email, deadline, urgent: r.urgent, takenOffAt: r.taken_off_at, takenOffBy: r.taken_off_by_email,
    };
  });
  return { posts, requests };
}

/**
 * Does the Access tab draw this door's link? The same answer as `staffInstagramDoor`'s `door` (a post up with an Instagram post
 * whose two boxes are ticked on the current words, or any open request), without reading headlines or building the request list:
 * the open requests are counted, and only a post that could show its box is read.
 */
export async function staffInstagramDoorProbe(orgId: string): Promise<boolean> {
  const { data: open, error } = await supabaseAdmin.from('news_instagram_staff_requests').select('id')
    .eq('org_id', orgId).is('put_back_at', null).limit(1);
  if (error) throw error;
  if (open?.length) return true;
  const rows = await fetchAll<{ id: string; link_url: string | null }>((from, to) => supabaseAdmin.from('news_posts').select('id, link_url')
    .eq('org_id', orgId).eq('kind', 'club').eq('state', 'on_site').not('link_url', 'is', null)
    .not('link_own_post_at', 'is', null).eq('link_own_post_version', NEWS_INSTAGRAM_VERSION)
    .not('link_nobody_said_no_at', 'is', null).eq('link_nobody_said_no_version', NEWS_INSTAGRAM_VERSION)
    .order('id').range(from, to));
  return rows.some(r => !!instagramPostOf(r.link_url));
}

type Actor = StaffEmailActor;
type Fail = StaffFail;
/** What the Story records: the post's id and the Instagram code; never a person. */
export interface StaffInstagramFacts { postId: string | null; code: string }

/** Step 1: tell the club (and, urgent, switch the box off at once in the same write). */
export async function tellClubInstagram(orgId: string, actor: Actor, body: { postId?: unknown; parentWroteOn?: unknown; reason?: unknown; urgent?: unknown },
  today: string = tournamentToday()): Promise<{ ok: true; facts: StaffInstagramFacts; switchedOff: boolean; deadline: string } | Fail> { // tz-default: platform staff takedown clock
  const reason = reasonOf(body.reason);
  if (!reason) return SAY_WHY;
  const wrote = typeof body.parentWroteOn === 'string' ? body.parentWroteOn : '';
  if (!isCalendarDate(wrote) || wrote > today) return { ok: false, status: 400, error: 'Pick the day the parent wrote, today or earlier.' };
  if (!isUuid(body.postId)) return { ok: false, status: 400, error: 'Pick the news post.' };
  const { data: post, error } = await supabaseAdmin.from('news_posts').select('id, link_url, state, kind')
    .eq('org_id', orgId).eq('id', body.postId).maybeSingle();
  if (error) throw error;
  const ig = post && post.kind === 'club' && post.state === 'on_site' ? instagramPostOf(post.link_url as string) : null;
  if (!post || !ig) return { ok: false, status: 409, error: 'That news post no longer shows an Instagram post. Reload the window.' };
  const urgent = body.urgent === true;
  const now = new Date().toISOString();
  const { error: insErr } = await supabaseAdmin.from('news_instagram_staff_requests').insert({
    org_id: orgId, instagram_code: ig.code, news_post_id: post.id, parent_wrote_on: wrote, told_at: now, told_by_email: actor.email,
    told_reason: reason, urgent,
    ...(urgent ? { taken_off_at: now, taken_off_by_email: actor.email, taken_off_reason: reason } : {}),
  });
  if (insErr) {
    if (insErr.code === '23505') return { ok: false, status: 409, error: 'This Instagram post already has an open request. Reload the window.' };
    throw insErr;
  }
  if (urgent) forgetClubNews(orgId);
  return { ok: true, facts: { postId: post.id as string, code: ig.code }, switchedOff: urgent, deadline: staffDeadline(now) };
}

async function requestOf(orgId: string, requestId: unknown): Promise<RequestRow | null> {
  if (!isUuid(requestId)) return null;
  const { data, error } = await supabaseAdmin.from('news_instagram_staff_requests').select(REQUEST_COLUMNS)
    .eq('org_id', orgId).eq('id', requestId).maybeSingle();
  if (error) throw error;
  return (data as RequestRow | null) ?? null;
}

/** The reason and the open request a step 2 or switch-back names (the same first four checks). */
const openRequestOf = (orgId: string, body: { requestId?: unknown; reason?: unknown }) => sharedOpenRequestOf((id) => requestOf(orgId, id), body);

/** Step 2: switch the box off, only after the 10th day. */
export async function switchInstagramOff(orgId: string, actor: Actor, body: { requestId?: unknown; reason?: unknown },
  today: string = tournamentToday()): Promise<{ ok: true; facts: StaffInstagramFacts } | Fail> { // tz-default: platform staff takedown clock
  const got = await openRequestOf(orgId, body);
  if ('ok' in got) return got;
  const { r, reason } = got;
  if (r.taken_off_at) return { ok: false, status: 409, error: 'It is already switched off.' };
  if (!staffTakeOffOpen(staffDeadline(r.told_at), today)) return { ok: false, status: 409, error: 'The club still has its 10 days.' };
  const { data: done, error } = await supabaseAdmin.from('news_instagram_staff_requests')
    .update({ taken_off_at: new Date().toISOString(), taken_off_by_email: actor.email, taken_off_reason: reason })
    .eq('org_id', orgId).eq('id', r.id).is('taken_off_at', null).is('put_back_at', null).select('id');
  if (error) throw error;
  // Two staff at once: only the one whose write landed says so (one Story row per change; /review 2026-12-04).
  if (!done?.length) return { ok: false, status: 409, error: 'It is already switched off. Reload the window.' };
  forgetClubNews(orgId);
  return { ok: true, facts: { postId: r.news_post_id, code: r.instagram_code } };
}

/** Our staff switch it back on (the family withdrew, or the post changed on Instagram): the request closes. */
export async function switchInstagramOn(orgId: string, actor: Actor, body: { requestId?: unknown; reason?: unknown }):
  Promise<{ ok: true; facts: StaffInstagramFacts } | Fail> {
  const got = await openRequestOf(orgId, body);
  if ('ok' in got) return got;
  const { r, reason } = got;
  if (!r.taken_off_at) return { ok: false, status: 409, error: 'It isn’t switched off.' };
  const { data: done, error } = await supabaseAdmin.from('news_instagram_staff_requests')
    .update({ put_back_at: new Date().toISOString(), put_back_by_email: actor.email, put_back_reason: reason })
    .eq('org_id', orgId).eq('id', r.id).not('taken_off_at', 'is', null).is('put_back_at', null).select('id');
  if (error) throw error;
  if (!done?.length) return { ok: false, status: 409, error: 'It is already switched back on. Reload the window.' };
  forgetClubNews(orgId);
  return { ok: true, facts: { postId: r.news_post_id, code: r.instagram_code } };
}
