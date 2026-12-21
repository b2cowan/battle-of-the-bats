/**
 * THE CLUB'S SPONSORSHIPS — THE RULES (Board Ready Stage 6, Part 1). Pure and client-safe: the screens, the routes and the
 * public pages' loaders ask these same answers.
 *
 * Rulings (owner 2026-11-22, plan BOARD_READY_PLAN.md §5 Stage 6):
 *   · ask 1 — ONE record: a business is kept once and has PLACES (a kind, which one, a last day). A paid deal whose package
 *     has the logo switch on IS a place (Part 2); a typed place is set on the Sponsors tab.
 *   · ask 5 — a place shows through its last day (inclusive, the club's day: `placeShowing`), then leaves.
 *   · ask 6 — a package names its kind of place; each deal picks which one.
 *   · ask 7 — an open offer holds its place: a package is Full when every place is paid, invoiced or offered.
 *   · ask 11 — 20 is the home strip's limit only; the list holds up to 100.
 *   · owner 2026-11-22 (Part 1's question; Stage 5 ruling S14): a TEAM place shows on the About page only. A team's public page can
 *     show the team photo, and every family's photo answer promises photos are never used on sponsor places.
 *   · Stage 5D (S13): an EVENT is a place too — a "Sponsored by" line under the place card of the event's public page.
 *   · ask 9 — the GST/HST number is checked for its form (9 digits, RT, 4 digits).
 */
import { checkEmail, checkLink } from './site-field-checks';
import { formatEventDateRange, isCalendarDate } from './timezone';
import { SPONSORSHIPS_WORDS as W } from './club-sponsorships-words';
import { canUseAdvancedTournamentBranding } from './tournament-branding';
import { joinWithAnd } from './utils';
import type { OrgPlan } from './types';

export type SponsorPlaceKind = 'club' | 'division' | 'team' | 'tournament' | 'event';
export const SPONSOR_PLACE_KINDS: readonly SponsorPlaceKind[] = ['club', 'division', 'team', 'tournament', 'event'];

/** The list holds up to 100 (ask 11); the database's trigger holds the same number. */
export const SPONSOR_LIST_MAX = 100;
/** The home strip's limit (ask 11): the club places, in the list's order. */
export const HOME_STRIP_MAX = 20;
/** A tournament's strip holds the home's own 20 (Public tournament pages §7a ruling 6): the same strip, the same limit. */
export const TOURNAMENT_STRIP_MAX = HOME_STRIP_MAX;
export const SPONSOR_NAME_MAX = 80;
export const PACKAGE_NAME_MAX = 80;
export const PACKAGE_ITEMS_MAX = 20;
export const PACKAGE_ITEM_MAX = 120;
export const PACKAGE_PRICE_MAX = 1_000_000;
export const PACKAGE_HOW_MANY_MAX = 999;
/** A package shows on 1–10 places (P1 A, 2026-12-04); the database's CHECK holds the same (mig 599). */
export const PACKAGE_PLACES_MAX = 10;
export const PACKAGE_DOCUMENT_MAX_BYTES = 8 * 1024 * 1024;
export const PAYMENT_DUE_MAX = 120;

export interface SponsorPlace {
  id: string;
  kind: SponsorPlaceKind;
  /** The division, team or tournament; null for the club. */
  targetId: string | null;
  /** The last day it shows (YYYY-MM-DD, inclusive), or null for no last day. */
  endsOn: string | null;
  source: 'typed' | 'deal';
  dealId: string | null;
  /** When it was made (an instant) — the sponsor report's "Counting since" (Club Website Stage 5C, S7). Read only. */
  createdAt?: string;
}

/** What a public page shows of a sponsor: the name, the logo, the link. Nothing else ever leaves the server. */
export interface PublicSponsor { id: string; name: string; logoUrl?: string; link?: string }

export interface ClubSponsor {
  id: string;
  name: string;
  logoUrl: string | null;
  link: string | null;
  position: number;
  places: SponsorPlace[];
}

