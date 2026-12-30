import { formatRecordDay, orgDayKey, tournamentNow, tournamentToday } from './timezone';

/**
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 * IS A HOUSE-LEAGUE SEASON'S FORM OPEN? — ONE ANSWER (Club Tier Stage 9b-1, Part 4; owner S2·b "the dates run the form",
 * 2026-10-25 Close / Reopen until…; words HOUSE_LEAGUE_STAGE9B1_COPY.md §5.2–§5.3 and §12).
 *
 * The STATUS says whether the convenor has opened registration (and not closed it); the DATES say when the form runs.
 * Both together, read in the club's wall clock with the stored-as-typed convention (the forms store the time as typed
 * with a literal Z, so the first sixteen characters ARE the club's time — never re-zoned):
 *
 *   notSet      getting ready, no form dates yet            draft
 *   draft       getting ready, dates set                    draft
 *   opensAhead  opened, the open time is still ahead        registration_open
 *   open        taking sign-ups                             registration_open
 *   closedByDate  opened, the close time has passed         registration_open   ("Closed Aug 1")
 *   closedByYou   the convenor pressed Close registration   registration_closed ("You closed registration on Oct 3")
 *   ended       under way or finished                       active / completed / archived
 *
 * The register route, the register page, the season's public page, the club home's Open now, the season page and the
 * home's line all read this, so no surface can say "open" while another refuses. Pure; tested in
 * tests/unit/league-registration-state.test.ts.
 * ══════════════════════════════════════════════════════════════════════════════════════════════
 */

export type RegState = 'notSet' | 'draft' | 'opensAhead' | 'open' | 'closedByDate' | 'closedByYou' | 'ended';

export type RegDated = {
  status: string;
  registrationOpenAt: string | null;
  registrationCloseAt: string | null;
  /** When the convenor closed it (a real moment, mig 363). */
  registrationClosedAt?: string | null;
};

/**
 * The club's wall clock as the stored times read: "2026-10-25T14:05". A public page passes its club's zone
 * (`clubWallClock(undefined, orgTimeZone(org))`) as `nowWall`; a caller that names neither reads Toronto's clock, as before.
 */
export function clubWallClock(now?: { date: string; time: string }, timeZone?: string): string {
  now ??= tournamentNow(undefined, timeZone);
  return `${now.date}T${now.time.slice(0, 5)}`;
}

/** A stored time as the club's wall clock. A date with no time opens at the start of its day and closes at its end. */
const wall = (v: string | null | undefined, end = false) =>
  (v && v.length >= 16 ? v.slice(0, 16) : v && v.length >= 10 ? `${v.slice(0, 10)}T${end ? '23:59' : '00:00'}` : null);

export function registrationState(season: RegDated, nowWall: string = clubWallClock()): RegState {
  const opens = wall(season.registrationOpenAt), closes = wall(season.registrationCloseAt, true);
  switch (season.status) {
    case 'draft': return opens && closes ? 'draft' : 'notSet';
    case 'registration_open':
      if (opens && nowWall < opens) return 'opensAhead';
      if (closes && nowWall > closes) return 'closedByDate';
      return 'open';
    case 'registration_closed': return 'closedByYou';
    default: return 'ended';
  }
}

/** Does the form take a sign-up right now? */
export function takesSignups(season: RegDated, nowWall: string = clubWallClock()): boolean {
  return registrationState(season, nowWall) === 'open';
}

/** Registration is open, or opened ahead of its date: the convenor has opened it and nothing has closed it. */
export const isRegistrationOpened = (state: RegState): boolean => state === 'open' || state === 'opensAhead';

/**
 * Did this save OPEN registration (mig 682 stamps the moment)? Open registration, Reopen registration, or a new close date on a
 * season whose close date had passed. The form's own clock reaching its open time is not a save, and stamps nothing.
 */
export function registrationJustOpened(before: RegDated, after: RegDated, nowWall: string = clubWallClock()): boolean {
  return !isRegistrationOpened(registrationState(before, nowWall)) && isRegistrationOpened(registrationState(after, nowWall));
}

/**
 * Which page the season's public address shows (House league §0k P1, owner 2026-11-04): the sign-up page while the form
 * opens soon or takes sign-ups, and the season's own page — its dates, its standings, its schedule — from the day
 * registration closes (the club closed it, or its close date passed), through playing, ended and finished.
 */
export type SeasonPageShape = 'signup' | 'season';
export function seasonPageShape(season: RegDated, nowWall: string = clubWallClock()): SeasonPageShape {
  const state = registrationState(season, nowWall);
  return state === 'opensAhead' || state === 'open' ? 'signup' : 'season';
}

/**
 * Does the public side promote the early bird for this season? While the form takes sign-ups, and while it is still
 * ahead of opening (families see the discount before the door opens: that is when it entices), but not once registration
 * is closed, and not when the form would open only after the early-bird day (nobody could sign up at that price).
 */
