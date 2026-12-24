import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { orgDayKey, orgTimeZone } from './timezone';
import { isUuid } from './utils';
import {
  forgetClubNews, readNewsCore, readNewsSettings, saveNewsSettings, winPictureFacts,
  type NewsCore, type NewsPostRow, type NewsSettings,
} from './club-news-server';
import {
  deletePost, orderPostPhotos, photoGameOf, photosSentFromGames, placePhotoInPost, postPhotos, postPhotosToReturn, postPhotosShowing, putPostBack, reopenPost,
  takePhotoOutOfPost, takePostDown, type NewsPhotoPlaced,
} from './club-photos-news';
import { names, newsPickStates, type NewsPickState } from './club-photos-club';
import {
  NEWS_DETAILS_MAX, NEWS_HEADLINE_MAX, NEWS_OWN_LINE_MAX, NEWS_PHOTOS_MAX, cleanNewsLink, inReadyWindow,
  instagramPostOf,
} from './club-news-rules';
import { nameCheck, type NameHitOf } from './club-name-check';
import { NEWS_CLUB_WORDS as W, NEWS_INSTAGRAM_VERSION, NEWS_OWN_POST_VERSION, clubPhotoCount, takenDownWhy } from './club-news-words';
import { instagramNotices } from './club-news-instagram-server';
import { readClubSiteHolds } from './club-site-holds';
import { linkRecords, type InstagramStaffNotice, type LinkRecordRow } from './club-news-instagram';
import type { WinPictureRead } from './win-picture';
import type { Organization } from './types';

/**
 * CLUB NEWS, THE CLUB'S SIDE (Club Website Stage 4, Session 4B; the drawing's tabs 6–8). Public site › News: Ready to post,
 * On the site, Drafts and taken down, Posts the site writes; the post window, Post this win, and every write behind them.
 *
 * Who: the routes let in owners, admins and the News and Photos holder (the photo shelf's own door, `clubPhotoRoute`); only
 * owners and admins save the three switches (N16). This module does not know who asks, except what the name check may say.
 *
 * ⚠ Reads are UNCACHED (`readNewsCore`): a write here must show at once. Every write forgets the club's cached public News
 *   (`forgetClubNews`), so a taken-down post leaves the public pages at once.
 * ⚠ THE NAME CHECK runs at every save that puts words up, over every typed field — a club post's headline and details, a
 *   win's own line. ⚖ It ASKS ONCE, it never refuses, with or without photos (owner ruling 2026-12-02, replacing N13's "refused
 *   with photos"): a club's own words are the club's; we warn, we do not police them. With photos the question says so in
 *   stronger words (`photos`, the count). Put it back asks it again (a roster can gain a name). Nothing
 *   automatic re-checks: a post the club confirmed is never taken down or hidden for a name. What WE promise is only what our own logic writes (an automatic post, a photo's description and file name).
 *   The question names the player only to a seat that can already read that roster (/legal, carry-in 6): a rep roster is read
 *   by every News writer through Photos; a house league one only by a seat that opens house league. Otherwise it says only
 *   that the post names a player on the roster.
 */

// ── The page ──────────────────────────────────────────────────────────────────────────────────────────────────────

export interface DeskRow {
  id: string;
  kind: NewsPostRow['kind'];
  title: string;
  /** The small line: "4 photos, 1 held back", "Changes with every sign-up", "Draft", why it came down. */
  sub: string | null;
  /** The Posted column's day (YYYY-MM-DD): when it went up, was last saved, or came down. */
  day: string;
  /** A person, or "Automatic". */
  by: string;
  /** Our staff told the club a parent asked for a name to come out of this post (Phase D, Session 3): the last of the club's ten
   *  days, a day key. Only on a post that is up; the row says "A name to take out by …". Never why, never who asked. */
  told: string | null;
}
export interface DeskReady { eventId: string; teamId: string; day: string; headline: string; line: string | null; sent: number }
export interface NewsDesk {
  settings: NewsSettings;
  ready: DeskReady[];
  onSite: DeskRow[];
  down: DeskRow[];
  /** Our staff's step for the club's Instagram posts (call 9): told ones the club has not acted on, and switched-off ones (the
   *  window names those to a new post that pastes the same link, MUST 14). `headline`: the news post's, when it still has one. */
  instagram: (InstagramStaffNotice & { headline: string | null })[];
}

const ddmm = (iso: string | null | undefined, fallback: string): string => (iso ? orgDayKey(iso) : fallback);