/** Every division, team, tournament and event of the club, each marked `live` when a new place may be put on it. */
export interface PlaceTargets {
  /** `seasonId` (Part 4a): Offer again tells last year's season from this year's by it, never by a name two seasons can share. */
  divisions: { id: string; name: string; seasonId: string; seasonName: string; live: boolean }[];
  teams: { id: string; name: string; divisionName: string; seasonId: string; seasonName: string; live: boolean }[];
  /** `startDate`/`endDate` (§7a ruling 8): the "Shows on" picker's grey line, so two years of one event read apart — read
   *  only by `readPlaceTargets` (the picker's read), never by a read that just names places. */
  tournaments: { id: string; name: string; live: boolean; startDate?: string | null; endDate?: string | null }[];
  /** A club's own event (Stage 5D, S13): `live` = shown to everyone, not cancelled and not over, the only ones a new place may go on.
   *  `startsOn`/`endsOn` are the picker's grey line, read only by `readPlaceTargets`. `cancelled` tells a list which word a not-live
   *  one wears (", cancelled" or ", ended"). */
  events: { id: string; name: string; live: boolean; cancelled?: boolean; startsOn?: string | null; endsOn?: string | null }[];
}

export interface PackageItem { id: string; text: string }

export interface SponsorshipPackage {
  id: string;
  name: string;
  price: number;
  /** Where its deals show, in order (P1 A): 1–10 kinds, the same kind may repeat, the club once. One price covers them all. */
  places: SponsorPlaceKind[];
  /** = places[0], for the readers that still offer one place (Session B moves them onto `places`). */
  placeKind: SponsorPlaceKind;
  howMany: number | null;
  showsUntil: string | null;
  logoOnSite: boolean;
  items: PackageItem[];
  document: { name: string; size: number } | null;
  archivedAt: string | null;
}

export interface SponsorshipSettings {
  /** ⚖ GST/HST ASKED ONCE (Club seats Stage 2, ruling 6): the club's one registration, READ here — set only in Accounting ›
   *  Setup (or Settings › Money without Accounting), through `/api/admin/org-settings/gst-hst`. Invoice details shows it and
   *  never writes it (`parseSettingsPatch` ignores these keys; `saveSettings` leaves their columns alone). */
  registered: boolean;
  /** Stored without spaces: 812345678RT0001. */
  gstHstNumber: string | null;
  /** The day the registration took effect (mig 578), for the read line. */
  gstHstFrom: string | null;
  etransferTo: string | null;
  chequesPayableTo: string | null;
  paymentDueDays: number;
  contactName: string | null;
  contactEmail: string | null;
  /** org_public_site_content.mailing_address — the one column the offer email's foot and every invoice read. */
  mailingAddress: string | null;
}

export const EMPTY_SETTINGS: SponsorshipSettings = {
  registered: false, gstHstNumber: null, gstHstFrom: null, etransferTo: null, chequesPayableTo: null, paymentDueDays: 30,
  contactName: null, contactEmail: null, mailingAddress: null,
};

type Ok<T> = { ok: true; value: T } | { ok: false; error: string };

// ── When a sponsor shows ────────────────────────────────────────────────────────────────────────────

/**
 * A place shows through its last day: a whole DAY, inclusive, so it is there at 11:59 p.m. and gone at midnight. `today`
 * is the club's calendar day (YYYY-MM-DD, `tournamentToday`); a place with no last day never lapses.
 */
export const placeShowing = (p: Pick<SponsorPlace, 'endsOn'>, today: string): boolean => !p.endsOn || today <= p.endsOn;

/**
 * A place's KIND can show on a public page at all: a tournament place only on a plan that shows sponsors on tournament
 * pages (`tournamentSponsorsShow` — every plan with Sponsorships carries it today, so this is a safeguard against a plan
 * change). The counting function (mig 591) and the About filter ask the same.
 */
export const placeKindShows = (p: Pick<SponsorPlace, 'kind'>, tournamentsShow: boolean): boolean =>
  p.kind !== 'tournament' || tournamentsShow;

/** A place shows today: up through its last day, on a page that can show it (Club Website Stage 5C). */
export const placeShowsNow = (p: Pick<SponsorPlace, 'kind' | 'endsOn'>, today: string, tournamentsShow: boolean): boolean =>
  placeShowing(p, today) && placeKindShows(p, tournamentsShow);

/** A sponsor is "Showing" when one of its places shows; with no place at all it shows nowhere. */
export const sponsorShowing = (s: Pick<ClubSponsor, 'places'>, today: string, tournamentsShow: boolean): boolean =>
  s.places.some(p => placeShowsNow(p, today, tournamentsShow));

