/**
 * CLUB NEWS, THE RULES (Club Website Stage 4, Session 4A; plan §7 "Stage 4 (News) — 24 asks N1–N24, RULED 2026-12-01").
 * Pure: no database, no clock of its own (every caller passes the club's today), so the unit tests prove each rule alone.
 *
 *  · the link check (N14, /legal SHOULD adopted): one https link to the club's own Instagram or Facebook post; exact hosts;
 *    the query and fragment stripped; nothing is ever fetched from Meta;
 *  · the name check (N13, /legal MUST): a rostered player's first and last name, or first name and last initial, case- and
 *    accent-insensitive, rep AND house league rosters; a best effort (the hint says so);
 *  · the win rule's app half (N7): the same test as the database's `news_win_fails` (mig 585);
 *  · the windows (N6 Ready to post 14 days, N23 the home's 60 days) and the counts (N8 Spots left at 5 or fewer);
 *  · the cuts the home (N1, N2), the News page and a team's page (N18) take from the one list.
 */
import { addCalendarDays } from './timezone';
import { tournamentHomeStatus } from './club-site-home';
import { isPublicPageEnabled } from './public-pages';
import type { Tournament } from './types';

export const NEWS_PHOTOS_MAX = 6;
export const NEWS_HEADLINE_MAX = 80;
export const NEWS_OWN_LINE_MAX = 140;
export const NEWS_DETAILS_MAX = 4000;
/** N6: a rep win waits in Ready to post for 14 days (the game's day and the 13 before today). */
export const NEWS_READY_DAYS = 14;
/** N23: the home shows posts from the last 60 days. */
export const NEWS_HOME_DAYS = 60;
/** N1: the home's News part holds three rows at most; a team's page shows its newest three (N18). */
export const NEWS_HOME_ROWS = 3;
export const NEWS_TEAM_ROWS = 3;
/** The News page shows ten at a time, then "Show older news". */
export const NEWS_PAGE_SIZE = 10;
/** N8: Spots left appears at 5 or fewer spots left. */
export const NEWS_SPOTS_AT = 5;

// ── The link (N14) ────────────────────────────────────────────────────────────────────────────────────────────────

export type NewsLinkNetwork = 'instagram' | 'facebook';
export type NewsLinkCheck = { ok: true; url: string; network: NewsLinkNetwork } | { ok: false };

const NEWS_LINK_HOSTS: Readonly<Record<string, NewsLinkNetwork>> = {
  'instagram.com': 'instagram', 'www.instagram.com': 'instagram',
  'facebook.com': 'facebook', 'www.facebook.com': 'facebook',
};
const ID = '[A-Za-z0-9_.-]+';
/** An Instagram post's code (letters, digits, "_" and "-"); an account name may also hold "." (Instagram's own rule). */
const IG_CODE = '[A-Za-z0-9_-]{1,64}'; // a real code is about 11; 64 is the staff record's own cap (mig 601)
/** Instagram's one post, in the two forms its pages use: /p|reel/{code}/ and, since 2026, /{account}/p|reel/{code}/. */
const IG_POST = new RegExp(`^/(?:${ID}/)?(p|reel)/(${IG_CODE})/?$`);
/** One post: Instagram's (above); Facebook's /{page}/posts/{id}, /{page}/videos/{id}, /reel/{id} and the Share button's
 *  /share/p|v|r/{id}. A profile, a page, a group or a search is a whole page, not one post. */
const FACEBOOK_PATHS: readonly RegExp[] = [
  new RegExp(`^/${ID}/(posts|videos)/${ID}/?$`), new RegExp(`^/reel/${ID}/?$`), new RegExp(`^/share/(p|v|r)/${ID}/?$`),
];

/**
 * The pasted link, checked by its address alone (nothing is fetched): https, an exact Instagram or Facebook host, one post's
 * path. Saved without its query and fragment (Instagram's Copy link adds a tracking part). Not ok: Post stays dimmed.
 * An Instagram post is TIDIED to `https://www.instagram.com/{p|reel}/{code}/` (owner ruling 2026-12-04, "accept and tidy"):
 * the build spike found the account form (`/{account}/p/{code}/`) builds an EMPTY box, so the tidy is required, not cosmetic.
 */
