'use client';
/**
 * THE CLUB CALENDAR'S VIEWS (Club Tier Stage 6b, specimen 5 — hub K4MPu4ni53Ct7yrDcmWJd9 v64; redrawn to the calendar
 * recipe by Stage 6c, v78 — table standard §11): Week, List, Month, the phone's stacked week, and the read window. They
 * draw what `lib/club-calendar-view.ts` decides and hold no state; the page keeps the cursor, the view and the filters.
 *
 *   Week   — seven columns of booking chips: the RANGE ("5:30–7:30 p.m." — on a club-wide page the question is overlap,
 *            so the end matters, R9), who and what, where. A clashing booking carries the amber mark; one that only MAY
 *            clash (a facility unset) is drawn dashed. Each column headed "Tue, Oct 20"; today's "Today · Sat, Oct 10" (C7).
 *   List   — THE ROW LIST (6c Ask 5 — the admin kit's `ClubRow`, the portal's row in the admin kit, which the tournament's
 *            Day already wears; A41 answered): a band per day ("Tue, Oct 20", "Today · Sat, Oct 10"), no count on a band
 *            (the amber pill counts the week's clashes and each row says its own); a row's lead the time range, its one
 *            lead mark the team's swatch, its title "14U AA · Practice" / "Reds vs Blues", its caption where (with the
 *            program's word where more than one program shows), 6a's clash line under the place, the chevron, the whole
 *            row opening the read window. It replaced a table whose columns answered no column question. A computer's
 *            alone: on a phone it would be Week's stack again, so the page draws Week there (owner 2026-10-09, §288 W4).
 *   Month  — a count per day and an amber mark where a day has a clash (R2 — a club's day can hold twenty bookings); a day
 *            opens its List (its Week on a phone). A called-off booking is not in the count.
 *   Phone  — the coach's stack (C13): one frame per day with its heading inside, bookings as hairlined rows with the
 *            team's colour rail, the clash line, the chevron; a run of empty days is one dashed line; an empty TODAY is
 *            never folded into it. Each day with bookings carries `cal-day-<date>`, where Month's day scrolls to.
 *   Window — the booking, read-only (D3: no pencil): When, Where (address under it), the state when it is called off, the
 *            team and its head coach (or the season, or the tournament), then "Clashes with" as ONE white block with an
 *            amber edge. The foot's door, in olive text. ⚠ No "Done": a record window's × — a phone's ← — closes it (the
 *            2026-10-09 rulings took Close / Done out of record windows).
 *
 * ⚖ NOTHING HIDDEN (6c Ask 9, C9): a cancelled booking and a postponed league game are drawn struck through and dimmed,
 * with their word ("Cancelled"; "Postponed" in amber); never flagged as a clash.
 */
import { createContext, useContext } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ChevronRight, Clock, CloudRain } from 'lucide-react';
import KitDialog from './KitDialog';
import VenueName from './VenueName';
import { ClubRow, ClubRowBand, ClubRowList, RepChip, repKit } from './RepKit';
import { useTournament } from '@/lib/tournament-context';
import { useOrg } from '@/lib/org-context';
import { WEEK_EMPTY_SUFFIX, groupWeekDays } from '@/lib/coach-schedule-phone';
import { tournamentToday } from '@/lib/timezone';
import { CLOSE_WORDS } from '@/lib/place-closure-window';
import { STATE_WORDS, WEEKDAY_HEADS, dayHeading, dayOfMonth, dayWords, monthCells, monthWords, weekDays } from '@/lib/calendar-recipe';
import { pluralize } from '@/lib/utils';
import {
  CALENDAR_WORDS as W, KIND_EYEBROW, PROGRAM_TAG, byDay, clashLineWords, clashPairCount, dayLong,
  otherTimeWords, timeWords, whereWords,
  type CalendarBooking,
} from '@/lib/club-calendar-view';
import cal from './ClubCalendar.module.css';
import { WhereLine } from '@/components/venue/WhereField';
import whereStyles from '@/components/venue/WhereField.module.css';
import { CLUB_TIME_WORDS } from '@/lib/club-time-words';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import { permitDateOffLine } from '@/lib/permit-words';
import { CLUB_SCREENS_WORDS as CSW } from '@/lib/club-own-screens-words';

type Open = (b: CalendarBooking) => void;

