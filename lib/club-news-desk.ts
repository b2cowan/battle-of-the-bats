import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { orgDayKey } from './timezone';
import { isUuid } from './utils';
import {
  forgetClubNews, newsRosterNames, readNewsCore, readNewsSettings, saveNewsSettings,
  type NewsCore, type NewsPostRow, type NewsSettings,
} from './club-news-server';
import {
  deletePost, orderPostPhotos, photoGameOf, photosSentFromGames, placePhotoInPost, postHasPhotosToReturn, postPhotos, postPhotosShowing, putPostBack,
  takePhotoOutOfPost, takePostDown, type NewsPhotoPlaced,
} from './club-photos-news';
import { names, newsPickStates, type NewsPickState } from './club-photos-club';
import {
  NEWS_DETAILS_MAX, NEWS_HEADLINE_MAX, NEWS_OWN_LINE_MAX, NEWS_PHOTOS_MAX, cleanNewsLink, findRosteredName, inReadyWindow,
  type NewsRosterName,
} from './club-news-rules';
import { NEWS_CLUB_WORDS as W, NEWS_OWN_POST_VERSION, clubPhotoCount, takenDownWhy } from './club-news-words';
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
 * ⚠ THE NAME CHECK (N13; /legal MUST) runs at every save over every typed field — a club post's headline and details, a win's
 *   own line — and counts every attached photo, held ones too. Its refusal names the player only to a seat that can already
 *   read that roster (/legal, carry-in 6): a rep roster is read by every News writer through Photos; a house league one only by
 *   a seat that opens house league. Otherwise it says only that the post names a player on the roster.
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
}
export interface DeskReady { eventId: string; teamId: string; day: string; headline: string; line: string | null; sent: number }
export interface NewsDesk {
  settings: NewsSettings;
  ready: DeskReady[];
  onSite: DeskRow[];
  down: DeskRow[];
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
  let core = await readNewsCore(org, today);
  // /legal carry-in 3: a post up with photos that now names a rostered player comes down first (it then lists below).
  if ((await recheckUpPosts(org, core)) > 0) core = await readNewsCore(org, today);
  const up = new Set(core.posts.map(p => p.id));
  const photoPostIds = core.rows.filter(r => (r.kind === 'club' || r.kind === 'win') && up.has(r.id)).map(r => r.id);
  const [placed, showing, sent, people] = await Promise.all([
    postPhotos(org.id, photoPostIds),
    postPhotosShowing(org.id, photoPostIds),
    photosSentFromGames(org.id, core.ready.map(r => r.eventId)),
    names(org.id, core.rows.flatMap(r => [r.posted_by, r.created_by, r.edited_by, r.taken_down_by])),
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
      onSite.push({ id: r.id, kind: r.kind, title, sub, day: ddmm(r.posted_at ?? r.first_seen_at, today), by: r.posted_by ? person(r.posted_by) : W.automatic });
    } else if (r.state === 'draft') {
      down.push({ id: r.id, kind: r.kind, title, sub: W.draft, day: ddmm(r.edited_at ?? r.created_at, today), by: person(r.edited_by ?? r.created_by) });
    } else {
      const reason = r.taken_down_reason;
      // A skipped win stays listed while it can still go back to Ready to post (14 days); after that it is noise.
      if (reason === 'skipped') {
        const g = core.games.find(x => x.id === r.source_event_id);
        if (!g || !inReadyWindow(orgDayKey(g.starts_at), today)) continue;
      }
      // A club take-down with nobody's name on it is the name re-check's (recheckUpPosts): said as such.
      const recheck = reason === 'club' && !r.taken_down_by;
      const sub = reason === 'skipped' ? W.skipped : recheck ? W.nameTakenDown : reason === 'club' ? W.takenDownByClub : autoWhy(r, core);
      const by = reason === 'not_a_win' || reason === 'not_public' || recheck ? W.automatic : person(r.taken_down_by);
      down.push({ id: r.id, kind: r.kind, title, sub, day: ddmm(r.taken_down_at, today), by });
    }
  }
  const newest = (a: DeskRow, b: DeskRow) => (a.day === b.day ? a.id.localeCompare(b.id) : b.day.localeCompare(a.day));
  return {
    settings: core.settings,
    ready: core.ready.map(w => ({ ...w, sent: sent.get(w.eventId) ?? 0 })).sort((a, b) => b.day.localeCompare(a.day)),
    onSite: onSite.sort(newest),
    down: down.sort(newest),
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
  photos: DeskPhoto[];
  /** The game a win is from (its photos are offered first). */
  eventId: string | null;
  since: { on: string; by: string | null } | null;
  /** A post that came down: why (null when the club took it down or skipped it). */
  why: string | null;
  canPutBack: boolean;
  canDelete: boolean;
}

/** A post as its window shows it. Null when it is not this club's (or its fact is gone). */
export async function readDeskPost(org: Organization, today: string, postId: string): Promise<DeskPost | null> {
  if (!isUuid(postId)) return null;
  const core = await readNewsCore(org, today);
  const row = core.rows.find(r => r.id === postId);
  const title = row ? core.titles[row.id] : undefined;
  if (!row || !title) return null;
  const [placed, showing, people] = await Promise.all([
    postPhotos(org.id, [row.id]),
    postPhotosShowing(org.id, [row.id]),
    names(org.id, [row.posted_by, row.created_by, row.edited_by, row.taken_down_by]),
  ]);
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
    details: row.details, ownLine: row.own_line, link: row.link_url, ownPost: !!row.link_own_post_at,
    photos: list.map(p => ({ id: p.photoId, state: states.get(p.photoId)?.state ?? 'refused', waiting: states.get(p.photoId)?.waiting ?? 0, showing: shown.has(p.photoId) })),
    eventId: row.source_event_id, since, why: row.state === 'taken_down' && auto ? autoWhy(row, core) : null,
    // A skipped win goes back to Ready while under 14 days old; a win taken down by the club goes back only while it is a win.
    canPutBack: row.state === 'taken_down' && (row.taken_down_reason === 'skipped'
      ? !!game && inReadyWindow(orgDayKey(game.starts_at), today)
      : row.taken_down_reason === 'club'),
    canDelete: row.kind === 'club' && row.state !== 'on_site',
  };
}