/** Why a win came down by itself, from its game now. */
function autoWhy(row: NewsPostRow, core: NewsCore): string {
  const g = core.games.find(x => x.id === row.source_event_id);
  return takenDownWhy({
    reason: row.taken_down_reason === 'not_public' ? 'not_public' : 'not_a_win',
    cancelled: g?.status === 'cancelled', scrimmage: g?.is_scrimmage === true, copied: !!g?.source_tournament_game_id,
    teamScore: g?.team_score ?? null, opponentScore: g?.opponent_score ?? null,
  });
}

export async function readNewsDesk(org: Organization, today: string): Promise<NewsDesk> {
  const core = await readNewsCore(org, today);
  const up = new Set(core.posts.map(p => p.id));
  const photoPostIds = core.rows.filter(r => (r.kind === 'club' || r.kind === 'win') && up.has(r.id)).map(r => r.id);
  const [placed, showing, sent, people, instagram, holds] = await Promise.all([
    postPhotos(org.id, photoPostIds),
    postPhotosShowing(org.id, photoPostIds),
    photosSentFromGames(org.id, core.ready.map(r => r.eventId)),
    names(org.id, core.rows.flatMap(r => [r.posted_by, r.created_by, r.edited_by, r.taken_down_by])),
    instagramNotices(org.id),
    readClubSiteHolds(org.id),
  ]);
  const person = (id: string | null): string => (id ? people[id] ?? '' : '');

  const onSite: DeskRow[] = [];
  const down: DeskRow[] = [];
  for (const r of core.rows) {
    const title = core.titles[r.id]?.headline;
    if (!title) continue; // its fact is gone (a tryout closed, a division's sign-ups closed, a game deleted): nothing to name
    if (r.state === 'on_site') {
      if (!up.has(r.id)) continue; // up in the record, but nothing true to show (it comes back by itself, or never)
      const total = placed.get(r.id)?.length ?? 0;
      const sub = r.kind === 'tryouts' ? W.tryoutsSub : r.kind === 'spots' ? W.spotsSub
        : total > 0 ? clubPhotoCount(total, total - (showing.get(r.id)?.length ?? 0)) : null;
      onSite.push({ id: r.id, kind: r.kind, title, sub, day: ddmm(r.posted_at ?? r.first_seen_at, today), by: r.posted_by ? person(r.posted_by) : W.automatic, told: holds.toldPosts.get(r.id) ?? null });
    } else if (r.state === 'draft') {
      down.push({ id: r.id, kind: r.kind, title, sub: W.draft, day: ddmm(r.edited_at ?? r.created_at, today), by: person(r.edited_by ?? r.created_by), told: null });
    } else {
      const reason = r.taken_down_reason;
      // A skipped win stays listed while it can still go back to Ready to post (14 days); after that it is noise.
      if (reason === 'skipped') {
        const g = core.games.find(x => x.id === r.source_event_id);
        if (!g || !inReadyWindow(orgDayKey(g.starts_at), today)) continue;
      }
      // A club take-down with nobody's name on it came from the retired name re-check (before 2026-12-02): "Automatic". Our
      // staff's take-down (mig 623) names nobody too, and is never "Automatic" (Phase D's guard).
      const nobody = reason === 'club' && !r.taken_down_by;
      const sub = reason === 'skipped' ? W.skipped : reason === 'club' ? W.takenDownByClub : reason === 'staff' ? W.takenDownByStaff : autoWhy(r, core);
      const by = reason === 'staff' ? W.byFieldLogicHQ
        : reason === 'not_a_win' || reason === 'not_public' || nobody ? W.automatic : person(r.taken_down_by);
      down.push({ id: r.id, kind: r.kind, title, sub, day: ddmm(r.taken_down_at, today), by, told: null });
    }
  }
  const newest = (a: DeskRow, b: DeskRow) => (a.day === b.day ? a.id.localeCompare(b.id) : b.day.localeCompare(a.day));
  return {
    settings: core.settings,
    ready: core.ready.map(w => ({ ...w, sent: sent.get(w.eventId) ?? 0 })).sort((a, b) => b.day.localeCompare(a.day)),
    onSite: onSite.sort(newest),
    down: down.sort(newest),
    instagram: instagram.map(n => ({ ...n, headline: n.postId ? core.titles[n.postId]?.headline ?? null : null })),
  };
}


// ── One post's window ──────────────────────────────────────────────────────────────────────────────────────────────