/**
 * WHAT THE PERMITS' DATES OFF TOOK, as this Calendar shows it (Club Tier 13c Session B, B2): the bookings marked (by their
 * Calendar key; a called-off one never is — the route's rule) and each day they sit on, with its "See the permit ›" door
 * — null where the reader cannot open Permits (a door they cannot open is absent, never greyed). The one rule is the
 * permit's (`readDatesOffTaken`): a booking its own hours would hold, that no other permit covers — never "everything on
 * a date off". ⚖ A CONTEXT the club Calendar page provides: the house-league season's schedule page draws these views
 * without it, so that page is unchanged (every view's props are as they were).
 */
export interface OutsideMarks {
  keys: ReadonlySet<string>;
  /** Per day: the month's flag (a day is in here when something on it is marked). */
  days: Readonly<Record<string, string | null>>;
  /** Per BOOKING (its Calendar key): the door to the permit that booking's date off is on, opened on that date. */
  doors: Readonly<Record<string, string | null>>;
}
export const OutsideMarksContext = createContext<OutsideMarks | null>(null);

/** Is this booking on a date off? Marked by the permit's read, and never a called-off booking (it carries no mark). */
const onDateOff = (marks: OutsideMarks | null, b: CalendarBooking) => !!marks?.keys.has(b.key) && !b.state;
function useDateOff(b: CalendarBooking): boolean {
  return onDateOff(useContext(OutsideMarksContext), b);
}

/** "On a date off", on the booking a date off took (ask 9 = A, hub tab 6 note cl1): the warning and its words on the
 *  booking it is about — the whole-day chip is gone, so the picnic and the banquet lower in the day carry nothing. Only a
 *  Permits reader is sent the marks (the route), and a called-off booking never carries one. */
function DateOffMark({ b }: { b: CalendarBooking }) {
  if (!useDateOff(b)) return null;
  return <span className={cal.dateOff}><AlertTriangle size={12} aria-hidden />{CSW.calendar.onDateOff}</span>;
}


/** Does the day hold a marked booking among those DRAWN (the page's filters applied)? Month's flag only — a day whose
 *  marked bookings the filters hide carries no flag (/review 13c B). */
const dayMarked = (outside: OutsideMarks | null, day: string, drawn: readonly CalendarBooking[] | undefined) =>
  !!outside && day in outside.days && !!drawn?.some(b => onDateOff(outside, b));

/** "Not 15U AAA’s time" (Scheduling simplicity pass, ruling 11): its own quiet line on the booking, for Permits readers only
 *  (the read sends it to no one else). Never on a called-off booking. */
function NotGivenMark({ b }: { b: CalendarBooking }) {
  if (!b.notGiven || b.state) return null;
  return <span className={cal.notGiven}><Clock size={12} aria-hidden />{b.notGiven.words}</span>;
}

const edge = (b: CalendarBooking) => ({ '--tc': b.colour ?? undefined }) as React.CSSProperties;

/** "14U AA · Practice" (a team's booking: who, then what) · "Reds vs Blues" · the tournament's name. */
export function bookingTitle(b: CalendarBooking): string {
  return b.program === 'rep' ? `${b.who} · ${b.what}` : b.who;
}

/**
 * A booking's caption — where it is, with "House league · U9 Rookie ·" (the program's word, then what a league or
 * tournament booking is) ahead of it on a page that shows more than one program (C5). A team's own booking needs no
 * word: its colour and its name say whose.
 */
export function bookingCaption(b: CalendarBooking, multiProgram: boolean): string {
  const tag = multiProgram ? PROGRAM_TAG[b.program] : null;
  const what = b.program === 'rep' ? null : b.what;
  return [tag, what, whereWords(b)].filter(Boolean).join(' · ');
}

/** The called-off word as the kit's chip — "Cancelled"; "Postponed" in amber (C9). */
export function StateChip({ b }: { b: CalendarBooking }) {
  if (!b.state) return null;
  return <RepChip tone={b.state === 'postponed' ? 'warn' : 'neutral'}>{STATE_WORDS[b.state]}</RepChip>;
}

/** The clash in words, under the place: "Clashes with 13U AAA practice" / "Busy then: …". */
export function ClashLine({ b, size }: { b: CalendarBooking; size: number }) {
  const line = clashLineWords(b);
  if (!line) return null;
  return (
    <span className={`${cal.clashLine}${b.clash === 'busy_then' ? ` ${cal.busyLine}` : ''}`}>
      <AlertTriangle size={size} aria-hidden />{line}
    </span>
  );
}