/** Up today, but only on tournament pages the plan does not show: "Not showing" with its own reason, never "Ended". */
export const showsOnlyWhereHidden = (s: Pick<ClubSponsor, 'places'>, today: string, tournamentsShow: boolean): boolean =>
  !tournamentsShow && s.places.some(p => placeShowing(p, today)) && !sponsorShowing(s, today, tournamentsShow);

/** A sponsor that came from a deal can't be removed here (round 1 tab 8). */
export const sponsorHasDeal = (s: Pick<ClubSponsor, 'places'>): boolean => s.places.some(p => p.source === 'deal');

/** A strip: every sponsor with a matching place showing today, in the list's order, at most `max`. */
function stripOf<T extends Pick<ClubSponsor, 'places' | 'position'>>(list: readonly T[], today: string, match: (p: SponsorPlace) => boolean, max: number): T[] {
  return [...list]
    .filter(s => s.places.some(p => match(p) && placeShowing(p, today)))
    .sort((a, b) => a.position - b.position)
    .slice(0, max);
}

/** The home strip: every sponsor with a club place showing, in the list's order, at most 20 (ask 11). */
export const homeStrip = <T extends Pick<ClubSponsor, 'places' | 'position'>>(list: readonly T[], today: string): T[] =>
  stripOf(list, today, p => p.kind === 'club', HOME_STRIP_MAX);

/**
 * A tournament's strip, at the foot of its Overview (Public tournament pages §7a): every sponsor with a place on THIS
 * tournament showing today, in the list's order, at most 20 (ruling 6). The tournament's own state is not asked: a
 * finished tournament keeps its sponsors until their last day (ruling 7). The plan gate is the caller's
 * (`tournamentSponsorsShow`), asked before the list is read.
 */
export const tournamentStrip = <T extends Pick<ClubSponsor, 'places' | 'position'>>(list: readonly T[], tournamentId: string, today: string): T[] =>
  stripOf(list, today, p => p.kind === 'tournament' && p.targetId === tournamentId, TOURNAMENT_STRIP_MAX);

/** The organizer's admin preview draws the same tiles with the links off (the host card's switch): no link, so a tile is
 *  plain, never a door out of the preview. */
export const sponsorsWithoutLinks = (list: readonly PublicSponsor[]): PublicSponsor[] =>
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- the link is the one field left out
  list.map(({ link: _link, ...rest }) => rest);

/** Whether a tournament place shows on any public page: the organization's plan carries the tournament branding gate
 *  (Board Ready Stage 6 ask 2; minimum Tournament Plus — the org's plan decides, no key of its own). */
export const tournamentSponsorsShow = (planId: OrgPlan | null | undefined): boolean =>
  !!planId && canUseAdvancedTournamentBranding({ planId });

/** How many sponsors show on one tournament today (a typed place or a deal's): the count its 20 is asked against. */
export const tournamentPlacesShowing = (list: readonly Pick<ClubSponsor, 'places'>[], tournamentId: string, today: string): number =>
  list.filter(s => s.places.some(p => p.kind === 'tournament' && p.targetId === tournamentId && placeShowing(p, today))).length;

/**
 * May the tournament's card change this business's name, logo and link (§7a ruling 3)? Only when its one place is this
 * tournament, typed, and it has no deal — `anyDeal` is the server's "a deal holds it, a withdrawn one too" (the same rule
 * that keeps a business from being removed). Everything else is Sponsorships'.
 */
export const tournamentCardOwnsDetails = (s: Pick<ClubSponsor, 'places'>, tournamentId: string, anyDeal: boolean): boolean =>
  !anyDeal && s.places.length === 1 && s.places[0].source === 'typed' && s.places[0].kind === 'tournament' && s.places[0].targetId === tournamentId;

/** How many club places show today, the Sponsors tab's "Showing N of 20 places on your home page." */
export const homePlacesShowing = (list: readonly Pick<ClubSponsor, 'places'>[], today: string): number =>
  list.filter(s => s.places.some(p => p.kind === 'club' && placeShowing(p, today))).length;

/**
 * A PLACE'S NAME, as the Sponsors tab and its "Shows on" pick list say it (Board Ready Stage 6, Part 1; round 1 tab 8):
 * "The club", "U9 division", "U11 Lions", "Spring Classic 2027" — and a finished tournament says so, "Spring Classic 2025,
 * finished" (Public tournament pages §7a ruling 7). A place whose division, team or tournament has gone is deleted with it
 * (mig 525's triggers), so a missing name is only ever a moment's race — said as the kind.
 */