export interface DeskPhoto { id: string; state: NewsPickState; waiting: number; /** On the site now (a post that is up). */ showing: boolean }
export interface DeskPost {
  id: string;
  kind: NewsPostRow['kind'];
  state: NewsPostRow['state'];
  headline: string;
  line: string | null;
  details: string | null;
  ownLine: string | null;
  link: string | null;
  ownPost: boolean;
  /** The second box ("Nobody in this post has said no…"), an Instagram link only (mig 601). */
  nobodySaidNo: boolean;
  /** Our staff's step for this post's Instagram post: told (with the last day of the 10) or switched off (sticky, MUST 14). */
  instagramStaff: InstagramStaffNotice | null;
  photos: DeskPhoto[];
  /** The game a win is from (its photos are offered first). */
  eventId: string | null;
  since: { on: string; by: string | null } | null;
  /** Who pressed "Post it anyway" on the latest save that named a rostered player, and the day. Never the player's name; only
   *  the club's window reads it (session 4C close). Null when no save has named one. */
  namesConfirmed: { on: string; by: string | null } | null;
  /** A post that came down: why (null when the club took it down or skipped it). */
  why: string | null;
  canPutBack: boolean;
  /** Our staff hold it (mig 623): no Put it back and no Post; the club may still edit or delete it (D1). */
  held: boolean;
  /** Our staff's step for this post, as the club reads it (Phase D, Session 3): told (the ten days run; `deadline` is their last day)
   *  while it is still up, or down (we took it off; its words stay the club's to edit, never to put back up). Never why or who. */
  staff: { state: 'told'; deadline: string } | { state: 'down' } | null;
  /** A club post the club took down: Edit it reopens it as a draft (owner 2026-12-02, Q-C; mig 587). */
  canReopen: boolean;
  canDelete: boolean;
  /** A win's picture (Stage 9, Session 9D): its facts while the site says it and our staff don't hold it, else why not. Null
   *  for any other kind. The route turns it into the picture's words. */
  pictureRead: WinPictureRead | null;
}

/** A post as its window shows it. Null when it is not this club's (or its fact is gone). */
export async function readDeskPost(org: Organization, today: string, postId: string): Promise<DeskPost | null> {
  if (!isUuid(postId)) return null;
  const core = await readNewsCore(org, today);
  const row = core.rows.find(r => r.id === postId);
  const title = row ? core.titles[row.id] : undefined;
  if (!row || !title) return null;
  // The confirm record is read here only (never in the cached core the public pages share): it is the club's, never public.
  const { data: confirmRow, error: confirmError } = await supabaseAdmin.from('news_posts')
    .select('names_player_confirmed_by, names_player_confirmed_at, link_own_post_version, link_nobody_said_no_at, link_nobody_said_no_version')
    .eq('org_id', org.id).eq('id', row.id).maybeSingle();
  if (confirmError) throw confirmError;
  const ig = instagramPostOf(row.link_url);
  // A box shows ticked only when it was ticked under the words the window shows now (/review 2026-12-04): a post saved before
  // the Instagram build (the Facebook-era words on its tick) opens unticked, so an unrelated edit never re-attests it silently.
  const ownWords = ig ? NEWS_INSTAGRAM_VERSION : NEWS_OWN_POST_VERSION;
  const ownPost = !!row.link_own_post_at && confirmRow?.link_own_post_version === ownWords;
  const nobodySaidNo = !!ig && !!confirmRow?.link_nobody_said_no_at && confirmRow?.link_nobody_said_no_version === NEWS_INSTAGRAM_VERSION;
  const confirmedAt: string | null = confirmRow?.names_player_confirmed_at ?? null;
  const confirmedBy: string | null = confirmRow?.names_player_confirmed_by ?? null;
  const [placed, showing, people, notices, holds] = await Promise.all([
    postPhotos(org.id, [row.id]),
    postPhotosShowing(org.id, [row.id]),
    names(org.id, [row.posted_by, row.created_by, row.edited_by, row.taken_down_by, confirmedBy]),
    ig ? instagramNotices(org.id) : Promise.resolve<InstagramStaffNotice[]>([]),
    readClubSiteHolds(org.id),
  ]);
  // Our staff hold it (mig 623; from the moment the club was told): nothing here brings it back up.
  const held = holds.posts.has(row.id) || row.taken_down_reason === 'staff';
  const instagramStaff = ig ? notices.find(n => n.code === ig.code) ?? null : null;
  const list = placed.get(row.id) ?? [];
  const shown = new Set((showing.get(row.id) ?? []).map(p => p.photoId));
  const states = await newsPickStates(org.id, list.map(p => p.photoId));
  const name = (id: string | null) => (id ? people[id] ?? null : null);
  const since = row.state === 'on_site'
    ? { on: ddmm(row.posted_at, today), by: name(row.posted_by) }
    : row.state === 'draft' ? { on: ddmm(row.edited_at ?? row.created_at, today), by: name(row.edited_by ?? row.created_by) }
    : { on: ddmm(row.taken_down_at, today), by: name(row.taken_down_by) };
  const game = core.games.find(g => g.id === row.source_event_id);
  const auto = row.taken_down_reason === 'not_a_win' || row.taken_down_reason === 'not_public';
  return {
    id: row.id, kind: row.kind, state: row.state, headline: title.headline, line: title.line,
    details: row.details, ownLine: row.own_line, link: row.link_url, ownPost, nobodySaidNo, instagramStaff,
    photos: list.map(p => ({ id: p.photoId, state: states.get(p.photoId)?.state ?? 'refused', waiting: states.get(p.photoId)?.waiting ?? 0, showing: shown.has(p.photoId) })),
    eventId: row.source_event_id, since,
    // A draft shows no such line: its words may have been edited since, and the next Post re-checks them and rewrites the record.
    namesConfirmed: confirmedAt && row.state !== 'draft' ? { on: ddmm(confirmedAt, today), by: name(confirmedBy) } : null,
    why: row.state === 'taken_down' && auto ? autoWhy(row, core) : null,
    // A skipped win goes back to Ready while under 14 days old; a win taken down by the club goes back only while it is a win.
    canPutBack: !held && row.state === 'taken_down' && (row.taken_down_reason === 'skipped'
      ? !!game && inReadyWindow(orgDayKey(game.starts_at), today)
      : row.taken_down_reason === 'club'),
    held,
    staff: row.taken_down_reason === 'staff' && row.state === 'taken_down' ? { state: 'down' }
      : row.state === 'on_site' && holds.toldPosts.has(row.id) ? { state: 'told', deadline: holds.toldPosts.get(row.id)! } : null,
    canReopen: row.kind === 'club' && row.state === 'taken_down' && row.taken_down_reason === 'club',
    canDelete: row.kind === 'club' && row.state !== 'on_site',
    pictureRead: row.kind !== 'win' ? null : held ? { refused: 'held' } : pictureOf(winPictureFacts(core, row.source_event_id, row.id, orgTimeZone(org))),
  };
}

