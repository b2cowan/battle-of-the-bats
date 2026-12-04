/**
 * THE SPONSOR REPORT — THE RULES (Club Website Enhancements Stage 5, Session 5C; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"; drawing tabs 6, 7, 8 and 9). Pure and client-safe: the server builds the Report tab's read and the sponsor's
 * one page here from the database's one sum (`club_sponsor_count_totals`, mig 593), and the tests hold the rules.
 *
 *   · S6: plain counts, "Counting since {date}", no rate, never a bare zero — a dash always carries its reason.
 *   · S7: "Counting since" for a place = max(the place's made day, the club's `began_on`); no start-date field. Known
 *     limit: a moved or reopened place restarts.
 *   · S9: two groups, "Counted" and "Not counted".
 *   · S10: one fiscal year at a time, each sponsor's own run inside it.
 *   · Opens belong to the PAGE (mig 591's fan-out): a row says when its opens are shared and the report has NO page-open
 *     total across sponsors. One sponsor's own opens across its own pages are added (each open of a page credited that
 *     sponsor once) — the sponsor's page's Total.
 *   · A report names that sponsor only: never another sponsor, a person, a time of day or a visitor (nothing about one
 *     exists to name).
 *   · A tournament place on a plan without sponsors on tournament pages shows nowhere and is never counted (S16, tab 9).
 */
import { onceEach, placeKindShows, placeName, placeShowing, placeShowsNow, type PlaceTargets, type SponsorPlace, type SponsorPlaceKind } from './club-sponsorships';
import { SPONSORSHIPS_WORDS as W } from './club-sponsorships-words';
import type { SponsorCountSurface } from './club-sponsor-counting';
import { fiscalYearOf, fiscalYearOptions, nextFiscalYear, type FiscalSetting, type FiscalYearOption } from './club-fiscal-year';

/** One row of the database's one sum (mig 593): a sponsor's counts on one page over the days asked. */
export interface CountTotal {
  sponsorId: string;
  surface: SponsorCountSurface;
  targetId: string | null;
  opens: number;
  clicks: number;
  firstDay: string;
  lastDay: string;
  shared: boolean;
}

/** A place as the report reads it: the shipped place and the Toronto day it was made (S7). */
export type ReportPlace = Pick<SponsorPlace, 'kind' | 'targetId' | 'endsOn'> & { madeOn: string };

export interface ReportSponsor {
  id: string;
  name: string;
  logoUrl: string | null;
  position: number;
  /** It has a web address to click (/legal 5C SHOULD 5: with none, its clicks are always zero, and the dash says why). */
  hasLink: boolean;
  places: ReportPlace[];
}

export interface ReportYear { key: string; name: string; firstDay: string; lastDay: string; current: boolean }

export interface ReportInput {
  year: ReportYear;
  today: string;
  /** The Toronto day the club's first note was counted; null before then. */
  beganOn: string | null;
  sponsors: readonly ReportSponsor[];
  totals: readonly CountTotal[];
  targets: PlaceTargets;
  /** The plan shows sponsors on tournament pages (`tournamentSponsorsShow`). */
  tournamentsShow: boolean;
}

/** Why a row has no figures. A dash never stands alone (S6). */
export type RowReason = 'no_opens_yet' | 'no_opens' | 'ended_before_counting' | 'not_showing';

export interface ReportRow {
  sponsorId: string;
  name: string;
  logoUrl: string | null;
  /** "The club", "U9 Rookie division", "2 places" — places by name only when there is one (drawing R5: never wraps). */
  showsOn: string;
  opens: number;
  clicks: number;
  /** Another sponsor was credited the same page's opens on some day of the year. */
  shared: boolean;
  /** It has a web address to click: a dash in Clicked says "No website address to click" when it has none. */
  hasLink: boolean;
  /** S7; null for a row that was never counted. */
  since: string | null;
  /** Every place it had this year has ended (or gone): the row is dimmed. */
  ended: boolean;
  /** The last of its places' last days, when every one of them had one. */
  lastDay: string | null;
  /** Set when opens are 0: the dash's reason. */
  reason: RowReason | null;
}

export type ReportState =
  /** The club's first note has not arrived yet. */
  | 'not_started'
  /** A fiscal year that ended before counting began, or one with nothing counted in it. */
  | 'nothing_counted'
  /** No sponsor showing this year: a way to the Sponsors tab. */
  | 'no_sponsors'
  | 'report';

export interface SponsorReport {
  state: ReportState;
  beganOn: string | null;
  figures: {
    /** Clicks this year across every sponsor (clicks credit one sponsor each, so they add). */
    clicks: number;
    /** Sponsors counted: on the current year, of those showing today; on a past year, the Counted group's size. */
    counted: number;
    /** Sponsors showing today, gate-aware; null on a past year (the caption is left off). */
    showing: number | null;
  };
  counted: ReportRow[];
  notCounted: ReportRow[];
}