export function placeName(p: Pick<SponsorPlace, 'kind' | 'targetId'>, t: PlaceTargets): string {
  if (p.kind === 'club') return 'The club';
  if (p.kind === 'division') {
    const d = t.divisions.find(x => x.id === p.targetId);
    return d ? `${d.name} division` : 'A division';
  }
  if (p.kind === 'team') return t.teams.find(x => x.id === p.targetId)?.name ?? 'A team';
  if (p.kind === 'event') { const x = t.events.find(y => y.id === p.targetId); return x ? eventName(x) : 'An event'; }
  const x = t.tournaments.find(y => y.id === p.targetId);
  return x ? tournamentName(x) : 'A tournament';
}

/** A tournament's name in a list: a finished one says so (§7a ruling 7). `placeName` and the "Shows on" picker ask it. */
export const tournamentName = (x: { name: string; live: boolean }): string => (x.live ? x.name : W.placeSaid.finished(x.name));

/** A club event's name in a list: one that is over or cancelled says so, as a finished tournament does (Stage 5D). */
export const eventName = (x: { name: string; live: boolean; cancelled?: boolean }): string =>
  x.live ? x.name : x.cancelled ? W.placeSaid.cancelled(x.name) : W.placeSaid.ended(x.name);

/** A tournament's dates, the grey line beneath its name in every list that picks one (§7a ruling 8; walk §585 call 1: the
 *  deal windows too), so two years of one event read apart. Empty without a start date. Only `readPlaceTargets` reads them. */
export const tournamentDates = (x: { startDate?: string | null; endDate?: string | null }): string =>
  formatEventDateRange(x.startDate, x.endDate, true) ?? '';

/** A club event's dates, the grey line beneath its name in the pick list (Stage 5D): the same line a tournament has. */
export const eventDates = (x: { startsOn?: string | null; endsOn?: string | null }): string =>
  tournamentDates({ startDate: x.startsOn, endDate: x.endsOn });

/** One or two places by name ("The club and Spring Classic 2026"), three or more as a count ("4 places") — ruling 8. */
export function placesSaid(names: readonly string[]): string {
  if (names.length >= 3) return W.placeSaid.count(names.length);
  // Two places that read alike (the same division name in two seasons) are counted, never written twice.
  if (names.length === 2) {
    if (names[0] === names[1]) return W.placeSaid.count(2);
    // A finished tournament (or an ended or cancelled event) goes second, so its tail can't read as a third item ("…, finished and U9 division").
    const tailed = (n: string) => TAILS.some(t => n.endsWith(t));
    const [a, b] = tailed(names[0]) && !tailed(names[1]) ? [names[1], names[0]] : names;
    return W.placeSaid.and(a, b);
  }
  return names[0] ?? '';
}
const TAILS = [W.placeSaid.finished(''), W.placeSaid.ended(''), W.placeSaid.cancelled('')];

/** Each place once: a typed place and a deal's on the same target are one place where it shows. */
export const onceEach = <P extends Pick<SponsorPlace, 'kind' | 'targetId'>>(places: readonly P[]): P[] =>
  [...new Map(places.map(p => [`${p.kind}:${p.targetId ?? ''}`, p])).values()];

/** Where a list says a sponsor shows: each place once, by name or as a count — the Sponsors tab's caption, the picker's line. */
export const placesNamed = (places: readonly Pick<SponsorPlace, 'kind' | 'targetId'>[], t: PlaceTargets): string =>
  placesSaid(onceEach(places).map(p => placeName(p, t)));

/** The latest last day among a sponsor's places (null = one of them has none), for its caption. */
export function lastDayOf(s: { places: readonly Pick<SponsorPlace, 'endsOn'>[] }): string | null {
  if (!s.places.length || s.places.some(p => !p.endsOn)) return null;
  return s.places.map(p => p.endsOn!).sort().at(-1) ?? null;
}

// ── The GST/HST number ──────────────────────────────────────────────────────────────────────────────