export function cleanNewsLink(raw: string): NewsLinkCheck {
  const text = raw.trim();
  if (!text || text.length > 500) return { ok: false };
  let url: URL;
  try { url = new URL(text); } catch { return { ok: false }; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return { ok: false };
  const network = NEWS_LINK_HOSTS[url.hostname.toLowerCase()];
  if (!network) return { ok: false };
  if (network === 'instagram') {
    const m = IG_POST.exec(url.pathname);
    return m ? { ok: true, url: `https://www.instagram.com/${m[1]}/${m[2]}/`, network } : { ok: false };
  }
  if (!FACEBOOK_PATHS.some(re => re.test(url.pathname))) return { ok: false };
  return { ok: true, url: `https://${url.hostname.toLowerCase()}${url.pathname}`, network };
}

/** The Instagram post a stored or pasted link names: its kind and code. Null for anything that is not one Instagram post. */
export function instagramPostOf(link: string | null | undefined): { kind: 'p' | 'reel'; code: string } | null {
  if (!link) return null;
  const c = cleanNewsLink(link);
  if (!c.ok || c.network !== 'instagram') return null;
  const m = IG_POST.exec(new URL(c.url).pathname);
  return m ? { kind: m[1] as 'p' | 'reel', code: m[2] } : null;
}

/**
 * Instagram's own post frame for one post. ⚠ This address is NOT documented by Meta (the documented route is Instagram's
 * script, which we never load: it cannot be unloaded and it listens for our page's errors; owner ruling 2026-12-04, "frame
 * only"). If Meta changes it, the frame never sends its size, every box falls back to "Instagram didn't load here" with the
 * plain link under it: nothing breaks and nothing untrue is said. No `captioned/` (the caption stays hidden, ruled) and no
 * query string (Instagram's `rd`/`rp` would tell it our page's path).
 */
export function instagramFrameSrc(post: { kind: 'p' | 'reel'; code: string }): string {
  return `https://www.instagram.com/${post.kind}/${post.code}/embed/`;
}

// ── The name check (N13; /legal MUST) ─────────────────────────────────────────────────────────────────────────────

/** A rostered player as the check reads them: a rep roster place or a house league sign-up (`source`: which, so a refusal
 *  names the player only to a seat that can already read that roster — /legal, Session 4B carry-in 6). */
export interface NewsRosterName {
  first: string; last: string | null; team: string | null; source?: 'rep' | 'league';
  /** A rep place that Photos' own roster pick shows (active or call-up). False for a released or past place: it still HOLDS a
   *  post back, but a refusal does not name it (/legal, Session 4B close). */
  readable?: boolean;
}

/** Lower case, accents and invisible characters off (a zero-width space inside a name must not hide it), a possessive "'s"
 *  at the end of a word dropped ("Maya Patel's goal" still holds "maya patel"; "Maya's" is never "Maya S."), any other
 *  apostrophe joins ("O'Brien" → "obrien"), every other run of anything but a letter or a digit splits:
 *  "Zoë O'Brien-Lee" → ["zoe", "obrien", "lee"]. */
export function nameWords(text: string, joinApostrophe = true): string[] {
  return foldLetters(text.normalize('NFD').replace(/[\p{M}\p{Cf}]+/gu, '').toLowerCase())
    .replace(/['’ʼ]s(?![\p{L}\p{N}])/gu, '').replace(/['’ʼ]/g, joinApostrophe ? '' : ' ')
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

/** Letters that Unicode decomposition leaves whole (ø, æ, ł, ß …) folded to what a keyboard types, so "Soren" holds "Søren". */
const LETTER_FOLDS: Record<string, string> = { 'ø': 'o', 'æ': 'ae', 'œ': 'oe', 'ł': 'l', 'đ': 'd', 'ð': 'd', 'þ': 'th', 'ß': 'ss', 'ı': 'i' };
const foldLetters = (s: string): string => s.replace(/[øæœłđðþßı]/g, ch => LETTER_FOLDS[ch] ?? ch);

/** Does `words` hold `seq` as a run, word for word? */
function holdsRun(words: readonly string[], seq: readonly string[]): boolean {
  if (seq.length === 0 || seq.length > words.length) return false;
  outer: for (let i = 0; i + seq.length <= words.length; i++) {
    for (let j = 0; j < seq.length; j++) if (words[i + j] !== seq[j]) continue outer;
    return true;
  }
  return false;
}

/**
 * The first rostered player the words name, or null: a player's first and last name ("Maya Patel"), or first name and last
 * initial ("Maya P." / "Maya P"), anywhere in any of the texts (a club post's headline and details, a win's own line, or a
 * win's coach-typed opponent and place). A player with no last name on file can't be told from a first name alone, so is
 * not matched — the hint says "we can't catch a nickname or a first name alone".
 */
export function findRosteredName(texts: readonly (string | null | undefined)[], roster: readonly NewsRosterName[]): NewsRosterName | null {
  const typed = texts.filter((t): t is string => !!t && t.trim() !== '');
  if (typed.length === 0) return null;
  // An apostrophe is read both ways ("O'Brien" is one word, "O Brien" is two): a name typed either way holds a name filed the other.
  for (const join of [true, false]) {
    const words = typed.map(t => nameWords(t, join));
    const present = new Set(words.flat());
    for (const player of roster) {
      const first = nameWords(player.first, join);
      const last = nameWords(player.last ?? '', join);
      if (first.length === 0 || last.length === 0 || !present.has(first[0])) continue;
      // First and last name; first name and last initial; and for a last name of several words ("van der Berg", "Patel-Smith")
      // the first name with any one of its words, and "Last, First". A false hit only holds a post back, so each is worth it.
      const runs = [[...first, ...last], [...first, last[0][0]], [...last, ...first],
        ...(last.length > 1 ? last.map(word => [...first, word]) : [])];
      if (words.some(w => runs.some(run => holdsRun(w, run)))) return player;
    }
  }
  return null;
}

// ── A rep win (N7) ────────────────────────────────────────────────────────────────────────────────────────────────

/** The game as the win rule reads it (rep_team_events). */
export interface NewsGameFacts {
  eventType: string; result: string | null; status: string | null; isScrimmage: boolean | null;
  sourceTournamentGameId: string | null; teamScore: number | null; opponentScore: number | null;
}

/**
 * THE APP HALF OF THE WIN RULE: null when the game is a win a post may say, else why not. The same test as the database's
 * `news_win_fails` (mig 585), which takes a posted win down when it stops being true; `teamIsPublic` is the schedule's own
 * rule (`publicRepTeamIds`: "public link", not archived, the club not cancelled, the family layer on).
 */
export function newsWinFails(g: NewsGameFacts, teamIsPublic: boolean): 'not_a_win' | 'not_public' | null {
  if (g.result !== 'win' || g.status === 'cancelled' || g.isScrimmage === true || g.sourceTournamentGameId
      || (g.eventType !== 'league_game' && g.eventType !== 'tournament_game')
      || (g.teamScore != null && g.opponentScore != null && g.teamScore <= g.opponentScore)) return 'not_a_win';
  return teamIsPublic ? null : 'not_public';
}

/** N6: is a win from this day still in Ready to post (the game's day is one of the last 14, today included)? */
export const inReadyWindow = (gameDay: string, today: string): boolean =>
  gameDay <= today && gameDay >= addCalendarDays(today, -(NEWS_READY_DAYS - 1));

/** N6: does a win from this day post itself (the switch was turned on, on or before the game's day)? */
export const winPostsItself = (gameDay: string, winsAutoOnDay: string | null): boolean =>
  winsAutoOnDay !== null && gameDay >= winsAutoOnDay;

// ── Spots left (N8) ───────────────────────────────────────────────────────────────────────────────────────────────

export type SpotsFact = { kind: 'left'; left: number } | { kind: 'full' };

/**
 * What Spots left says for a division, from the sign-up page's own count (active and pending sign-ups against the limit), or
 * null when it says nothing: no limit, sign-ups not open, or more than 5 left. At the limit, "full, the waitlist is open":
 * a full division takes sign-ups onto its waitlist by itself (there is no per-division waitlist switch), so while sign-ups
 * are open the sign-up page has a waitlist.
 */
export function spotsFact(input: { capacity: number | null; held: number; signupsOpen: boolean }): SpotsFact | null {
  if (input.capacity == null || input.capacity <= 0 || !input.signupsOpen) return null;
  const left = input.capacity - input.held;
  if (left <= 0) return { kind: 'full' };
  return left <= NEWS_SPOTS_AT ? { kind: 'left', left } : null;
}

// ── The one list and its cuts ─────────────────────────────────────────────────────────────────────────────────────

/** A post as every place cuts it: its key, its kind, the day it is dated, and what the cuts need to know. */
export interface NewsCut {
  key: string;
  kind: 'club' | 'win' | 'tryouts' | 'spots';
  /** `YYYY-MM-DD` in the club's zone: a club post's day up, a win's game day, the day the site first saw tryouts or spots. */
  day: string;
  /** The rep teams it lists under (N18): a win's team, the teams whose photos it holds, a tryout's team. */
  teamIds: readonly string[];
  /** For a tryouts post: its season, so the home can leave it out while Open now shows that season's tryouts (N2; Open now
   *  names a tryout by its season, `openNowTryoutSeasonIds`). */
  tryoutSeasonId?: string | null;
}

/** Newest first; a tie by key, so two renders never swap rows. */
export function newestFirst<T extends Pick<NewsCut, 'day' | 'key'>>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.day === b.day ? a.key.localeCompare(b.key) : b.day.localeCompare(a.day)));
}

