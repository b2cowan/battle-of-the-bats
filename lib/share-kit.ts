/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * THE SHARE KIT'S WORDS — the fence poster and the portrait picture (Club Website Stage 9, Session 9C; owner rulings q1, q2,
 * q5, q6, q8, 2026-12-16; drawing CLUB_WEBSITE_STAGE9_DRAWINGS.html tabs 2 and 3).
 *
 * ONE set of words for both: the server builds them from the page the code opens (lib/share-kit-server.ts), the poster prints
 * them (lib/share-kit-poster.ts) and the browser draws the picture from them (lib/share-kit-picture.ts). Pure, so a test pins
 * every line.
 *
 *   house league   "Registration is open" / "Registration opens Mon, Mar 1"   (the season's own Form opens; no new date)
 *   tryouts        "Tryouts are open" / "Tryouts are coming"                  (tryouts have no opening date)
 *
 * ⚖ The "not open yet" scan line promises ONE email only where the page itself offers "Email me" (the page's own reader,
 * lib/opening-email-server.ts, decides: the policy switch, both club identity facts, a standalone team never). Everywhere
 * else it says "Scan for the details" / "Scan for the tryout days" — a poster never promises what the page won't do.
 *
 * Never a photo, a player's name or number, a scan count or a tracking tag (the build prompt's "Not in Stage 9"). The credit
 * is the plain "Made with FieldLogicHQ" line (q6): never a link, a web address, a code or an offer.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */
import { addCalendarDays, formatShortWeekdayDate } from './timezone';
import { spelledCount } from './utils';
import type { SharePosterPlan } from './share-kit-plan';
import {
  POSTER_CHOICE_DEFAULTS, divisionsRowLine, type PosterChoices, type PosterChoicesOffer, type PosterDivision, type SeasonPosterFacts,
} from './share-kit-choices';

type ShareKitKind = 'season' | 'tryout';
export type ShareKitState = 'open' | 'soon';

/** Why a season or a team's tryouts get no poster or picture right now. The window greys both and says the reason. */
export type ShareKitRefusal = 'preview' | 'offline' | 'notInPlan' | 'draft' | 'closed' | 'over' | 'noSeason' | 'noDays';

interface ShareKitFact { label: string; value: string }
export interface ShareKitSponsor { name: string; logoUrl: string | null }

export interface ShareKitWords {
  kind: ShareKitKind;
  state: ShareKitState;
  clubName: string;
  /** "2027 House League" · "U13 Ospreys tryouts": the window's sub-line and the picture's middle line. */
  identity: string;
  /** The small line above the headline: "2027 House League" · "U13 Ospreys · for the 2027 season". */
  kicker: string;
  headline: string;
  /** The page's own facts, label then value. */
  facts: ShareKitFact[];
  scanLine: string;
  /** The exact page the code opens (an absolute address, no tag). */
  pageUrl: string;
  /** The printed address: the club's home (its own web address when connected), never a scheme. */
  address: string;
  /** The picture's small line under its middle line. */
  pictureLine: string;
  /** q5 (owner B, 2026-12-18): the season's own sponsors, first three; none on a tryout poster. Never on the picture. */
  sponsors: ShareKitSponsor[];
  /** The club's colours: the band and the bar under it. */
  colour: string;
  accent: string;
  logoUrl: string | null;
  /** The file names' stem: "2027-house-league" · "u13-ospreys-tryouts". */
  fileStem: string;
  /** A season's divisions, when ticked (poster choices ask 4): one line each, or `summary` when they won't fit. */
  divisions?: { rows: PosterDivision[]; summary: string };
  /** The club's own line, when typed: printed as typed, in the club's colour, under the facts. */
  ownLine?: string;
  /** The season's description, when ticked. */
  description?: string;
}

export type ShareKitAnswer =
  /** `choices` (as applied) and `offer` (what the window lists): a house league season's poster choices, session 9E. A tryout
   *  answer never carries them, so its window renders as shipped. */
  | { ok: true; words: ShareKitWords; choices?: PosterChoices; offer?: PosterChoicesOffer }
  | { ok: false; refusal: ShareKitRefusal; identity: string; reason: string };

/** What the window is sent: the answer, and with words the printed poster's own layout (lib/share-kit-poster.ts) to draw
 *  (null when it could not be made: the frame stays blank, nothing else is lost). */