const pictureOf = (facts: ReturnType<typeof winPictureFacts>): WinPictureRead => (facts ? { facts } : { refused: 'notSaid' });

/** What Post this win shows for a waiting win: the site's words, and the game. Null when it is not waiting (posted, skipped,
 *  older than 14 days, or no longer a win). */
export async function readReadyWin(org: Organization, today: string, eventId: string) {
  const core = await readNewsCore(org, today);
  const ready = core.ready.find(w => w.eventId === eventId);
  return ready ? { ...ready, pictureRead: pictureOf(winPictureFacts(core, ready.eventId, null, orgTimeZone(org))) } : null;
}

/** The photo window's "In a News post" (w16): Post this win when the photo came from a game waiting in Ready to post, else
 *  Write a post. */
export async function startWithPhoto(org: Organization, today: string, photoId: string): Promise<{ kind: 'win'; eventId: string } | { kind: 'write' }> {
  const eventId = await photoGameOf(org.id, photoId);
  if (eventId && (await readReadyWin(org, today, eventId))) return { kind: 'win', eventId };
  return { kind: 'write' };
}

// ── The name check, at save ──────────────────────────────────────────────────────────────────────────────────────

export type NamedField = 'headline' | 'details' | 'own_line';
/** A rostered name in the words: the field it is in, and the player and roster only when the seat may know them. The check
 *  itself is the one engine News shares with the trophy case (lib/club-name-check.ts). */
export type NameHit = NameHitOf<NamedField>;

/** The name rule at one save: asked once, never refused (owner ruling 2026-12-02). `allowName` is the club's "Post it
 *  anyway"; `photos` lets the question say how many photos the name sits beside. `confirm` is true only when the words really
 *  name a rostered player AND the club said "Post it anyway": the roster is read even then, so a confirm is never recorded
 *  against a name that is not there (session 4C close, /legal's SHOULD: who confirmed, and when). */
async function nameGate(
  orgId: string, fields: Partial<Record<NamedField, string | null>>, photoCount: number, allowName: unknown, seesLeague: boolean,
): Promise<Extract<DeskRefusal, { code: 'name_ask' }> | { ok: true; confirm: boolean }> {
  const hit = await nameCheck(orgId, fields, seesLeague);
  if (!hit) return { ok: true, confirm: false };
  if (allowName === true) return { ok: true, confirm: true };
  return { ok: false, code: 'name_ask', hit, photos: photoCount };
}

/** The post's record of that confirm: who and when on a real confirm, both cleared by a checked save that no longer names a
 *  player (the line says "Names a player", so it must not outlive the name). Never holds the player's name. */