/** A coming event as the home's first row reads it: the events door's own `ComingUpEvent` fits it as it is. */
export interface ComingUpCut { id: string; startsOn: string; cancelled: boolean }

/**
 * N1, N2, N23: the home's News part. The soonest coming event first when there is one — never a cancelled one, one already
 * under way (its first day before today), or one Open now already shows — then the newest posts from the last 60 days, never a
 * tryouts post for a team Open now shows; three rows at most. Empty = the part is absent. (Coming up on the News page still
 * lists a cancelled event until its day, N19; the home's one event row is "what's next", so it never offers one.)
 */
export function homeNewsCut<P extends NewsCut, E extends ComingUpCut>(input: {
  posts: readonly P[]; comingUp: readonly E[]; today: string;
  openNowTryoutSeasonIds: ReadonlySet<string>; openNowEventIds: ReadonlySet<string>;
}): Array<{ kind: 'event'; event: E } | { kind: 'post'; post: P }> {
  const from = addCalendarDays(input.today, -(NEWS_HOME_DAYS - 1));
  const soonest = [...input.comingUp].filter(e => !e.cancelled && e.startsOn >= input.today && !input.openNowEventIds.has(e.id))
    .sort((a, b) => (a.startsOn === b.startsOn ? a.id.localeCompare(b.id) : a.startsOn.localeCompare(b.startsOn)))[0];
  const posts = newestFirst(input.posts.filter(p => p.day >= from && p.day <= input.today
    && !(p.kind === 'tryouts' && p.tryoutSeasonId && input.openNowTryoutSeasonIds.has(p.tryoutSeasonId))));
  const rows: Array<{ kind: 'event'; event: E } | { kind: 'post'; post: P }> = soonest ? [{ kind: 'event', event: soonest }] : [];
  for (const post of posts) {
    if (rows.length >= NEWS_HOME_ROWS) break;
    rows.push({ kind: 'post', post });
  }
  return rows;
}