const GST_FORM = /^\d{9}RT\d{4}$/;
/** What was typed, without spaces or dashes, upper-cased: "81234 5678 rt0001" → "812345678RT0001". */
export const normalizeGstNumber = (raw: string): string => raw.replace(/[\s-]/g, '').toUpperCase();
export const isGstNumber = (raw: string): boolean => GST_FORM.test(normalizeGstNumber(raw));
/** "812345678RT0001" → "81234 5678 RT0001", the way the drawing writes it. */
export function formatGstNumber(stored: string): string {
  const n = normalizeGstNumber(stored);
  return GST_FORM.test(n) ? `${n.slice(0, 5)} ${n.slice(5, 9)} ${n.slice(9)}` : stored;
}

// ── Packages ────────────────────────────────────────────────────────────────────────────────────────

/** "1,000.00", "$1000", "1000" → 1000; null when it isn't money. */
export function parsePrice(raw: unknown): number | null {
  const s = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? raw.trim().replace(/^\$/, '').replace(/,/g, '') : '';
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const n = Math.round(Number(s) * 100) / 100;
  return n <= PACKAGE_PRICE_MAX ? n : null;
}

export interface PackageInput {
  name: string;
  price: number;
  places: SponsorPlaceKind[];
  howMany: number | null;
  showsUntil: string | null;
  logoOnSite: boolean;
  items: PackageItem[];
}

/**
 * A package's places as sent: 1–10 of the five kinds, the club at most once. An empty list is never sent (the last field
 * has no ✕), so it is a plain failure, as an unknown kind is.
 */
export function parsePackagePlaces(raw: unknown): Ok<SponsorPlaceKind[]> {
  if (!Array.isArray(raw) || raw.length === 0) return { ok: false, error: W.say.failed };
  if (raw.length > PACKAGE_PLACES_MAX) return { ok: false, error: W.pkg.errPlacesMax };
  const places: SponsorPlaceKind[] = [];
  for (const r of raw) {
    const k = SPONSOR_PLACE_KINDS.find(x => x === r);
    if (!k) return { ok: false, error: W.say.failed };
    places.push(k);
  }
  if (places.filter(k => k === 'club').length > 1) return { ok: false, error: W.pkg.errClubOnce };
  return { ok: true, value: places };
}

// ── A package's places in words (P1 A; drawing tab 2). One place reads exactly as before. ──

/** Each kind once, in the order first added, with whether it repeats. */
export function kindsOf(places: readonly SponsorPlaceKind[]): { kind: SponsorPlaceKind; many: boolean }[] {
  const seen = new Map<SponsorPlaceKind, number>();
  for (const k of places) seen.set(k, (seen.get(k) ?? 0) + 1);
  return [...seen].map(([kind, n]) => ({ kind, many: n > 1 }));
}

/** The hint under Shows on: one place = today's; several = "Each deal picks which division and which tournament. …". */
export function packagePlacesHint(places: readonly SponsorPlaceKind[]): string {
  if (places.length <= 1) return W.pkg.forHint[places[0] ?? 'division'];
  const which = kindsOf(places).flatMap(({ kind, many }) => (kind === 'club' ? [] : [W.pkg.pickWhich[kind][many ? 1 : 0]]));
  return W.pkg.placesHint(joinWithAnd(which));
}

/**
 * The logo switch's hint: one place = today's; several joined ("On your home page, the division’s pages and at the foot of
 * the tournament’s Overview, from …"). A tournament's phrase starts "at the foot", so it goes last.
 */
export function packageLogoHint(places: readonly SponsorPlaceKind[]): string {
  if (places.length <= 1) return W.pkg.logoHint[places[0] ?? 'division'];
  const kinds = kindsOf(places);
  const ordered = [...kinds.filter(k => k.kind !== 'tournament'), ...kinds.filter(k => k.kind === 'tournament')];
  const where = joinWithAnd(ordered.map(({ kind, many }) => W.pkg.logoWhere[kind][many ? 1 : 0]));
  return W.pkg.logoHintSeveral(ordered[0].kind === 'tournament' ? capitalFirst(where) : `On ${where}`);
}

/** "Your logo on our website (the home page, the division’s pages and the tournament’s page)"; one place = today's. */
export function packageLogoRead(places: readonly SponsorPlaceKind[]): string {
  if (places.length <= 1) return W.pkg.logoRead[places[0] ?? 'division'];
  return W.pkg.logoReadSeveral(joinWithAnd(kindsOf(places).map(({ kind, many }) => W.pkg.logoReadWhere[kind][many ? 1 : 0])));
}