/** A count as the report writes it: "1,512". */
export const countSaid = (n: number): string => new Intl.NumberFormat('en-CA').format(n);

const maxDay = (a: string, b: string) => (a > b ? a : b);
const minDay = (a: string, b: string) => (a < b ? a : b);

/** The place was up on some day between two days, inclusive. */
const upBetween = (p: ReportPlace, from: string, to: string): boolean =>
  from <= to && p.madeOn <= to && (!p.endsOn || p.endsOn >= from);

/** "Counting since" for one place (S7). */
const placeSince = (p: Pick<ReportPlace, 'madeOn'>, beganOn: string): string => maxDay(p.madeOn, beganOn);

/** The surfaces a page-count credits a place on — the sponsor's page lists pages, never places. */
const SURFACE_ORDER: Record<SponsorCountSurface, number> = { home: 0, about: 1, division: 2, tournament: 3, event: 4 };

/** A place's name for "Shows on" when its sponsor has no places left (all removed): from its counted pages. */
function surfaceAsPlace(t: CountTotal, targets: PlaceTargets): string {
  if (t.surface === 'home') return placeName({ kind: 'club', targetId: null }, targets);
  if (t.surface === 'about') return W.sponsorPage.about;
  return placeName({ kind: t.surface as SponsorPlaceKind, targetId: t.targetId }, targets);
}

function showsOnOf(places: readonly ReportPlace[], totals: readonly CountTotal[], targets: PlaceTargets): string {
  const named = onceEach(places);
  if (named.length === 1) return placeName(named[0], targets);
  if (named.length > 1) return W.placeSaid.count(named.length);
  const pages = [...new Set(totals.map(t => `${t.surface}:${t.targetId ?? ''}`))];
  if (pages.length === 1) return surfaceAsPlace(totals[0], targets);
  return pages.length > 1 ? W.placeSaid.count(pages.length) : W.sponsors.shownNowhere;
}

/** The Report tab's read for one fiscal year (S10). */
export function buildSponsorReport(input: ReportInput): SponsorReport {
  const { year, today, beganOn, sponsors, totals, targets, tournamentsShow } = input;
  const bySponsor = new Map<string, CountTotal[]>();
  for (const t of totals) {
    const list = bySponsor.get(t.sponsorId);
    if (list) list.push(t); else bySponsor.set(t.sponsorId, [t]);
  }
  // The days of this year counting could have reached: from the day it began (or the year's first) to today (or the
  // year's last). Empty when counting had not begun by the year's end.
  const countFrom = beganOn ? maxDay(year.firstDay, beganOn) : null;
  const countTo = minDay(year.lastDay, today);

  const counted: ReportRow[] = [];
  const notCounted: ReportRow[] = [];
  let showingToday = 0;
  let countedToday = 0;
  for (const s of [...sponsors].sort((a, b) => a.position - b.position)) {
    const mine = bySponsor.get(s.id) ?? [];
    const inYear = s.places.filter(p => upBetween(p, year.firstDay, year.lastDay));
    if (!inYear.length && !mine.length) continue;
    const countable = inYear.filter(p => placeKindShows(p, tournamentsShow));
    const reachable = countFrom ? countable.filter(p => upBetween(p, countFrom, countTo)) : [];
    const opens = mine.reduce((n, t) => n + t.opens, 0);
    const clicks = mine.reduce((n, t) => n + t.clicks, 0);
    const showsNow = year.current && s.places.some(p => placeShowsNow(p, today, tournamentsShow));
    const ended = !inYear.some(p => placeShowing(p, today));
    const lastDay = inYear.length && inYear.every(p => p.endsOn) ? inYear.map(p => p.endsOn!).reduce(maxDay) : null;
    const isCounted = mine.length > 0 || reachable.length > 0;
    // S7's place day, but never later than the first day it was really counted: a deal's place is deleted and made again
    // when the deal goes down and comes back, and its earlier counts stay with the sponsor (/review 5C).
    const placeStart = reachable.length && beganOn ? reachable.map(p => placeSince(p, beganOn)).reduce(minDay) : null;
    const firstCounted = mine.length ? mine.map(t => t.firstDay).reduce(minDay) : null;
    const since = !isCounted ? null : [placeStart, firstCounted].filter((d): d is string => !!d).reduce(minDay);
    const endedBefore = !!countFrom && inYear.length > 0 && inYear.every(p => !!p.endsOn && p.endsOn < countFrom);
    // "yet" only while more can come: an ended placement, a finished year, or a row with clicks but no open reads plainly.
    const reason: RowReason | null = opens > 0 ? null
      : isCounted ? (clicks > 0 || ended || !year.current ? 'no_opens' : 'no_opens_yet')
      : endedBefore ? 'ended_before_counting'
      : 'not_showing';
    const row: ReportRow = {
      sponsorId: s.id, name: s.name, logoUrl: s.logoUrl, showsOn: showsOnOf(inYear, mine, targets),
      opens, clicks, shared: mine.some(t => t.shared), hasLink: s.hasLink, since, ended: ended && reason !== 'not_showing', lastDay, reason,
    };
    (isCounted ? counted : notCounted).push(row);
    if (showsNow) {
      showingToday += 1;
      if (isCounted) countedToday += 1;
    }
  }

  const figures = {
    clicks: counted.reduce((n, r) => n + r.clicks, 0),
    counted: year.current ? countedToday : counted.length,
    showing: year.current ? showingToday : null,
  };
  const empty = !counted.length && !notCounted.length;
  // A current year can never end before counting began, so this order is the whole rule. A year still to come, or a
  // finished one where nothing was counted, says nothing was counted in it (/review 5C: never a row of false reasons).
  const state: ReportState = empty && year.current ? 'no_sponsors'
    : !beganOn ? 'not_started'
    : empty || year.lastDay < beganOn || year.firstDay > today || (!year.current && !counted.length) ? 'nothing_counted'
    : 'report';
  return { state, beganOn, figures, counted, notCounted };
}

