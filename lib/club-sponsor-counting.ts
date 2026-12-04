/**
 * SPONSOR COUNTING — THE NOTE (Club Website Enhancements Stage 5, Session 5A; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"; drawing tab 3). Pure and client-safe, no React: the page's sender (5B) builds the note here and the
 * counting route (app/api/public/sponsor-count) reads it here, so the two can never disagree about its shape.
 *
 *   · S2: three kinds, from day one — `open` (the page opened), `seen` (the sponsor area scrolled into view, once per page
 *     load) and `click` (the sponsor's link pressed). Never a fourth kind, and never a "unique visitors" figure.
 *   · The note carries the club (its slug: the page knows it; never a cookie), the page (surface and target), the kind and,
 *     for a click, the sponsor. NOTHING about the visitor: there is no field for it, and the route reads none.
 *   · Robots and link previews are dropped by their browser type and nothing is kept about them.
 *   · S4: previews and a signed-in editor's page send nothing — the PAGE decides (5B); the counting route never reads the
 *     sign-in cookie.
 */

export type SponsorCountKind = 'open' | 'seen' | 'click';
export type SponsorCountSurface = 'home' | 'about' | 'division' | 'tournament' | 'event';

export const SPONSOR_COUNT_KINDS: readonly SponsorCountKind[] = ['open', 'seen', 'click'];
export const SPONSOR_COUNT_SURFACES: readonly SponsorCountSurface[] = ['home', 'about', 'division', 'tournament', 'event'];

/** The Sponsors tab's one quiet line (5B): when counting began for the club, and the clicks in its current fiscal year. */
export interface CountingLine {
  /** The Toronto day the club's first note was counted; null before then ("Counting starts with the next visit"). */
  beganOn: string | null;
  /** Clicks counted in the club's current fiscal year, across every sponsor and page. */
  clicks: number;
  /** Counting began before the current fiscal year, so the line says the clicks are this fiscal year's. */
  beganBeforeYear: boolean;
}

/** Where the page sends its note. Under /api/public, which a club's own web address passes through (lib/club-host). */
export const SPONSOR_COUNT_PATH = '/api/public/sponsor-count';

/** A note is a few short fields; anything longer is not one of ours and is dropped unread. */
export const SPONSOR_NOTE_MAX_CHARS = 512;