const confirmRecord = (confirm: boolean, userId: string, now: string): { names_player_confirmed_by: string | null; names_player_confirmed_at: string | null } =>
  (confirm ? { names_player_confirmed_by: userId, names_player_confirmed_at: now } : { names_player_confirmed_by: null, names_player_confirmed_at: null });

// ── Writes ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type DeskRefusal =
  | { ok: false; code: 'name_ask'; hit: NameHit; photos: number }
  | { ok: false; code: 'link' | 'headline' | 'too_long' | 'gone' | 'not_a_win' | 'told' | 'held' };
export type DeskSaved = { ok: true; postId: string; state: NewsPostRow['state']; photos: Partial<Record<NewsPhotoPlaced, number>> };

const clean = (v: unknown, max: number): string | null | 'too_long' => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s === '') return null;
  return s.length > max ? 'too_long' : s;
};
const photoList = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter(isUuid))].slice(0, NEWS_PHOTOS_MAX) : []);

/** Make a post's live photos exactly `want`, in that order: out what is not wanted, in what is new, then the order. */
async function syncPhotos(orgId: string, postId: string, userId: string, want: readonly string[]): Promise<Partial<Record<NewsPhotoPlaced, number>>> {
  const have = (await postPhotos(orgId, [postId])).get(postId)?.map(p => p.photoId) ?? [];
  for (const id of have) if (!want.includes(id)) await takePhotoOutOfPost(orgId, postId, id, userId);
  const tally: Partial<Record<NewsPhotoPlaced, number>> = {};
  for (const [i, id] of want.entries()) {
    if (have.includes(id)) continue;
    const r = await placePhotoInPost(orgId, postId, id, userId, i + 1);
    tally[r] = (tally[r] ?? 0) + 1;
  }
  await orderPostPhotos(orgId, postId, want);
  return tally;
}

/**
 * Write a club post, or change one (N10, N13, N14, N15). `action`: 'draft' saves without posting (a new post or a draft);
 * 'post' puts a draft or a new post up; 'save' changes a post that is up. A rostered name is asked once, with or without
 * photos (`allowName` is the club's "Post it anyway"); a draft is never asked.
 */