export function promotesEarlyBird(season: RegDated & { earlyBirdUntil: string | null }, nowWall: string = clubWallClock()): boolean {
  if (!season.earlyBirdUntil) return false;
  const state = registrationState(season, nowWall);
  if (state === 'open') return true;
  return state === 'opensAhead' && season.registrationOpenAt != null
    && season.registrationOpenAt.slice(0, 10) <= season.earlyBirdUntil.slice(0, 10);
}

/** A stored day as the club reads it (copy §0): "Jun 1", and "Jun 1, 2028" only when the year is not this year. */
export function clubDay(v: string, today?: string, timeZone?: string): string {
  today ??= tournamentToday(undefined, timeZone);
  // A stored day's own date part (a season date is written as a day): never re-zoned, as before.
  return formatRecordDay(v.slice(0, 10), today, timeZone);
}

/** A stored day in a line, its year judged against the club's day that `nowWall` names (the club's now, in its zone). */
const dayIn = (v: string | null | undefined, nowWall: string) => (v ? clubDay(v, nowWall.slice(0, 10)) : null);

/** The refusal a family reads when the form can't take a sign-up (copy §12), or null when it can. */
export function registrationRefusal(season: RegDated, nowWall: string = clubWallClock()): string | null {
  switch (registrationState(season, nowWall)) {
    case 'open': return null;
    case 'opensAhead':
    case 'draft':
    case 'notSet': return 'Registration for this season isn’t open yet.';
    case 'closedByDate':
    case 'closedByYou': return 'Registration for this season has closed.';
    default: return 'This season is no longer taking registrations.';
  }
}

/** The staff pill and the public chip (copy §5.3): "Opens Jun 1" · "Registration open" · "Closed Aug 1" · "Registration closed". */
export function registrationChip(season: RegDated, nowWall: string = clubWallClock()): string | null {
  switch (registrationState(season, nowWall)) {
    case 'opensAhead': return `Opens ${dayIn(season.registrationOpenAt, nowWall)}`;
    case 'open': return 'Registration open';
    case 'closedByDate': return `Closed ${dayIn(season.registrationCloseAt, nowWall)}`;
    case 'closedByYou': return 'Registration closed';
    default: return null;
  }
}

/** The public season page's line under its chip (copy §5.3). It never says who closed it. */
export function publicRegistrationLine(season: RegDated, nowWall: string = clubWallClock()): string | null {
  switch (registrationState(season, nowWall)) {
    case 'opensAhead': return `Registration opens ${dayIn(season.registrationOpenAt, nowWall)}.`;
    case 'open': return season.registrationCloseAt ? `Registration closes ${dayIn(season.registrationCloseAt, nowWall)}.` : null;
    case 'closedByDate': return `Registration closed ${dayIn(season.registrationCloseAt, nowWall)}.`;
    case 'closedByYou': return 'Registration for this season has closed.';
    default: return null;
  }
}

/**
 * The Registration block's dates row (copy §5.2): the value, the line under it, and which door it offers. `timeZone` is the
 * club's, for the day the convenor pressed Close (a real moment); omitted = Toronto.
 */
export function registrationDatesRow(season: RegDated, nowWall: string = clubWallClock(), timeZone?: string):
  { value: string; sub: string | null; door: 'set' | 'close' | 'reopen' | null } {
  const day = (v: string | null | undefined) => dayIn(v, nowWall);
  const range = [day(season.registrationOpenAt), day(season.registrationCloseAt)].filter(Boolean).join(' – ');
  switch (registrationState(season, nowWall)) {
    case 'notSet': return { value: range || 'Not set', sub: 'Set when the form opens and closes.', door: 'set' };
    case 'draft': return { value: range, sub: `The form opens on ${day(season.registrationOpenAt)} once you open registration.`, door: null };
    case 'opensAhead': return { value: range, sub: `Opens ${day(season.registrationOpenAt)}.`, door: 'close' };
    case 'open': return { value: range || 'No dates set', sub: season.registrationCloseAt ? `Open until ${day(season.registrationCloseAt)}.` : 'Open until you close it.', door: 'close' };
    case 'closedByDate': return { value: `Closed ${day(season.registrationCloseAt)}`, sub: 'The close date passed.', door: 'reopen' };
    case 'closedByYou': {
      const on = season.registrationClosedAt ? clubDay(orgDayKey(season.registrationClosedAt, timeZone), nowWall.slice(0, 10)) : null;
      return {
        value: on ? `You closed registration on ${on}.` : 'You closed registration.',
        sub: season.registrationCloseAt ? `The close date was ${day(season.registrationCloseAt)}.` : null,
        door: 'reopen',
      };
    }
    default: return { value: range || 'Not set', sub: null, door: null };
  }
}
