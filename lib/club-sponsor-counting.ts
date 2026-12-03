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
export type SponsorCountSurface = 'home' | 'about' | 'division' | 'tournament';

export const SPONSOR_COUNT_KINDS: readonly SponsorCountKind[] = ['open', 'seen', 'click'];
export const SPONSOR_COUNT_SURFACES: readonly SponsorCountSurface[] = ['home', 'about', 'division', 'tournament'];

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
const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/;

/** A page's surface has a target exactly when it is a division's line or a tournament's strip. */
export const surfaceHasTarget = (s: SponsorCountSurface): boolean => s === 'division' || s === 'tournament';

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

/**
 * "Seen" once per page load (S2): a gate the sender makes when it mounts, open for the first call only. Per mount, never
 * a module-wide memory: moving to another page inside the site is another page load and is seen again.
 */
export function oncePerLoad(): () => boolean {
  let open = true;
  return () => {
    if (!open) return false;
    open = false;
    return true;
  };
}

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