export async function saveClubPost(org: Organization, userId: string, input: {
  postId?: unknown; action: 'draft' | 'post' | 'save'; headline?: unknown; details?: unknown; link?: unknown; ownPost?: unknown;
  nobodySaidNo?: unknown; photoIds?: unknown; allowName?: unknown;
}, seesLeague: boolean): Promise<DeskSaved | DeskRefusal> {
  const headline = clean(input.headline, NEWS_HEADLINE_MAX);
  const details = clean(input.details, NEWS_DETAILS_MAX);
  if (headline === 'too_long' || details === 'too_long') return { ok: false, code: 'too_long' };
  if (!headline) return { ok: false, code: 'headline' };
  const rawLink = typeof input.link === 'string' ? input.link.trim() : '';
  const link = rawLink ? cleanNewsLink(rawLink) : null;
  if (link && !link.ok) return { ok: false, code: 'link' };
  const photoIds = photoList(input.photoIds);

  let existing: NewsPostRow | null = null;
  if (input.postId !== undefined) {
    if (!isUuid(input.postId)) return { ok: false, code: 'gone' };
    const { data, error } = await supabaseAdmin.from('news_posts')
      .select('id, kind, state, taken_down_reason, posted_at, link_url, link_own_post_at, link_own_post_version, link_nobody_said_no_at, link_nobody_said_no_version')
      .eq('org_id', org.id).eq('id', input.postId).maybeSingle();
    if (error) throw error;
    existing = data as NewsPostRow | null;
    // A post our staff took down stays the club's to edit (D1): its words only, saved where it is, never put back up by the club.
    const staffDown = !!existing && existing.state === 'taken_down' && existing.taken_down_reason === 'staff';
    if (!existing || existing.kind !== 'club' || (existing.state === 'taken_down' && !staffDown)) return { ok: false, code: 'gone' };
    if (staffDown) {
      if (input.action !== 'save') return { ok: false, code: 'held' };
      // The words are checked for a rostered name as for any save that could go up: our staff may put the post back later with
      // no check of their own, so the club is asked now and the record is kept (asked once, never refused).
      const savedAt = new Date().toISOString();
      const gate = await nameGate(org.id, { headline, details }, 0, input.allowName, seesLeague);
      if (!gate.ok) return gate;
      const downRecord = confirmRecord(gate.confirm, userId, savedAt);
      const { data: written, error: wordsError } = await supabaseAdmin.from('news_posts')
        .update({ headline, details, edited_by: userId, edited_at: savedAt, ...downRecord })
        .eq('org_id', org.id).eq('id', existing.id).eq('state', 'taken_down').eq('taken_down_reason', 'staff').select('id');
      if (wordsError) throw wordsError;
      // Our staff put it back between the read and the write: nothing was saved, and the club is not told it was.
      if (!written?.length) return { ok: false, code: 'gone' };
      forgetClubNews(org.id);
      return { ok: true, postId: existing.id, state: 'taken_down', photos: {} };
    }
    if (input.action === 'save' && existing.state !== 'on_site') return { ok: false, code: 'gone' };
    if (input.action !== 'save' && existing.state !== 'draft') return { ok: false, code: 'gone' };
    // A draft our staff hold (reopened from the club's own take-down after the club was told) never goes up by the club's hand;
    // its words can still be saved as a draft (D1). The database refuses it too (mig 623).
    if (input.action === 'post' && (await readClubSiteHolds(org.id)).posts.has(existing.id)) return { ok: false, code: 'held' };
  } else if (input.action === 'save') return { ok: false, code: 'gone' };

  // The name check, every save that puts words up, every typed field (headline and details); photos counted for the wording.
  const goingUp = input.action !== 'draft';
  const now = new Date().toISOString();
  let confirmed = {};
  if (goingUp) {
    const gate = await nameGate(org.id, { headline, details }, photoIds.length, input.allowName, seesLeague);
    if (!gate.ok) return gate;
    confirmed = confirmRecord(gate.confirm, userId, now);
  }

  const words = {
    headline, details, link_url: link?.ok ? link.url : null,
    ...linkRecords(link, input.ownPost === true, input.nobodySaidNo === true, existing as LinkRecordRow | null, now),
    ...confirmed, // a draft save is never checked, so it leaves the record as it was
  };
  let postId: string;
  if (!existing) {
    // A new post goes in as a draft first, so its photos are in place before it is up.
    const { data, error } = await supabaseAdmin.from('news_posts')
      .insert({ org_id: org.id, kind: 'club', state: 'draft', created_by: userId, ...words }).select('id').single();
    if (error) throw error;
    postId = data.id as string;
  } else {
    postId = existing.id;
    // Who changed it and when, kept for the club (N10; never a public "edited" mark).
    const { error } = await supabaseAdmin.from('news_posts').update({ ...words, edited_by: userId, edited_at: now }).eq('org_id', org.id).eq('id', postId);
    if (error) throw error;
  }
  const photos = await syncPhotos(org.id, postId, userId, photoIds);
  let state: NewsPostRow['state'] = existing?.state ?? 'draft';
  if (input.action === 'post') {
    // A draft reopened from a take-down (Q-C) keeps the day it first went up and who put it up (mig 585's rule).
    const up = existing?.posted_at ? { state: 'on_site' } : { state: 'on_site', posted_by: userId, posted_at: now };
    const { error } = await supabaseAdmin.from('news_posts').update(up)
      .eq('org_id', org.id).eq('id', postId).eq('state', 'draft');
    if (error) throw error;
    state = 'on_site';
  }
  forgetClubNews(org.id);
  return { ok: true, postId, state, photos };
}

/** Post this win (N6, N9): the site's headline, an optional line of the club's own (the name check), photos. */
export async function postWin(org: Organization, today: string, userId: string, input: {
  eventId?: unknown; ownLine?: unknown; photoIds?: unknown; allowName?: unknown;
}, seesLeague: boolean): Promise<DeskSaved | DeskRefusal> {
  if (!isUuid(input.eventId)) return { ok: false, code: 'gone' };
  const ownLine = clean(input.ownLine, NEWS_OWN_LINE_MAX);
  if (ownLine === 'too_long') return { ok: false, code: 'too_long' };
  const photoIds = photoList(input.photoIds);
  if (!(await readReadyWin(org, today, input.eventId))) return { ok: false, code: 'not_a_win' };
  const now = new Date().toISOString();
  const gate = await nameGate(org.id, { own_line: ownLine }, photoIds.length, input.allowName, seesLeague);
  if (!gate.ok) return gate;
  const { data, error } = await supabaseAdmin.from('news_posts').insert({
    org_id: org.id, kind: 'win', state: 'on_site', source_event_id: input.eventId, own_line: ownLine,
    created_by: userId, posted_by: userId, posted_at: now, ...confirmRecord(gate.confirm, userId, now),
  }).select('id').single();
  if (error) {
    // The database refuses a game that stopped being a win between the read and the insert, or a second post for one game.
    if (error.code === '23505' || /news_win|not a win/i.test(error.message)) return { ok: false, code: 'not_a_win' };
    throw error;
  }
  const postId = data.id as string;
  const photos = await syncPhotos(org.id, postId, userId, photoIds);
  forgetClubNews(org.id);
  return { ok: true, postId, state: 'on_site', photos };
}