/** One booking in a Week column — the calendar recipe's one chip (C6): the range, who and what, where. */
function BookingCard({ b, onOpen, multiProgram }: { b: CalendarBooking; onOpen: Open; multiProgram: boolean }) {
  const cls = `${cal.card}${b.state ? ` ${cal.cardOff}` : b.clash === 'booked_by' ? ` ${cal.cardClash}` : b.clash === 'busy_then' ? ` ${cal.cardBusy}` : ''}`;
  // The place is its OWN line and the venue's name its link (Club seats Stage 1C, ruling 4); a called-off booking says its word
  // there instead of the place (C9), and a place that is not a club venue is plain words, as before.
  const placed = !b.state && !b.clubEvent && !!b.where.venueId && !!b.where.venueName;
  // dot-join-ok: the booking's quiet caption: its program and its place or state (two items)
  const where = placed ? '' : [multiProgram ? PROGRAM_TAG[b.program] : null, b.state ? STATE_WORDS[b.state] : whereWords(b)].filter(Boolean).join(' · ');
  // dot-join-ok: strips the dot off the place's words, nothing is joined
  const facility = placed ? whereWords(b).slice((b.where.venueName ?? '').length).replace(/^ · /, '') : '';
  return (
    <div className={cls} style={edge(b)}>
      {/* FIRST in the tab order and positioned, so it lies over the card's words (a positioned box paints above the card's
          plain lines whatever their order) and the whole card is its press and its tap size; the venue link sits above it
          (`.cardPlace`). Its name says the time, who and the state; the marks under it are read as they are. */}
      <button type="button" className={cal.cardOpen} style={edge(b)} onClick={() => onOpen(b)} aria-haspopup="dialog"
        aria-label={`${bookingTitle(b)}, ${timeWords(b)}${b.state ? `, ${STATE_WORDS[b.state]}` : b.clash === 'booked_by' ? ', clashes' : b.clash === 'busy_then' ? ', may clash' : ''}`} />
      <span className={cal.cardTime} aria-hidden>{timeWords(b)}</span>
      <span className={cal.cardWho} aria-hidden>{bookingTitle(b)}</span>
      {b.clash === 'booked_by' && !b.state && <AlertTriangle size={14} className={cal.flag} aria-hidden />}
      <DateOffMark b={b} />
      {placed && multiProgram && <span className={cal.cardWhere}>{PROGRAM_TAG[b.program]}</span>}
      {placed && <span className={cal.cardWhere}><span className={cal.cardPlace}><VenueName venueId={b.where.venueId} name={b.where.venueName ?? ''} day={b.day} /></span></span>}
      {facility && <span className={cal.cardWhere}>{facility}</span>}
      {where && <span className={cal.cardWhere}>{where}</span>}
      <NotGivenMark b={b} />
    </div>
  );
}

/** One booking as a phone row inside its day's frame: the range, who and what, where, its clash in words, a chevron. */
function PhoneRow({ b, onOpen, multiProgram }: { b: CalendarBooking; onOpen: Open; multiProgram: boolean }) {
  const caption = bookingCaption(b, multiProgram);
  return (
    // No aria-label: the row's own text is its name, "On a date off" included.
    <button type="button" className={`${cal.prow}${b.state ? ` ${cal.prowOff}` : ''}`} style={edge(b)} onClick={() => onOpen(b)} aria-haspopup="dialog">
      <span className={cal.prowTime}>{timeWords(b)}<StateChip b={b} /></span>
      <span className={cal.prowWho}>{bookingTitle(b)}</span>
      <DateOffMark b={b} />
      {caption && <span className={cal.prowWhere}>{caption}</span>}
      <NotGivenMark b={b} />
      <ClashLine b={b} size={14} />
      <ChevronRight size={16} className={cal.prowChevron} aria-hidden />
    </button>
  );
}

/** Close a place from a day's head (Club seats Stage 1, ask 8): the days a closure may start on, and the door. Only the
 *  Calendar passes it, and only for the people who close places (owner, Admins, league admins); the season page doesn't. */
export interface CloseDay { from: string; to: string; open: (day: string) => void }

/** The day head's cloud: no visible label (the drawing), its name and tooltip say the day. None outside the days a closure
 *  may start on, so it never opens a window that refuses the day it was pressed for. */
function DayCloud({ day, close }: { day: string; close?: CloseDay }) {
  if (!close || day < close.from || day > close.to) return null;
  const words = CLOSE_WORDS.onDay(dayWords(day));
  return (
    <button type="button" className={cal.dayCloud} onClick={() => close.open(day)} title={words} aria-label={words} aria-haspopup="dialog">
      <CloudRain size={16} aria-hidden />
    </button>
  );
}