/** What Post this win shows for a waiting win: the site's words, and the game. Null when it is not waiting (posted, skipped,
 *  older than 14 days, or no longer a win). */
export async function readReadyWin(org: Organization, today: string, eventId: string) {
  const core = await readNewsCore(org, today);
  return core.ready.find(w => w.eventId === eventId) ?? null;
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
/** A rostered name in the words: the field it is in, and the player and roster only when the seat may know them. */
export interface NameHit { field: NamedField; name: string | null; team: string | null }

/** The first typed field holding a rostered player's name, or null. `seesLeague`: the seat opens house league. */
export async function nameCheck(orgId: string, fields: Partial<Record<NamedField, string | null>>, seesLeague: boolean): Promise<NameHit | null> {
  const typed = (Object.entries(fields) as Array<[NamedField, string | null | undefined]>).filter(([, v]) => !!v?.trim());
  if (typed.length === 0) return null;
  const roster = await newsRosterNames(orgId);
  for (const [field, text] of typed) {
    const hit = findRosteredName([text], roster);
    if (hit) return { field, ...nameShown(hit, seesLeague) };
  }
  return null;
}

/** A rep roster: every News writer reads it through Photos (the member window says so). A house league one: only a seat that
 *  opens house league. Anyone else learns only that a rostered name is there. */
const nameShown = (hit: NewsRosterName, seesLeague: boolean): { name: string | null; team: string | null } => {
  if ((hit.source === 'league' && !seesLeague) || hit.readable === false) return { name: null, team: null };
  const name = [hit.first, hit.last].filter(Boolean).join(' ').trim();
  return { name: name || null, team: hit.team };
};

/** The name rule at one save (N13): refused when photos go with the words, asked once when there are none (`allowName` is the
 *  club's "Post it anyway"). Null when nothing stands in the way. */
async function nameGate(
  orgId: string, fields: Partial<Record<NamedField, string | null>>, photoCount: number, allowName: unknown, seesLeague: boolean,
): Promise<Extract<DeskRefusal, { code: 'name_refused' | 'name_ask' }> | null> {
  const hit = await nameCheck(orgId, fields, seesLeague);
  if (!hit) return null;
  if (photoCount > 0) return { ok: false, code: 'name_refused', hit };
  return allowName === true ? null : { ok: false, code: 'name_ask', hit };
}

/**
 * /legal carry-in 3: a post that is up WITH photos is re-checked when the club's side reads it, so a player added to the
 * roster after posting is caught. A hit takes the post down at once (fails closed) and says so on the row.
 */
async function recheckUpPosts(org: Organization, core: NewsCore): Promise<number> {
  const withPhotos = core.rows.filter(r => r.state === 'on_site' && (r.kind === 'club' || r.kind === 'win'));
  if (withPhotos.length === 0) return 0;
  const placed = await postPhotos(org.id, withPhotos.map(r => r.id));
  const roster = await newsRosterNames(org.id);
  let n = 0;
  for (const r of withPhotos) {
    if ((placed.get(r.id)?.length ?? 0) === 0) continue;
    if (!findRosteredName([r.headline, r.details, r.own_line], roster)) continue;
    if ((await takePostDown(org.id, r.id, null)) === 'taken_down') n += 1;
  }
  if (n > 0) forgetClubNews(org.id);
  return n;
}

// ── Writes ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type DeskRefusal =
  | { ok: false; code: 'name_refused' | 'name_ask'; hit: NameHit }
  | { ok: false; code: 'link' | 'headline' | 'too_long' | 'gone' | 'not_a_win' | 'told' };
export type DeskSaved = { ok: true; postId: string; state: NewsPostRow['state']; photos: Partial<Record<NewsPhotoPlaced, number>> };

const clean = (v: unknown, max: number): string | null | 'too_long' => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (s === '') return null;
  return s.length > max ? 'too_long' : s;
};
/** The "our own post" tick's record (time and words' version): kept as it was while the same link stays ticked, so an edit never
 *  re-dates the club's attestation; stamped when the tick is newly given or the link changes. */
