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
}

export type ShareKitAnswer =
  | { ok: true; words: ShareKitWords }
  | { ok: false; refusal: ShareKitRefusal; identity: string; reason: string };

/** What the window is sent: the answer, and with words the printed poster's own layout (lib/share-kit-poster.ts) to draw
 *  (null when it could not be made: the frame stays blank, nothing else is lost). */
export type ShareKitReply =
  | { ok: true; words: ShareKitWords; poster: SharePosterPlan | null }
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
function kitFileStem(text: string): string {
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
}): ShareKitWords {
  const { season, state } = input;
  const opens = season.registrationOpenAt;
  const closes = season.registrationCloseAt;
  const facts: ShareKitFact[] = [];
  if (state === 'open') {
    if (closes) facts.push({ label: 'Sign up by', value: posterDay(closes) });
  } else if (opens) {
    facts.push({ label: 'Sign up', value: closes ? posterDayRange(opens, closes) : `From ${posterDay(opens)}` });
  }
  if (input.earlyBird) facts.push({ label: 'Early bird', value: input.earlyBird });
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
    sponsors: input.sponsors.slice(0, 3),
    fileStem: kitFileStem(season.name),
  };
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