export function WeekView({ cursor, bookings, onOpen, multiProgram, closeDay }: { cursor: string; bookings: readonly CalendarBooking[]; onOpen: Open; multiProgram: boolean; closeDay?: CloseDay }) {
  const days = weekDays(cursor);
  const map = byDay(bookings);
  const today = tournamentToday();
  const groups = groupWeekDays(days.map(d => ({ key: d, label: dayHeading(d, today), hasEvents: (map.get(d) ?? []).length > 0, today: d === today })));
  return (
    <>
      <div className={`${cal.week} ${cal.deskOnly}`}>
        {days.map(d => (
          <section key={d} className={`${cal.day}${d === today ? ` ${cal.dayToday}` : ''}`} aria-label={dayLong(d)}>
            {/* "Tue, Oct 20" in the display face, in capitals; today's says so in words (C7, C8). */}
            <div className={cal.dayHead}><span className={cal.dayName}>{dayHeading(d, today)}</span><DayCloud day={d} close={closeDay} /></div>
            <div className={cal.dayBody}>
              {(map.get(d) ?? []).length === 0
                ? <span className={cal.dayEmpty}>—</span>
                : map.get(d)!.map(b => <BookingCard key={b.key} b={b} onOpen={onOpen} multiProgram={multiProgram} />)}
            </div>
          </section>
        ))}
      </div>
      <div className={cal.stack}>
        {groups.map(g => g.kind === 'day' ? (
          <section key={g.key} id={`cal-day-${g.key}`} className={`${cal.pday} ${cal.jumpTarget}${g.key === today ? ` ${cal.pdayToday}` : ''}`} aria-label={dayLong(g.key)}>
            <div className={cal.pdayHeadRow}><h3 className={cal.pdayHead}>{dayHeading(g.key, today)}</h3><DayCloud day={g.key} close={closeDay} /></div>
            {map.get(g.key)!.map(b => <PhoneRow key={b.key} b={b} onOpen={onOpen} multiProgram={multiProgram} />)}
          </section>
        ) : g.today
          ? <p key={g.from} className={`${cal.pquiet} ${cal.pquietToday}`}><b>{g.label}</b> · {WEEK_EMPTY_SUFFIX}</p>
          : <p key={g.from} className={cal.pquiet}>{g.label} · {WEEK_EMPTY_SUFFIX}</p>)}
      </div>
    </>
  );
}

/** The List row's title (the date-off mark sits in its caption, its own line, as Week's sits under the title). */
function ListTitle({ b }: { b: CalendarBooking }) {
  return <span className={b.state ? cal.struck : undefined}>{bookingTitle(b)}</span>;
}

/** The List row's caption: where, then each mark on its own line — date off, not their time, the clash. */
function ListCaption({ b, caption }: { b: CalendarBooking; caption: string }) {
  return <>{caption}<DateOffMark b={b} /><NotGivenMark b={b} /><ClashLine b={b} size={13} /></>;
}

export function ListView({ bookings, onOpen, multiProgram }: { bookings: readonly CalendarBooking[]; onOpen: Open; multiProgram: boolean }) {
  const map = byDay(bookings);
  const today = tournamentToday();
  const marks = useContext(OutsideMarksContext);
  return (
    <ClubRowList label="Bookings">
      {[...map].flatMap(([day, list]) => [
        <ClubRowBand key={`band-${day}`} id={`cal-band-${day}`} className={cal.jumpTarget}>{dayHeading(day, today)}</ClubRowBand>,
        ...list.map(b => {
          const caption = bookingCaption(b, multiProgram);
          return (
          <ClubRow
            key={b.key}
            as="button"
            onClick={() => onOpen(b)}
            aria-haspopup="dialog"
            muted={!!b.state}
            mark={<span className={cal.swatch} style={edge(b)} />}
            lead={<span className={cal.timeCell}>{timeWords(b)}</span>}
            title={<ListTitle b={b} />}
            // A row with nothing to say under its title gets no caption at all (an empty element would still draw a line).
            caption={caption || b.clash || (b.notGiven && !b.state) || onDateOff(marks, b) ? <ListCaption b={b} caption={caption} /> : undefined}
            trail={b.state ? <StateChip b={b} /> : undefined}
            chevron
          />
          );
        }),
      ])}
    </ClubRowList>
  );
}