/** The Packages row's grey line: one place = today's; two = "Logo on the home page and the tournament’s page"; three or more counted. */
export function packageLogoCaption(places: readonly SponsorPlaceKind[]): string {
  if (places.length <= 1) return W.pkg.logoCaption[places[0] ?? 'division'];
  if (places.length >= 3) return W.pkg.logoCaptionCount(places.length);
  return W.pkg.logoCaptionSeveral(joinWithAnd(kindsOf(places).map(({ kind, many }) => W.pkg.logoReadWhere[kind][many ? 1 : 0])));
}

/** A place's key in a set of found targets (`targetsFound`): "division:<id>". */
export const targetKey = (kind: SponsorPlaceKind, targetId: string): string => `${kind}:${targetId}`;

/** Shows on in one cell (P6 A): "A house-league division", "The club and a tournament", "3 places" (two of a kind: "2 places"). */
export function packagePlacesSaid(places: readonly SponsorPlaceKind[]): string {
  if (places.length === 2 && places[0] !== places[1]) {
    const second = W.pkg.kindLabel[places[1]];
    return W.placeSaid.and(W.pkg.kindLabel[places[0]], second.charAt(0).toLowerCase() + second.slice(1));
  }
  return placesSaid(places.map(k => W.pkg.kindLabel[k]));
}

const capitalFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const newItemId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `i${Math.random().toString(36).slice(2)}`);

/** A package as typed (the create window, or one field changed in the record window merged over the stored one). */
export function parsePackageInput(b: Record<string, unknown>): Ok<PackageInput> {
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name || name.length > PACKAGE_NAME_MAX) return { ok: false, error: W.pkg.errName };
  const price = parsePrice(b.price);
  if (price == null) return { ok: false, error: W.pkg.errPrice };
  const places = parsePackagePlaces(b.places);
  if (!places.ok) return places;
  let howMany: number | null = null;
  if (b.howMany !== null && b.howMany !== undefined && b.howMany !== '') {
    const n = typeof b.howMany === 'number' ? b.howMany : Number(String(b.howMany).trim());
    if (!Number.isInteger(n) || n < 1 || n > PACKAGE_HOW_MANY_MAX) return { ok: false, error: W.pkg.errHowMany };
    howMany = n;
  }
  const until = typeof b.showsUntil === 'string' ? b.showsUntil.trim() : '';
  if (until && !isCalendarDate(until)) return { ok: false, error: W.sponsor.errLastDay };
  const rawItems = Array.isArray(b.items) ? b.items : [];
  if (rawItems.length > PACKAGE_ITEMS_MAX) return { ok: false, error: W.pkg.errItems };
  const items: PackageItem[] = [];
  for (const it of rawItems) {
    const r = (it ?? {}) as Record<string, unknown>;
    const text = typeof r.text === 'string' ? r.text.trim() : '';
    if (!text || text.length > PACKAGE_ITEM_MAX) return { ok: false, error: W.pkg.errItem };
    const id = typeof r.id === 'string' && /^[\w-]{1,64}$/.test(r.id) ? r.id : newItemId();
    items.push({ id, text });
  }
  return { ok: true, value: { name, price, places: places.value, howMany, showsUntil: until || null, logoOnSite: b.logoOnSite !== false, items } };
}

/** What has taken a package's places (Part 2 counts the deals: paid, invoiced and offered — ask 7). */
export interface PackageTaken { paid: number; invoiced: number; offered: number }
export const NOTHING_TAKEN: PackageTaken = { paid: 0, invoiced: 0, offered: 0 };
export const takenCount = (t: PackageTaken): number => t.paid + t.invoiced + t.offered;
/** Full = every place is paid, invoiced or offered (ask 7). No limit is never full. */
export const packageFull = (p: Pick<SponsorshipPackage, 'howMany'>, t: PackageTaken): boolean => p.howMany != null && takenCount(t) >= p.howMany;

// ── Sponsors ────────────────────────────────────────────────────────────────────────────────────────

export interface TypedPlaceInput { id?: string; kind: SponsorPlaceKind; targetId: string | null; endsOn: string | null }
export interface SponsorInput { name: string; link: string | null; logoUrl: string | null; places: TypedPlaceInput[] }

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * A tournament-only organization's Sponsors page (Public tournament pages Part 3, ruling 2): "Shows on" offers only its
 * tournaments, so every place saved there is a tournament — except one the sponsor already has (a club place kept from a
 * plan the organization has since left), which is sent back on each save and stays until it is taken off.
 */