/** A posted win's own line and photos, changed (the site's headline never is). */
export async function saveWin(org: Organization, userId: string, input: {
  postId?: unknown; ownLine?: unknown; photoIds?: unknown; allowName?: unknown;
}, seesLeague: boolean): Promise<DeskSaved | DeskRefusal> {
  if (!isUuid(input.postId)) return { ok: false, code: 'gone' };
  const ownLine = clean(input.ownLine, NEWS_OWN_LINE_MAX);
  if (ownLine === 'too_long') return { ok: false, code: 'too_long' };
  const photoIds = photoList(input.photoIds);
  const now = new Date().toISOString();
  // A win our staff took down: the site's headline can't be reworded, but the club's own line can be CLEARED while we hold it.
  const { data: was, error: wasError } = await supabaseAdmin.from('news_posts').select('state, taken_down_reason')
    .eq('org_id', org.id).eq('id', input.postId).eq('kind', 'win').maybeSingle();
  if (wasError) throw wasError;
  if (was?.state === 'taken_down' && was.taken_down_reason === 'staff') {
    if (ownLine) return { ok: false, code: 'held' };
    const { data: cleared, error: clearError } = await supabaseAdmin.from('news_posts').update({ own_line: null, edited_by: userId, edited_at: now })
      .eq('org_id', org.id).eq('id', input.postId).eq('kind', 'win').eq('state', 'taken_down').eq('taken_down_reason', 'staff').select('id');
    if (clearError) throw clearError;
    if (!cleared?.length) return { ok: false, code: 'gone' };
    forgetClubNews(org.id);
    return { ok: true, postId: input.postId, state: 'taken_down', photos: {} };
  }
  const gate = await nameGate(org.id, { own_line: ownLine }, photoIds.length, input.allowName, seesLeague);
  if (!gate.ok) return gate;
  const { data, error } = await supabaseAdmin.from('news_posts').update({ own_line: ownLine, edited_by: userId, edited_at: now, ...confirmRecord(gate.confirm, userId, now) })
    .eq('org_id', org.id).eq('id', input.postId).eq('kind', 'win').eq('state', 'on_site').select('id');
  if (error) throw error;
  if (!data?.length) return { ok: false, code: 'gone' };
  const photos = await syncPhotos(org.id, input.postId, userId, photoIds);
  forgetClubNews(org.id);
  return { ok: true, postId: input.postId, state: 'on_site', photos };
}

/** Skip this win (w13): to Drafts and taken down as "Skipped"; Put it back returns it to Ready while under 14 days old. */
export async function skipWin(org: Organization, today: string, userId: string, eventId: unknown): Promise<{ ok: true } | DeskRefusal> {
  if (!isUuid(eventId) || !(await readReadyWin(org, today, eventId))) return { ok: false, code: 'gone' };
  const now = new Date().toISOString();
  const { error } = await supabaseAdmin.from('news_posts').insert({
    org_id: org.id, kind: 'win', state: 'taken_down', taken_down_reason: 'skipped', source_event_id: eventId,
    created_by: userId, taken_down_by: userId, taken_down_at: now,
  });
  if (error) {
    if (error.code === '23505') return { ok: false, code: 'gone' };
    throw error;
  }
  forgetClubNews(org.id);
  return { ok: true };
}

/** Take it down (one press, no question; w15, w20): any post that is up, automatic ones included. */
export async function takeDeskPostDown(org: Organization, userId: string, postId: unknown): Promise<{ ok: true } | DeskRefusal> {
  if (!isUuid(postId)) return { ok: false, code: 'gone' };
  const r = await takePostDown(org.id, postId, userId);
  if (r !== 'taken_down') return { ok: false, code: 'gone' };
  forgetClubNews(org.id);
  return { ok: true };
}

/** Put it back: up again (its photos as the No and take-down rules left them), or a skipped win back to Ready to post. Its
 *  words get the same name question as Post (the 2026-12-02 policies: "asked to confirm before the post goes up"; a roster
 *  can gain a name after the first confirm); a skipped win goes to Ready, not up, so it is not asked. */