/** A Month cell's amber flag: a glyph and its words (the number alone on a phone, where the words don't fit). */
function MonthFlag({ wide, narrow }: { wide: string; narrow?: number }) {
  return (
    <span className={cal.monthClash} aria-hidden>
      <AlertTriangle size={12} />
      <span className={cal.wide}>{wide}</span>{narrow != null && <span className={cal.narrow}>{narrow}</span>}
    </span>
  );
}

export function MonthView({ cursor, bookings, onDay }: { cursor: string; bookings: readonly CalendarBooking[]; onDay: (day: string) => void }) {
  const map = byDay(bookings);
  const outside = useContext(OutsideMarksContext);
  const today = tournamentToday();
  return (
    <div className={cal.month} role="grid" aria-label={monthWords(cursor)}>
      {WEEKDAY_HEADS.map(d => <div key={d} className={cal.monthHead} role="columnheader">{d}</div>)}
      {monthCells(cursor).map((d, i) => {
        if (!d) return <div key={`pad-${i}`} className={cal.monthPad} aria-hidden />;
        // A called-off booking is shown on its day's List and Week, never in a count (C9).
        const list = (map.get(d) ?? []).filter(b => !b.state);
        const clashes = clashPairCount(list);
        const taken = dayMarked(outside, d, list);
        return (
          <button key={d} type="button" className={`${cal.monthCell}${d === today ? ` ${cal.monthToday}` : ''}`} role="gridcell"
            onClick={() => onDay(d)} aria-label={`${d === today ? 'Today, ' : ''}${dayLong(d)}${list.length ? `, ${pluralize(list.length, 'booking')}` : ''}${clashes ? `, ${W.clashes(clashes)}` : ''}${taken ? `, ${CSW.calendar.onDateOff}` : ''}`}>
            <span className={cal.monthNum}>{dayOfMonth(d)}</span>
            {list.length > 0 && (
              <span className={cal.monthCount} aria-hidden>
                <span className={cal.wide}>{pluralize(list.length, 'booking')}</span><span className={cal.narrow}>{list.length}</span>
              </span>
            )}
            {taken && <MonthFlag wide={CSW.calendar.onDateOff} />}
            {clashes > 0 && <MonthFlag wide={W.clashes(clashes)} narrow={clashes} />}
          </button>
        );
      })}
    </div>
  );
}

/** The booking's own name as a window title: "13U AAA practice", "13U AAA vs Northside Thunder", "Reds vs Blues". */
function windowTitle(b: CalendarBooking): string {
  if (b.program !== 'rep') return b.who;
  if (b.kind === 'practice') return `${b.who} practice`;
  if (b.kind === 'tryout') return `${b.who} tryout`;
  return `${b.who} ${b.what}`;
}

function eyebrowOf(b: CalendarBooking): string {
  if (b.program === 'league') return `House league · ${KIND_EYEBROW[b.kind]}`;
  return KIND_EYEBROW[b.kind];
}