export const placesFitTournamentList = (
  before: Pick<ClubSponsor, 'places'> | null, typed: readonly Pick<TypedPlaceInput, 'kind' | 'targetId'>[],
): boolean => typed.every(p => p.kind === 'tournament' || !!before?.places.some(b => b.kind === p.kind && b.targetId === p.targetId));

/** A sponsor as typed: its name, link and logo, and its TYPED places (a deal's place is the deal's, never sent here). */
export function parseSponsorInput(b: Record<string, unknown>): Ok<SponsorInput> {
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  if (!name || name.length > SPONSOR_NAME_MAX) return { ok: false, error: W.sponsor.errName };
  const link = checkLink(b.link);
  if (!link.ok) return { ok: false, error: W.sponsor.errLink };
  const logoUrl = typeof b.logoUrl === 'string' && b.logoUrl.trim() ? b.logoUrl.trim() : null;
  const raw = Array.isArray(b.places) ? b.places : [];
  if (raw.length > 50) return { ok: false, error: W.say.failed };
  const places: TypedPlaceInput[] = [];
  const seen = new Set<string>();
  for (const p of raw) {
    const r = (p ?? {}) as Record<string, unknown>;
    const kind = SPONSOR_PLACE_KINDS.find(k => k === r.kind);
    if (!kind) return { ok: false, error: W.say.failed };
    const targetId = kind === 'club' ? null : typeof r.targetId === 'string' && UUID.test(r.targetId) ? r.targetId : null;
    if (kind !== 'club' && !targetId) return { ok: false, error: W.sponsor.errTarget };
    const endsOn = typeof r.endsOn === 'string' && r.endsOn.trim() ? r.endsOn.trim() : null;
    if (endsOn && !isCalendarDate(endsOn)) return { ok: false, error: W.sponsor.errLastDay };
    const key = `${kind}:${targetId ?? ''}`;
    if (seen.has(key)) return { ok: false, error: W.sponsor.errTwice };
    seen.add(key);
    places.push({ ...(typeof r.id === 'string' && UUID.test(r.id) ? { id: r.id } : {}), kind, targetId, endsOn });
  }
  return { ok: true, value: { name, link: link.value, logoUrl, places } };
}

// ── Invoice details ─────────────────────────────────────────────────────────────────────────────────

const optText = (raw: unknown, max: number): string | null | false => {
  if (raw === null || raw === undefined) return null;
  if (typeof raw !== 'string') return false;
  const t = raw.trim();
  if (!t) return null;
  return t.length <= max ? t : false;
};

/** One or more Invoice details fields, as typed. Only the keys present change. */
export function parseSettingsPatch(b: Record<string, unknown>, current: SponsorshipSettings): Ok<SponsorshipSettings> {
  const next = { ...current };
  if ('mailingAddress' in b) {
    const v = optText(b.mailingAddress, 300);
    if (v === false) return { ok: false, error: W.invoice.errMailing };
    next.mailingAddress = v;
  }
  // GST/HST is not Invoice details' to change (Club seats Stage 2, ruling 6): `registered` and `gstHstNumber` are ignored, so
  // a stale window can never write back over Setup's answer.
  for (const key of ['etransferTo', 'contactEmail'] as const) {
    if (!(key in b)) continue;
    const e = checkEmail(b[key]);
    if (!e.ok) return { ok: false, error: W.invoice.errEmail };
    next[key] = e.value;
  }
  for (const key of ['chequesPayableTo', 'contactName'] as const) {
    if (!(key in b)) continue;
    const v = optText(b[key], 120);
    if (v === false) return { ok: false, error: W.say.failed };
    next[key] = v;
  }
  if ('paymentDueDays' in b) {
    const raw = typeof b.paymentDueDays === 'number' ? String(b.paymentDueDays) : String(b.paymentDueDays ?? '').trim();
    const n = /^\d+$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isInteger(n) || n < 0 || n > PAYMENT_DUE_MAX) return { ok: false, error: W.invoice.errDue };
    next.paymentDueDays = n;
  }
  return { ok: true, value: next };
}

/** The checklist's first row is done once a mailing address is set — the one fact an offer waits on (ask 13). */
export const invoiceDetailsDone = (s: Pick<SponsorshipSettings, 'mailingAddress'>): boolean => !!s.mailingAddress;
