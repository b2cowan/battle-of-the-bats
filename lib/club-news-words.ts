/**
 * CLUB NEWS, THE WORDS (Club Website Stage 4; plan §10's Stage 4 words and the drawing CLUB_WEBSITE_STAGE4_DRAWINGS.html, tabs
 * 3–10). Every sentence News shows lives here, once.
 *
 * ⚠ The automatic kinds' sentences are FIXED, over the club's own data: a team's name, a coach-typed opponent and place, a
 *   score, a division's and a season's names, days and times. No field that holds a person's name reaches them (the guard test
 *   reads every builder's parameters), and a win whose opponent or place names a rostered player is never written at all
 *   (lib/club-news-rules.ts findRosteredName). No AI writes any of it (hard limit).
 * ⚠ Dates and times arrive formatted by the caller through the project's helpers (`formatTime()`: "8:00 a.m.").
 * ⚠ Sentences marked "(new, /marketing)" were not worded on the drawing; they go to /marketing in one pass before the walk.
 */
import { possessive } from './utils';

// ── The automatic kinds (N6–N9; tab 7) ────────────────────────────────────────────────────────────────────────────

/** A rep win's headline: "Kestrel Bay U13 Ospreys beat Port Ellery 6–2". "beat" is the only verb (a1); without both scores
 *  typed, no score. */
export function winHeadline(w: { team: string; opponent: string; teamScore: number | null; opponentScore: number | null }): string {
  const score = w.teamScore != null && w.opponentScore != null ? ` ${w.teamScore}–${w.opponentScore}` : '';
  return `${w.team} beat ${w.opponent}${score}`;
}
/** A win's second line, when the coach typed a place. */
export const winPlaceLine = (place: string): string => `At ${place}.`;

/** Tryouts open: "Tryouts are open for the Kestrel Bay U13 Ospreys". */
export const tryoutsHeadline = (team: string): string => `Tryouts are open for the ${team}`;
/** The tryout days, up to three: "Tryout days: Sat, Dec 5, 9:00 a.m., Field 2; Sun, Dec 6, 10:00 a.m., Field 2." then
 *  "and 2 more days". Null when no day is set (the post then says only its headline). */
export function tryoutsDaysLine(days: readonly { day: string; time: string | null; place: string | null }[]): string | null {
  if (days.length === 0) return null;
  const shown = days.slice(0, 3).map(d => [d.day, d.time, d.place].filter(Boolean).join(', '));
  const more = days.length - shown.length;
  const tail = more === 1 ? ', and 1 more day' : more > 1 ? `, and ${more} more days` : '';
  return `Tryout days: ${shown.join('; ')}${tail}.`;
}
export const TRYOUTS_LINK = 'Tryout details and sign-up';

/** Spots left: "3 spots left in U11" ("1 spot left in U11", new, /marketing). */
export const spotsLeftHeadline = (left: number, division: string): string =>
  `${left} ${left === 1 ? 'spot' : 'spots'} left in ${division}`;
/** At the limit, only where the sign-up page has a waitlist: "U11 is full. The waitlist is open." */
export const spotsFullHeadline = (division: string): string => `${division} is full. The waitlist is open.`;
/** "2026 House League. Sign up by Jan 1, 2027." — the date only when the season has one. */
export const spotsLine = (season: string, closesLabel: string | null): string =>
  closesLabel ? `${season}. Sign up by ${closesLabel}.` : `${season}.`;
export const spotsLink = (division: string): string => `Sign up for ${division}`;

// ── What a visitor reads (tabs 3–5, 9, 10) ────────────────────────────────────────────────────────────────────────

export const NEWS_PUBLIC_WORDS = {
  tab: 'News',
  allNews: 'All news',
  latest: 'Latest news',
  older: 'Show older news',
  empty: 'No news yet.',
  goHome: 'Go to the home page',
  noClubNews: 'No club news yet.',
  tournamentDoor: 'Playing now: scores, schedule and news',
  comingUp: 'Coming up',
  cancelled: 'Cancelled',
  gone: 'This post is no longer on the site.',
  seeLatest: 'See the latest news',
} as const;

/** "4 photos": only photos showing now; a held photo is never counted anywhere public (/legal). */
export const newsPhotoCount = (n: number): string => (n === 1 ? '1 photo' : `${n} photos`);
export const newsFiledUnder = (teams: readonly string[]): string =>
  `Filed under ${teams.length > 1 ? `${teams.slice(0, -1).join(', ')} and ${teams[teams.length - 1]}` : teams.join('')}`;
/** The link's fixed words: never the address, never a fetched title. */
export const NEWS_LINK_TEXT = { instagram: 'See this post on Instagram', facebook: 'See this post on Facebook' } as const;
/** Alt text: "Photo" and the post's headline, never a name (hard limit). */
export const newsPhotoAlt = (headline: string): string => `Photo: ${headline}`;

// ── The club's side (tabs 6–8) ────────────────────────────────────────────────────────────────────────────────────