/** The News page's Latest news: newest first, ten at a time; `more` says whether "Show older news" shows. */
export function newsPageCut<P extends NewsCut>(posts: readonly P[], shown: number = NEWS_PAGE_SIZE): { rows: P[]; more: boolean } {
  const all = newestFirst(posts);
  // A `shown` that is not a number (a hand-typed ?shown=abc) reads as the first page, never an empty one.
  const n = Math.max(NEWS_PAGE_SIZE, Math.floor((Number.isFinite(shown) ? shown : 0) / NEWS_PAGE_SIZE) * NEWS_PAGE_SIZE);
  return { rows: all.slice(0, n), more: all.length > n };
}

/** N18: a rep team's page lists its newest three posts — its wins, and posts holding its photos. */
export function teamNewsCut<P extends NewsCut>(posts: readonly P[], teamId: string): P[] {
  return newestFirst(posts.filter(p => p.teamIds.includes(teamId))).slice(0, NEWS_TEAM_ROWS);
}

/**
 * N19: a cancelled event stays in Coming up, reading "Cancelled", until its day has passed; any event goes once it has ended.
 * `endsOn` is the event's last day.
 */
export const comingUpShows = (e: { endsOn: string }, today: string): boolean => e.endsOn >= today;

// ── The News page's tournament door (N4, N5) ──────────────────────────────────────────────────────────────────────

export interface NewsTournamentDoor { name: string; path: string }

/** The tournament playing today, or null (a draft, a finished or a coming one has no door). Two at once: the one that
 *  started first, then by name, so the door never swaps between renders. */
export function newsDoorOf(
  tournaments: readonly Pick<Tournament, 'name' | 'slug' | 'status' | 'startDate' | 'endDate' | 'championsCrownedAt' | 'playLeftAfterCrown' | 'publicHiddenPages' | 'settings'>[],
  today: string,
): NewsTournamentDoor | null {
  const live = tournaments
    .filter(t => t.status === 'active' && tournamentHomeStatus(t, today, false) === 'live')
    .sort((a, b) => (a.startDate ?? '').localeCompare(b.startDate ?? '') || a.name.localeCompare(b.name))[0];
  if (!live) return null;
  return { name: live.name, path: isPublicPageEnabled(live, 'news') ? `/${live.slug}/news` : `/${live.slug}` };
}