export type ShareKitReply =
  | (Extract<ShareKitAnswer, { ok: true }> & { poster: SharePosterPlan | null })
  | Extract<ShareKitAnswer, { ok: false }>;

export const SHARE_KIT_CREDIT = 'Made with FieldLogicHQ';

/** The window's words (drawing tab 3). /marketing may polish. */
export const SHARE_KIT_WORDS = {
  button: 'Poster and picture',
  title: 'Poster and picture',
  sub: (identity: string, state: ShareKitState) =>
    // dot-join-ok: the window's quiet sub-line, two items
    `${identity} · made from the page as it reads now (${state === 'open' ? 'open' : 'not open yet'})`,
  // dot-join-ok: a pane caption, two items
  posterHead: 'Poster · letter, PDF',
  // dot-join-ok: a pane caption, two items
  pictureHead: 'Picture · 1080 × 1350',
  download: 'Download poster',
  downloading: 'Downloading…',
  save: 'Save picture',
  close: 'Close',
  making: 'Making the picture…',
  loading: 'Reading the page…',
  failed: 'The picture could not be made on this device.',
  loadFailed: 'We couldn’t read the page. Close this and try again.',
  downloadFailed: 'The poster could not be downloaded. Try again in a minute.',
  sponsorsSeason: (n: number) => n === 0
    ? 'No sponsors at the foot: this season has none on its pages.'
    : `Sponsors at the foot: the ${n === 1 ? 'one' : n === 2 ? 'two' : 'three'} this season’s pages show.`,
  sponsorsTryout: 'No sponsors on a tryout poster: team sponsors stay on the About page.',
  again: 'When the page changes, these change with it: download again for the new words. On a phone, Save picture opens the share sheet, so it can go straight to Instagram from there.',
  sponsorsHead: 'Thank you to our sponsors',
  orGoTo: 'Or go to',
  // ── The poster choices (session 9E; drawing CLUB_WEBSITE_POSTER_CHOICES_DRAWINGS.html tab 3). /marketing may polish. ──
  show: 'Show',
  viewPoster: 'Poster',
  viewPicture: 'Picture',
  chooseTitle: 'Choose what goes on the poster',
  chooseSub: (always: string | null) =>
    `From the season page as it reads now. Always on it: the headline${always ? `, the “${always}” line and the code` : ' and the code'}. Your choices are kept for next time.`,
  posterOnly: 'These choices change the poster only.',
  fromPage: 'From the season page',
  price: 'Price',
  dates: 'Season dates',
  divisions: 'Divisions',
  description: 'The season’s description',
  earlyBird: 'Early bird',
  noEarlyBird: 'Early bird: none running now. It appears here, ticked, while one runs.',
  ownLabel: 'A line of your own',
  ownHint: 'Printed as written, under the facts.',
  ownPlaceholder: 'In your own words: where you play, who it’s for, what’s included.',
  atFoot: 'At the foot',
  sponsors: 'Sponsors',
  sponsorsMeta: (names: readonly string[]) => `${names.join(', ')} (this season’s sponsors; up to three print)`,
  noSponsors: 'Sponsors: none on this season’s pages.',
  boundary: 'We never add a player’s name or photo.',
  seePoster: 'See the poster ↓',
  backToChoices: '↑ Back to the choices',
  pictureNote: 'On a phone, Save picture opens the share sheet. The picture doesn’t change with the choices.',
  saveFailed: 'Your choices couldn’t be saved just now. Download poster still prints what you see.',
} as const;

/** Each refusal's reason, said plainly (never an upgrade prompt: q2). */
export const SHARE_KIT_REASONS: Record<ShareKitRefusal, string> = {
  preview: 'This is a preview site, so there is no poster or picture until the club takes it over.',
  offline: 'Your site is offline, so the code would open nothing.',
  notInPlan: 'This page isn’t on your club’s public site, so the code would open nothing.',
  draft: 'This season isn’t on your public site yet. Open registration first.',
  closed: 'Registration has closed, so a poster would send families to a closed form.',
  over: 'These tryouts are over, so there is nothing to put up. If you are holding more, add the new days first.',
  noSeason: 'This team has no tryouts running, so there is nothing to put up.',
  noDays: 'Add your tryout days first: the poster prints them.',
};

/** "Mon, Mar 1" from a stored day or a stored-as-typed time (its first ten characters are the club's day). */
export function posterDay(v: string): string {
  return formatShortWeekdayDate(v.slice(0, 10));
}