/**
 * The Year pill's years (S10; the Deals pill's rule): the year today falls in, every year from the one counting began
 * in, and the year on screen (a year picked on another money tab is remembered across them, so a year before counting
 * can arrive here — it then says nothing was counted in it).
 */
export function reportYears(setting: FiscalSetting, today: string, onScreen: string, beganOn: string | null): FiscalYearOption[] {
  const current = fiscalYearOf(today, setting);
  // fiscalYearOptions lists a year it is told has something on it; every counted year and the one on screen are.
  const shown: Record<string, number> = { [onScreen]: 1 };
  for (let y = beganOn ? fiscalYearOf(beganOn, setting) : current; y.key <= current.key; y = nextFiscalYear(y, setting)) shown[y.key] = 1;
  return fiscalYearOptions(setting, today, shown).filter(y => y.current || shown[y.key]);
}

// ── The sponsor's one page (drawing tab 7; S12 A, S18 A) ────────────────────────────────────────────────────────────

export interface SponsorPage {
  /** That sponsor's own pages, in order: home, About, divisions, tournaments. Nothing about another sponsor. */
  /** `key`: the page itself (two removed divisions read alike but are two lines). */
  lines: { key: string; label: string; opens: number; clicks: number }[];
  total: { opens: number; clicks: number };
  /** "Counted from {from} to {to}": the sponsor's own counting since (never before the year), to today, the year's end or
   *  an ended placement's last day, whichever comes first. */
  from: string | null;
  to: string;
  /** Nothing to hand over: Print is off (a paying sponsor is never given an empty page). */
  empty: boolean;
}

/** A page's name on the sponsor's page: "The club’s home page", "Spring Classic tournament page". */
export function pageLabel(t: Pick<CountTotal, 'surface' | 'targetId'>, targets: PlaceTargets): string {
  const P = W.sponsorPage;
  if (t.surface === 'home') return P.home;
  if (t.surface === 'about') return P.about;
  if (t.surface === 'division') {
    const d = targets.divisions.find(x => x.id === t.targetId);
    return d ? P.division(d.name) : P.divisionGone;
  }
  if (t.surface === 'event') {
    const e = targets.events.find(y => y.id === t.targetId);
    return e ? P.event(e.name) : P.eventGone;
  }
  const x = targets.tournaments.find(y => y.id === t.targetId);
  return x ? P.tournament(x.name) : P.tournamentGone;
}

export function buildSponsorPage(row: Pick<ReportRow, 'since' | 'ended' | 'lastDay'> | null, mine: readonly CountTotal[], targets: PlaceTargets, year: Pick<ReportYear, 'firstDay' | 'lastDay'>, today: string): SponsorPage {
  const sorted = [...mine].sort((a, b) => SURFACE_ORDER[a.surface] - SURFACE_ORDER[b.surface]
    || pageLabel(a, targets).localeCompare(pageLabel(b, targets)));
  const lines = sorted.map(t => ({ key: `${t.surface}:${t.targetId ?? ''}`, label: pageLabel(t, targets), opens: t.opens, clicks: t.clicks }));
  const total = { opens: lines.reduce((n, l) => n + l.opens, 0), clicks: lines.reduce((n, l) => n + l.clicks, 0) };
  const from = row?.since ? maxDay(row.since, year.firstDay) : null;
  const end = minDay(today, year.lastDay);
  const to = row?.ended && row.lastDay ? minDay(end, row.lastDay) : end;
  return { lines, total, from, to, empty: total.opens + total.clicks === 0 };
}