function ownPostRecord(
  url: string | null, ticked: boolean,
  existing: Pick<NewsPostRow, 'link_url' | 'link_own_post_at'> & { link_own_post_version?: string | null } | null, now: string,
): { link_own_post_at: string | null; link_own_post_version: string | null } {
  if (!url || !ticked) return { link_own_post_at: null, link_own_post_version: null };
  if (existing?.link_own_post_at && existing.link_url === url) {
    return { link_own_post_at: existing.link_own_post_at, link_own_post_version: existing.link_own_post_version ?? NEWS_OWN_POST_VERSION };
  }
  return { link_own_post_at: now, link_own_post_version: NEWS_OWN_POST_VERSION };
}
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
 * 'post' puts a draft or a new post up; 'save' changes a post that is up. A name with photos is refused unless it is only a
 * draft; without photos it is asked once (`allowName` is the club's "Post it anyway").
 */
export async function saveClubPost(org: Organization, userId: string, input: {
  postId?: unknown; action: 'draft' | 'post' | 'save'; headline?: unknown; details?: unknown; link?: unknown; ownPost?: unknown;
  photoIds?: unknown; allowName?: unknown;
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
    const { data, error } = await supabaseAdmin.from('news_posts').select('id, kind, state, posted_at, link_url, link_own_post_at, link_own_post_version')
      .eq('org_id', org.id).eq('id', input.postId).maybeSingle();
    if (error) throw error;
    existing = data as NewsPostRow | null;
    if (!existing || existing.kind !== 'club' || existing.state === 'taken_down') return { ok: false, code: 'gone' };
    if (input.action === 'save' && existing.state !== 'on_site') return { ok: false, code: 'gone' };
    if (input.action !== 'save' && existing.state !== 'draft') return { ok: false, code: 'gone' };
  } else if (input.action === 'save') return { ok: false, code: 'gone' };

  // The name check, every save, every typed field (headline and details), every photo counted (held ones too).
  const goingUp = input.action !== 'draft';
  if (goingUp) {
    const refusal = await nameGate(org.id, { headline, details }, photoIds.length, input.allowName, seesLeague);
    if (refusal) return refusal;
  }

  const now = new Date().toISOString();
  const words = {
    headline, details, link_url: link?.ok ? link.url : null,
    ...ownPostRecord(link?.ok ? link.url : null, input.ownPost === true, existing, now),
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
    const { error } = await supabaseAdmin.from('news_posts').update({ state: 'on_site', posted_by: userId, posted_at: now })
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
  const refusal = await nameGate(org.id, { own_line: ownLine }, photoIds.length, input.allowName, seesLeague);
  if (refusal) return refusal;
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin.from('news_posts').insert({
    org_id: org.id, kind: 'win', state: 'on_site', source_event_id: input.eventId, own_line: ownLine,
    created_by: userId, posted_by: userId, posted_at: now,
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
  const refusal = await nameGate(org.id, { own_line: ownLine }, photoIds.length, input.allowName, seesLeague);
  if (refusal) return refusal;
  const { data, error } = await supabaseAdmin.from('news_posts').update({ own_line: ownLine, edited_by: userId, edited_at: new Date().toISOString() })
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

/** Put it back: up again (its photos as the No and take-down rules left them), or a skipped win back to Ready to post. */
export async function putDeskPostBack(org: Organization, today: string, userId: string, postId: unknown): Promise<{ ok: true; to: 'site' | 'ready' } | DeskRefusal> {
  if (!isUuid(postId)) return { ok: false, code: 'gone' };
  // The name check holds a club post with photos that names a player from going back up (the roster may have changed).
  const { data: row, error } = await supabaseAdmin.from('news_posts')
    .select('kind, state, taken_down_reason, source_event_id, headline, details, own_line').eq('org_id', org.id).eq('id', postId).maybeSingle();
  if (error) throw error;
  if (!row) return { ok: false, code: 'gone' };
  // A skipped win goes back to Ready only while its game is inside the 14 days: the screen hides the button, and the server
  // holds the same line (a stale window must not delete the skip, which would let "Post every win by itself" post it).
  if (row.state === 'taken_down' && row.taken_down_reason === 'skipped') {
    const { data: game, error: gameError } = await supabaseAdmin.from('rep_team_events').select('starts_at')
      .eq('org_id', org.id).eq('id', row.source_event_id ?? '').maybeSingle();
    if (gameError) throw gameError;
    if (!game || !inReadyWindow(orgDayKey(game.starts_at as string), today)) return { ok: false, code: 'gone' };
  }
  // /legal MUST: a post that would come back WITH photos while its words name a rostered player is refused while it is still
  // down, so it is never up (a roster can gain a name after the post came down). The refusal names no one: this door is
  // anonymous (a seat that can't read every roster learns only that a name is there).
  const wordsPost = row.kind === 'club' || row.kind === 'win';
  const nameRefusal = (field: NamedField): DeskRefusal => ({ ok: false, code: 'name_refused', hit: { field, name: null, team: null } });
  if (wordsPost && row.state === 'taken_down' && row.taken_down_reason !== 'skipped' && await postHasPhotosToReturn(org.id, postId)) {
    const roster = await newsRosterNames(org.id);
    const field = (['headline', 'details', 'own_line'] as const).find(f => findRosteredName([row[f]], roster));
    if (field) return nameRefusal(field);
  }
  const r = await putPostBack(org.id, postId, userId);
  if (r === 'not_a_win') return { ok: false, code: 'not_a_win' };
  if (r === 'gone') return { ok: false, code: 'gone' };
  forgetClubNews(org.id);
  // Backstop for a roster that changed between the check above and the put-back: never left up.
  if (r === 'put_back' && wordsPost) {
    const placed = (await postPhotos(org.id, [postId])).get(postId)?.length ?? 0;
    if (placed > 0) {
      const roster = await newsRosterNames(org.id);
      const field = (['headline', 'details', 'own_line'] as const).find(f => findRosteredName([row[f]], roster));
      if (field) {
        await takePostDown(org.id, postId, userId);
        forgetClubNews(org.id);
        return nameRefusal(field);
      }
    }
  }
  return { ok: true, to: r === 'ready' ? 'ready' : 'site' };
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