export async function putDeskPostBack(
  org: Organization, today: string, userId: string, postId: unknown, allowName: unknown, seesLeague: boolean,
): Promise<{ ok: true; to: 'site' | 'ready' } | DeskRefusal> {
  if (!isUuid(postId)) return { ok: false, code: 'gone' };
  let confirm: boolean | null = null; // null: no name check ran (a skipped win goes to Ready), so the record is left alone
  const { data: row, error } = await supabaseAdmin.from('news_posts')
    .select('kind, state, taken_down_reason, source_event_id, headline, details, own_line').eq('org_id', org.id).eq('id', postId).maybeSingle();
  if (error) throw error;
  if (!row) return { ok: false, code: 'gone' };
  // Our staff hold it (mig 623): asked before the name question, and the database answers 'held' too.
  if (row.taken_down_reason === 'staff' || (await readClubSiteHolds(org.id)).posts.has(postId)) return { ok: false, code: 'held' };
  // A skipped win goes back to Ready only while its game is inside the 14 days: the screen hides the button, and the server
  // holds the same line (a stale window must not delete the skip, which would let "Post every win by itself" post it).
  if (row.state === 'taken_down' && row.taken_down_reason === 'skipped') {
    const { data: game, error: gameError } = await supabaseAdmin.from('rep_team_events').select('starts_at')
      .eq('org_id', org.id).eq('id', row.source_event_id ?? '').maybeSingle();
    if (gameError) throw gameError;
    if (!game || !inReadyWindow(orgDayKey(game.starts_at as string), today)) return { ok: false, code: 'gone' };
  } else if (row.state === 'taken_down' && (row.kind === 'club' || row.kind === 'win')) {
    const gate = await nameGate(org.id, { headline: row.headline, details: row.details, own_line: row.own_line },
      await postPhotosToReturn(org.id, postId), allowName, seesLeague);
    if (!gate.ok) return gate;
    confirm = gate.confirm;
  }
  // The record is written BEFORE the post goes up, while it is still down: a failed write then leaves a post that is not up (the
  // club presses Put it back again), never one that is up with no record, and nothing public is stale (/review 2026-12-02).
  // If Put it back is then refused (no longer a win), the record stays: it is a true note that the club confirmed these words.
  if (confirm !== null) {
    const { error: recordError } = await supabaseAdmin.from('news_posts').update(confirmRecord(confirm, userId, new Date().toISOString()))
      .eq('org_id', org.id).eq('id', postId).eq('state', 'taken_down');
    if (recordError) throw recordError;
  }
  const r = await putPostBack(org.id, postId, userId);
  if (r === 'held') return { ok: false, code: 'held' };
  if (r === 'not_a_win') return { ok: false, code: 'not_a_win' };
  if (r === 'gone') return { ok: false, code: 'gone' };
  forgetClubNews(org.id);
  return { ok: true, to: r === 'ready' ? 'ready' : 'site' };
}

/**
 * Edit it, on a club post the club took down (owner 2026-12-02, Q-C): it reopens as a draft with the photos that came off with it
 * (mig 587). Nothing shows in public until the club presses Post; the day it first went up is kept.
 */
export async function reopenDeskPost(org: Organization, userId: string, postId: unknown): Promise<{ ok: true } | DeskRefusal> {
  if (!isUuid(postId)) return { ok: false, code: 'gone' };
  if ((await reopenPost(org.id, postId, userId)) !== 'draft') return { ok: false, code: 'gone' };
  return { ok: true };
}

/** Delete it (w19): a club post that is a draft or down, never its photos; refused while our staff act on a photo in it. */
export async function deleteDeskPost(org: Organization, postId: unknown): Promise<{ ok: true } | DeskRefusal> {
  if (!isUuid(postId)) return { ok: false, code: 'gone' };
  const r = await deletePost(org.id, postId);
  if (r === 'told') return { ok: false, code: 'told' };
  if (r !== 'deleted') return { ok: false, code: 'gone' };
  forgetClubNews(org.id);
  return { ok: true };
}

/** Posts the site writes (N16: the route lets only owners and admins here). */
export async function saveDeskSettings(org: Organization, userId: string, next: { tryoutsOn?: unknown; spotsOn?: unknown; winsAutoOn?: unknown }): Promise<NewsSettings> {
  const had = await readNewsSettings(org.id);
  const pick = (v: unknown, was: boolean) => (typeof v === 'boolean' ? v : was);
  await saveNewsSettings(org.id, userId, {
    tryoutsOn: pick(next.tryoutsOn, had.tryoutsOn), spotsOn: pick(next.spotsOn, had.spotsOn), winsAutoOn: pick(next.winsAutoOn, had.winsAutoOn),
  });
  forgetClubNews(org.id);
  return readNewsSettings(org.id);
}