export interface SponsorNote {
  /** The club's slug, as the page knows it. */
  org: string;
  surface: SponsorCountSurface;
  /** The division or tournament; null for the home page and About. */
  target: string | null;
  kind: SponsorCountKind;
  /** The sponsor pressed — a click only. */
  sponsor: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Every address a club can save (lib/slug.ts SLUG_PATTERN — copied, since this file imports nothing), held to a length a
// note can carry. Stricter than the saved rule would quietly never count a club whose address ends in a hyphen (/review 5B).
const SLUG = /^[a-z0-9-]{1,100}$/;

/** A page's surface has a target exactly when it is a division's line or a tournament's strip. */
export const surfaceHasTarget = (s: SponsorCountSurface): boolean => s === 'division' || s === 'tournament' || s === 'event';

/** The note's body, as the sender posts it: only these fields, ever. */
export function sponsorNoteBody(n: SponsorNote): string {
  return JSON.stringify({
    org: n.org, surface: n.surface, kind: n.kind,
    ...(n.target ? { target: n.target } : {}),
    ...(n.kind === 'click' && n.sponsor ? { sponsor: n.sponsor } : {}),
  });
}

/**
 * The note as the route reads it, or null when it is not a well-formed note (the route then answers 204 and does
 * nothing). Unknown fields are ignored, never kept. A click needs its sponsor; an open or seen never carries one.
 */
export function parseSponsorNote(raw: string): SponsorNote | null {
  if (typeof raw !== 'string' || !raw || raw.length > SPONSOR_NOTE_MAX_CHARS) return null;
  let b: unknown;
  try { b = JSON.parse(raw); } catch { return null; }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  const r = b as Record<string, unknown>;
  const org = typeof r.org === 'string' ? r.org : '';
  if (!SLUG.test(org)) return null;
  const surface = SPONSOR_COUNT_SURFACES.find(s => s === r.surface);
  const kind = SPONSOR_COUNT_KINDS.find(k => k === r.kind);
  if (!surface || !kind) return null;
  const target = typeof r.target === 'string' && UUID.test(r.target) ? r.target.toLowerCase() : null;
  if (surfaceHasTarget(surface) !== !!target || (r.target !== undefined && !target)) return null;
  const sponsor = typeof r.sponsor === 'string' && UUID.test(r.sponsor) ? r.sponsor.toLowerCase() : null;
  if ((kind === 'click') !== !!sponsor || (r.sponsor !== undefined && !sponsor)) return null;
  return { org, surface, target, kind, sponsor };
}

/** The page a sender counts for: the club, the surface and its target. A sponsor component without one sends nothing. */
export type SponsorCountPage = Pick<SponsorNote, 'org' | 'surface' | 'target'>;

/** One page's key: a page load is a new key, so a client navigation between two divisions counts both. */
export const sponsorPageKey = (p: SponsorCountPage): string => `${p.org}|${p.surface}|${p.target ?? ''}`;

/**
 * Once per page load (S2), for the page open and for "seen": a gate the sender keeps in a ref for its whole mount, open
 * once for each page it is shown on in turn. It survives React's strict-mode second effect (the same key is closed) and
 * a client navigation that keeps the component mounted (another division is another key; /review 5A carry-forward).
 * Per mount, never a module-wide memory: going to another page and back is another load and counts again.
 */
export function oncePerPage(): (key: string) => boolean {
  let last: string | null = null;
  return (key: string) => {
    if (key === last) return false;
    last = key;
    return true;
  };
}

/**
 * THE CLUB'S OWN BROWSER (S4; owner ruling 2026-12-03, Session 5B ask: "mark the admin's browser"). A public page cannot
 * know who is looking, and the counting route never reads the sign-in, so the club's admin marks the browser it is opened
 * in (`ClubStaffBrowserMark`, mounted by the admin layout) and that club's public pages on that browser send nothing. A
 * mark in the browser's own storage, never a cookie: it is never sent anywhere, and it says only "this browser runs this
 * club". Known limits, said in the help: a club's own web address is another site the mark does not reach, and the mark
 * stays after signing out.
 */
export const clubStaffMarkKey = (orgSlug: string): string => `flhq.clubStaff.${orgSlug}`;

/** Browser types that are a robot, a link preview, a monitor or a script — never a family opening a page. */
const ROBOT = new RegExp([
  '(?<!cu)bot\\b', // never a Cubot phone ("CUBOT X50 Build/…" is a family's browser) — /review 2026-12-03
  'crawl', 'spider', 'slurp', 'archiver', 'scraper', 'scrapy',
  'preview', 'facebookexternalhit', 'facebookcatalog', 'meta-externalagent', 'embedly', 'whatsapp', 'skypeuripreview',
  'vkshare', 'w3c_validator', 'headlesschrome', 'phantomjs', 'lighthouse', 'pagespeed', 'gtmetrix', 'pingdom',
  'uptime', 'monitor', 'curl/', 'wget/', 'python-', 'go-http-client', 'java/', 'okhttp', 'axios/', 'node-fetch',
  'undici', 'libwww', 'httpclient', 'postman', 'insomnia',
].join('|'), 'i');

/**
 * Is this browser type a robot or a link preview? A missing type, or one that is not a browser at all (every browser
 * sends "Mozilla/"), is treated as one. Asked by the route and then forgotten: nothing about it is kept or logged.
 */
export function isRobotAgent(ua: string | null | undefined): boolean {
  if (!ua || !ua.includes('Mozilla/')) return true;
  return ROBOT.test(ua);
}