/**
 * The tryout days, said as the page says them and never more: one day is that day; days that run one after another read as
 * a range ("Sat, Sep 11 to Mon, Sep 13"); anything with a gap in it reads as the page's own count ("Two days from Sat, Sep 11"),
 * because a range would send families to a day with no tryout. `days`: each tryout day once, `YYYY-MM-DD`.
 */
export function posterTryoutDays(days: readonly string[]): string {
  const sorted = [...new Set(days.map(d => d.slice(0, 10)))].sort();
  if (sorted.length <= 1) return posterDay(sorted[0] ?? '');
  const runsOn = sorted.every((d, i) => i === 0 || addCalendarDays(sorted[i - 1], 1) === d);
  return runsOn ? posterDayRange(sorted[0], sorted.at(-1)!) : `${spelledCount(sorted.length)} days from ${posterDay(sorted[0])}`;
}

/** "Sat, Sep 11 to Mon, Sep 13", or the one day. */
export function posterDayRange(first: string, last: string | null): string {
  return !last || last.slice(0, 10) === first.slice(0, 10) ? posterDay(first) : `${posterDay(first)} to ${posterDay(last)}`;
}

/** The poster's and the picture's file names: `2027-house-league-poster.pdf`, `…-picture.png`. One home, so the server's
 *  download header and the window's saved file cannot drift. */
export const kitPosterFileName = (words: Pick<ShareKitWords, 'fileStem'>) => `${words.fileStem}-poster.pdf`;
export const kitPictureFileName = (words: Pick<ShareKitWords, 'fileStem'>) => `${words.fileStem}-picture.png`;

/** A file-name stem: lower case, letters and digits joined by "-". */
export function kitFileStem(text: string): string {
  return text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'poster';
}

type Look = { colour: string; accent: string; logoUrl: string | null };
type Where = { pageUrl: string; address: string };

/** The words both kinds carry the same way: the club, the look and the exact page (a new look field lands once). */
function sameFor(input: Look & Where & { clubName: string; state: ShareKitState }) {
  const { clubName, state, pageUrl, address, colour, accent, logoUrl } = input;
  return { clubName, state, pageUrl, address, colour, accent, logoUrl };
}

/** A house league season's words. `earlyBird` is the page's own early-bird phrase ("Save $20 through Sun, Mar 21"). */
export function seasonKitWords(input: Look & Where & {
  clubName: string;
  state: ShareKitState;
  season: { name: string; registrationOpenAt: string | null; registrationCloseAt: string | null };
  earlyBird: string | null;
  /** Does the season page offer "Email me" right now? (Its own reader decides.) */
  emailOffered: boolean;
  sponsors: ShareKitSponsor[];
  /** The poster choices (session 9E): the season page's facts the poster may carry, and the club's choices. Absent = the
   *  shipped poster (the sign-up dates, the early bird, the sponsors). */
  poster?: { facts: SeasonPosterFacts; choices: PosterChoices };
}): ShareKitWords {
  const { season, state } = input;
  const opens = season.registrationOpenAt;
  const closes = season.registrationCloseAt;
  const c = input.poster?.choices ?? POSTER_CHOICE_DEFAULTS;
  const page = input.poster?.facts;
  const facts: ShareKitFact[] = [];
  const always = signUpFact(state, opens, closes);
  if (always) facts.push(always);
  // The order a family reads them in: what it costs, what the early bird saves off that, when the season runs.
  if (page?.price && c.price) facts.push({ label: 'Price', value: page.price });
  if (input.earlyBird && c.earlyBird) facts.push({ label: 'Early bird', value: input.earlyBird });
  if (page?.dates && c.dates) facts.push({ label: 'Season dates', value: page.dates });
  const extra: Pick<ShareKitWords, 'divisions' | 'ownLine' | 'description'> = {};
  if (page && c.divisions && page.divisions.length > 0) extra.divisions = { rows: page.divisions, summary: page.divisionsSummary };
  if (input.poster && c.ownLine.trim()) extra.ownLine = c.ownLine.trim();
  if (page?.description && c.description) extra.description = page.description;
  const short = (v: string) => posterDay(v).replace(/^\w+, /, '');
  return {
    ...sameFor(input),
    kind: 'season',
    identity: season.name,
    kicker: season.name,
    headline: state === 'open' ? 'Registration is open' : `Registration opens ${opens ? posterDay(opens) : 'soon'}`,
    facts,
    scanLine: state === 'open' ? 'Scan to sign up' : input.emailOffered ? 'Scan to get one email when it opens' : 'Scan for the details',
    pictureLine: state === 'open'
      ? (closes ? `Sign up by ${posterDay(closes)}` : 'Sign up now')
      : (opens && closes ? `Sign up ${short(opens)} to ${short(closes)}` : opens ? `Sign up from ${short(opens)}` : 'Sign-ups open soon'),
    // Ask 6: ticked by default, and the club may untick them (Stage 9 q5 said "always").
    sponsors: c.sponsors ? input.sponsors.slice(0, 3) : [],
    fileStem: kitFileStem(season.name),
    ...extra,
  };
}