export function BookingWindow({ b, onClose }: { b: CalendarBooking; onClose: () => void }) {
  const router = useRouter();
  const { currentOrg } = useOrg();
  const { tournaments, setCurrentTournament } = useTournament();
  const dateOff = useDateOff(b);
  const permitHref = useContext(OutsideMarksContext)?.doors?.[b.key] ?? null; // `?.` twice: a server a release behind answers without `doors`
  const when = `${dayWords(b.day)} · ${timeWords(b)}`;
  // A club event's Where is its place alone: its fields are its Field time (Board Ready Stage 5 Part 2, drawing tab 4).
  const where = b.clubEvent ? b.where.venueName ?? b.where.text ?? '' : whereWords(b);
  const whereLinked = !!b.where.venueId && !!b.where.venueName && where.startsWith(b.where.venueName);
  const exact = b.clashesWith.filter(o => o.clash === 'booked_by');
  const busy = b.clashesWith.filter(o => o.clash === 'busy_then');
  const door = b.door;
  const doorNode = !door ? undefined : door.tournamentId ? (
    <button type="button" className={cal.door} onClick={() => {
      // A tournament opens as the admin's current tournament — set it, then go, with the window still open (the kit's
      // rule for a button that navigates out of a window).
      const t = tournaments.find(x => x.id === door.tournamentId);
      if (t) setCurrentTournament(t);
      router.push(door.href);
    }}>{door.label}</button>
  ) : <Link href={door.href} className={cal.door}>{door.label}</Link>;
  const pairBlock = (head: string, list: typeof b.clashesWith) => list.length > 0 && (
    <div className={cal.pair}>
      <p className={cal.pairHead}>{head}</p>
      {list.map(o => (
        <div key={o.key} className={cal.pairItem}>
          {[o.label, otherTimeWords(o), o.where].filter(Boolean).join(' · ')}
          {o.contact && <span className={cal.pairContact}>{o.contact}</span>}
        </div>
      ))}
    </div>
  );
  return (
    <KitDialog kind="form" eyebrow={eyebrowOf(b)} title={windowTitle(b)} onClose={onClose} footerStart={doorNode}>
      <dl className={cal.read}>
        <dt>When</dt><dd>{when}</dd>
        {/* The state, said in the window too (C9): a called-off booking is never read as on. */}
        {b.state && <><dt>Status</dt><dd><StateChip b={b} /></dd></>}
        <dt>Where</dt>
        {/* The venue's name opens its page, at the booking's week (Club seats 1C, rulings 4 and 7); the facility words after it stay plain. */}
        <dd>
          {whereLinked
            ? <><VenueName venueId={b.where.venueId} name={b.where.venueName ?? ''} day={b.day} stopPropagation={false} />{where.slice((b.where.venueName ?? '').length)}</>
            : where || <span className={repKit.dim}>Not set</span>}
          {b.where.address && <small>{b.where.address}</small>}
        </dd>
        {b.program === 'rep' && <><dt>{b.sharedWith && b.sharedWith.length > 1 ? 'Teams' : 'Team'}</dt><dd>{b.ownerName}{b.headCoach && <small>{b.headCoach}</small>}</dd></>}
        {/* A club schedule's practice says where it came from (Club Tier 11a, specimen 12): the schedule's name is the door to
            it for the people who build schedules, plain words for everyone else. The foot keeps its ONE door (C12). */}
        {b.clubSchedule && (
          <>
            <dt>From</dt>
            <dd>
              {b.clubSchedule.canOpen
                ? <Link href={`/${currentOrg?.slug ?? ''}/admin/schedules/${b.clubSchedule.scheduleId}`} className={cal.door}>{b.clubSchedule.scheduleName} ›</Link>
                : b.clubSchedule.scheduleName}
              <small>The club’s schedule</small>
            </dd>
          </>
        )}
        {b.program === 'league' && <><dt>Season</dt><dd>{b.ownerName}{b.what && <small>{b.what}</small>}</dd></>}
        {b.program === 'tournament' && <><dt>Tournament</dt><dd>{b.ownerName}<small>{b.what}</small></dd></>}
        {b.clubEvent && b.clubEvent.fieldTime.length > 0 && (
          <>
            <dt>{EVENTS_WORDS.page.fieldTime}</dt>
            <dd>{b.clubEvent.fieldTime.map(t => <span key={t.label} className={cal.readLine}>{t.label}<small>{EVENTS_WORDS.page.fieldTimeFrom(t.schedule)}</small></span>)}</dd>
          </>
        )}
        {b.clubEvent && <><dt>{EVENTS_WORDS.page.shownTo}</dt><dd>{EVENTS_WORDS.shownTo[b.clubEvent.shownTo]}</dd></>}
      </dl>
      {/* Ruling 12: said in one amber line while a closure of its place lasts; nothing moves by itself. */}
      {b.clubEvent?.closed && <p className={cal.closedLine}>{b.clubEvent.closed}</p>}
      {pairBlock(W.clashesWithHeading, exact)}
      {pairBlock(W.mayClashHeading, busy)}
      {/* A booking a date off took (ask 9): the whole sentence, and the door to the permit the day chip used to be. Said
          only where the Calendar marks the booking, so the card and its window never disagree. */}
      {dateOff && (
        <div className={cal.permitNote}>
          <WhereLine tone="quiet" mark="clock" rest={b.permit ? permitDateOffLine(b.permit, b.sport) : CSW.calendar.onDateOff}
            door={permitHref ? <Link href={permitHref} className={whereStyles.lineDoor}>{CSW.calendar.seePermit}</Link> : undefined} />
        </div>
      )}
      {/* Ruling 11: whose time it isn't, with the door to the permit it is under (only Permits readers are sent it). */}
      {b.notGiven && !b.state && (
        <div className={cal.permitNote}>
          <WhereLine tone="quiet" mark="clock" rest={b.notGiven.words}
            door={b.notGiven.permitHref ? <Link href={b.notGiven.permitHref} className={whereStyles.lineDoor}>{CLUB_TIME_WORDS.seePermit}</Link> : undefined} />
        </div>
      )}
    </KitDialog>
  );
}