export const NEWS_CLUB_WORDS = {
  ready: 'Ready to post',
  readySub: 'Wins from your rep teams’ results in the last 14 days. Nothing shows until you post one.',
  onSite: 'On the site',
  onSiteSub: 'Newest first. The newest three from the last 60 days also show on your home page.',
  downAndDrafts: 'Drafts and taken down',
  writesItself: 'Posts the site writes',
  writesItselfSub: 'Written from your results, tryouts and sign-ups in fixed words. They never name a player.',
  holderReadOnly: 'An owner or admin turns these on or off. You can take down one post from its own window.',
  intro: 'Posts families read on your site’s News page and home page. Don’t name players or point at one in a post.',
  write: 'Write a post',
  postWin: 'Post this win',
  skipWin: 'Skip this win',
  skipped: 'Skipped',
  takeDown: 'Take it down',
  putBack: 'Put it back',
  delete: 'Delete it',
  details: 'Details',
  addFromPhotos: 'Add from Photos',
  addPhotos: 'Add photos',
  upload: 'Upload photos',
  inAPost: 'In a News post',
  automatic: 'Automatic',
  draft: 'Draft',
  saveDraft: 'Save as a draft',
  post: 'Post',
  saveChanges: 'Save changes',
  done: 'Done',
  posted: 'Posted',
  copyLink: 'Copy its link',
  viewIt: 'View it',
  keepDraft: 'Keep this as a draft?',
  winsItself: 'Post every win by itself',
  spotsSub: 'Changes with every sign-up',
  tryoutsSub: 'Comes off when tryouts close',
  winLocked: 'From the game’s result. If the score changes, this changes with it; if it stops being a win, the post comes down.',
} as const;

/** "In 2 News posts". */
export const inNewsPosts = (n: number): string => (n === 1 ? 'In 1 News post' : `In ${n} News posts`);
/** "2 of 3 kinds post by themselves". */
export const kindsOn = (on: number): string => `${on} of 3 kinds post by themselves`;
/** A row's photo count for the club: "3 photos, 1 held back" / "3 photos, all held back". */
export function clubPhotoCount(total: number, held: number): string {
  const n = newsPhotoCount(total);
  if (held <= 0) return n;
  return held >= total ? `${n}, all held back` : `${n}, ${held} held back`;
}
/** Before Post, when a photo can't show yet (c1): "1 of 3 photos can't show yet." */
export const photosWaitLine = (held: number, total: number): string => `${held} of ${total} ${total === 1 ? 'photo' : 'photos'} can’t show yet.`;
/** Post this win: "3 photos sent from this game". */
export const sentFromGame = (n: number): string => (n === 1 ? '1 photo sent from this game' : `${n} photos sent from this game`);

/** The honest hint under the words (/legal's words). */
export const NEWS_NAME_HINT =
  'Don’t name a player, and don’t point at one (a number, “our goalie”). We check your roster for full names; we can’t catch a nickname or a first name alone.';
/** The win's own line hint. */
export const NEWS_WIN_LINE_HINT = 'Don’t name a player or point at one (a number, “our goalie”).';

/** N13, with photos: refused (/legal's words). */
export const nameRefused = (name: string, team: string): string =>
  `This post names a player. ${name} is on your ${team} roster. A player’s name can’t go with a photo on your site, so a post with photos can’t carry one. Take ${possessive(name)} name out to post it.`;
/** N13, without photos: asked once. */
export const NAME_ASK_TITLE = 'Post it with a player’s name?';
export const nameAskBody = (name: string, team: string): string =>
  `This post names ${name}, who is on your ${team} roster. A name on the open web can’t be taken back.`;
export const NAME_ASK_BACK = 'Go back';
export const NAME_ASK_POST = 'Post it anyway';

/** N14: the plain refusal while a pasted link is wrong. */
export const LINK_REFUSED = 'That link goes to a whole page, not one post. Open the post, tap Share, tap Copy link, then paste it here.';
/** The "our own post" tick: its words and their version (kept with the tick, the sender-tick pattern). */
export const NEWS_OWN_POST_VERSION = 'own-post 2026-12-01';
export const ownPostTick = (club: string): string => `This is ${possessive(club)} own post`;
export const OWN_POST_SMALL =
  'Only link to your own posts. Players in it may have said no to photos here; check before you post it.';

/** Why a win came down by itself (c2). The score sentence is the drawing's; the rest are new (/marketing). */
export function takenDownWhy(why: { reason: 'not_a_win' | 'not_public'; cancelled: boolean; scrimmage: boolean; copied: boolean;
  teamScore: number | null; opponentScore: number | null }): string {
  if (why.reason === 'not_public') return 'Taken down automatically: the team’s schedule is no longer public.';
  if (why.cancelled) return 'Taken down automatically: the game was cancelled.';
  if (why.scrimmage) return 'Taken down automatically: the game was marked a scrimmage.';
  if (why.copied) return 'Taken down automatically: the game now comes from a tournament’s schedule.';
  // The score sentence only when the typed score really is not a win; a result changed to a loss or a tie with the old
  // winning score still typed says the generic line below, not a false "score was changed".
  if (why.teamScore != null && why.opponentScore != null && why.teamScore <= why.opponentScore) {
    return `Taken down automatically: the score was changed to ${why.teamScore}–${why.opponentScore}, so it’s no longer a win.`;
  }
  return 'Taken down automatically: the game is no longer recorded as a win.';
}