/** The fact that is always on a season's poster (build finding 3): "Sign up by Thu, Dec 31" while open, the sign-up dates
 *  while not open yet. Null for an open season with no close date. */
function signUpFact(state: ShareKitState, opens: string | null, closes: string | null): ShareKitFact | null {
  if (state === 'open') return closes ? { label: 'Sign up by', value: posterDay(closes) } : null;
  return opens ? { label: 'Sign up', value: closes ? posterDayRange(opens, closes) : `From ${posterDay(opens)}` } : null;
}

/** What the window lists for a season (only what the page shows; a missing fact has no row). */
export function seasonPosterOffer(input: {
  state: ShareKitState;
  season: { registrationOpenAt: string | null; registrationCloseAt: string | null };
  facts: SeasonPosterFacts;
  earlyBird: string | null;
  sponsors: readonly ShareKitSponsor[];
}): PosterChoicesOffer {
  const { facts } = input;
  return {
    price: facts.price,
    dates: facts.dates,
    divisions: divisionsRowLine(facts.divisions),
    description: facts.description,
    earlyBird: input.earlyBird,
    sponsors: input.sponsors.map(s => s.name),
    always: signUpFact(input.state, input.season.registrationOpenAt, input.season.registrationCloseAt)?.label ?? null,
  };
}

/** The season's two dates in the poster's date style ("Sat, Jan 9 to Sat, Mar 27"), as the page shows them (either one alone
 *  too), or null when the page shows none. */
export function posterSeasonDates(start: string | null, end: string | null): string | null {
  if (start && end) return posterDayRange(start, end);
  if (start) return `From ${posterDay(start)}`;
  if (end) return `Until ${posterDay(end)}`;
  return null;
}

/** A team's tryout words, from the days still ahead (the page's own `upcoming`, in order). */
export function tryoutKitWords(input: Look & Where & {
  clubName: string;
  state: ShareKitState;
  teamName: string;
  season: { year: number | null; name: string };
  /** Every day still ahead (`YYYY-MM-DD`, each once), and the one place every remaining day shares (or null). */
  days: readonly string[];
  place: string | null;
  emailOffered: boolean;
}): ShareKitWords {
  const days = posterTryoutDays(input.days);
  const facts: ShareKitFact[] = [{ label: 'Tryout days', value: days }];
  if (input.place) facts.push({ label: 'Where', value: input.place });
  const identity = `${input.teamName} tryouts`;
  return {
    ...sameFor(input),
    kind: 'tryout',
    identity,
    // dot-join-ok: the poster's small kicker, two items
    kicker: `${input.teamName} · ${input.season.year != null ? `for the ${input.season.year} season` : input.season.name}`,
    headline: input.state === 'open' ? 'Tryouts are open' : 'Tryouts are coming',
    facts,
    scanLine: input.state === 'open'
      ? 'Scan to sign up for tryouts'
      : input.emailOffered ? 'Scan to get one email when sign-ups open' : 'Scan for the tryout days',
    pictureLine: input.state === 'open'
      // dot-join-ok: the picture's quiet caption line, two items at most
      ? [days, input.place].filter(Boolean).join(' · ')
      // dot-join-ok: the picture's quiet caption line, two items at most
      : `${days} · sign-ups open soon`,
    sponsors: [],
    fileStem: kitFileStem(identity),
  };
}

/** A refusal, with its reason. */
export function kitRefusal(refusal: ShareKitRefusal, identity: string): ShareKitAnswer {
  return { ok: false, refusal, identity, reason: SHARE_KIT_REASONS[refusal] };
}
