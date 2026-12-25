'use client';
import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { CLUB_TIME_WORDS } from '@/lib/club-time-coach-words';
import { HandBackAskedPill, MoneyAskedPill, notOnWord } from './ClubSlotParts';
import { TradePill } from './ClubTradePill';
import { GIVE_WORDS, type PracticeOfferRow, type TradeMark } from '@/lib/club-schedule-trade-words';
import Link from 'next/link';
import { Calendar, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Plus, TriangleAlert, Trophy } from 'lucide-react';
import { EVENT_ICONS, EVENT_COLORS } from '@/components/coaches/eventTypeMark';
import { EVENT_LABELS } from '@/lib/coach-schedule-vocab';
import CoachEmptyState from '@/components/coaches/CoachEmptyState';
import { CoachRowList, CoachRowBand, CoachRow } from '@/components/coaches/CoachRowList';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import { ViewSwitch } from '@/components/coaches/kit';
import { surfaceLabel } from '@/lib/sports';
import { opponentSuffix } from '@/lib/coach-tournament-games';
import type { CoachScheduleTournamentGame } from '@/lib/basic-coach-teams';
import { WEEK_EMPTY_SUFFIX, groupWeekDays, weekEmptyLine } from '@/lib/coach-schedule-phone';
import { SCRIMMAGE_LABEL } from '@/lib/coach-schedule-vocab';
import { formatEventDateRange, formatInOrgZone, formatShortWeekdayDate, formatStoredDate, formatWeekdayDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import {
  WEEKDAY_HEADS, dayHeading, dayOfMonth, dayWords, monthCells, monthWords, nowLineAt, stackedDay, weekDays, weekRangeWords,
  widestRangeWords,
} from '@/lib/calendar-recipe';
import { formatTryoutSessionTime, tryoutSessionDay } from '@/lib/tryout-session-label';
import {
  dayStr, daysBetween, eventOnDay, fmtTime, monthKey, resultColor, sortDayEvents, tournamentSpan,
} from '@/lib/coach-schedule-view';
import type { RepTeamEvent, RepTryoutSession } from '@/lib/types';
import { CLUB_EVENT_ROW_WORDS as CW, clubEventDayKey, type ClubEventDay, type TeamClubEvent, type TeamListAnswer } from '@/lib/club-event-team-row';
import { TEAM_SIGNUP_WORDS } from '@/lib/club-event-team-words';
import { homeAwayWord } from '@/lib/game-clock-labels';
import { MARK_WORDS } from '@/lib/place-closures';

/**
 * THE SCHEDULE'S THREE CALENDAR VIEWS — List, Week and Month — and the three row kinds they draw
 * (a team event, a tournament's own game, a tryout session). Moved out of the schedule page,
 * unchanged, by the Schedule deep dive's split (stage 1 · S6, owner ruling 2026-09-25 — "split
 * first, a pure move"). The page keeps the data and the clock; these draw what they are handed and
 * hold no state of their own (Month's selected day and the cursor live on the page, which the
 * navigator above the views also moves).
 *
 * ⚖ CLUB TIER STAGE 6c (ruled 2026-10-10, table standard §11) — these views are the calendar recipe's benchmark, and
 * since 6c a team's schedule (admin) draws them too, read-only (every write absent):
 *   · C2  Monday first in every grid; every day key built from calendar parts (`lib/calendar-recipe`).
 *   · C6  ONE calendar-cell chip — the time on its first line, the title on its second, the kind's colour on its edge,
 *         the attendance ⚠ as its corner flag (`CellChip`). A desk Month shows up to three, then "+N more".
 *   · C7  today said in words wherever a day is headed ("Today · Sat, Oct 10"); a season list marks it with a NOW
 *         LINE between the last played row and the next, never a band.
 *   · C8  one spelling: "Sat, Oct 10" on a heading, "Tue, Oct 13 · 1:00 p.m." as a list row's lead, "October 2026".
 *   · C9  one word per state, written once and styled by the chip: "Cancelled", "Win" / "Loss" / "Tie".
 */

/** What every event row carries beyond the event itself — the page's per-event decorations. */
export interface ScheduleRowDecor {
  mismatchIds: Set<string>;
  awardCountByEventId: Record<string, number>;
  movedEventIds: Set<string>;
  bookRecordFor: (e: RepTeamEvent) => string | null;
  gameDayHrefById: Map<string, string>;
  openEvent: (e: RepTeamEvent) => void;
  /**
   * A CLUB practice's source (Club Tier 11a — specimen 11, Ask 16; pass ask 10): "From the club" after the practice's name
   * (the schedule's name stays on the club's own calendar — Scheduling simplicity pass Session B), and
   * whether this team handed its slot back (a struck-through row reading "Handed back", never hidden — C9). Absent: a
   * page that doesn't read club sources (an admin's read of a team).
   */
  clubSourceOf?: (e: RepTeamEvent) => { scheduleName: string; handedBack: boolean; ask?: { id: string } | null; trade?: Pick<TradeMark, 'open' | 'traded'> | null } | null;
  /**
   * Who is coming (Signed-in family accounts Stage 4b, Part 4; drawing tab 1): "9 of 13 in · 1 out · 1 maybe" on the list row's
   * second line, or the red "5 out · at most 8 can play". Null = the row says nothing new. Absent: a page without family
   * answers (the club admin's read-only copy of a rep schedule stays exactly as it is).
   */
  headcountFor?: (e: RepTeamEvent) => { words: string; short: boolean } | null;
  /**
   * The club closed these games' places (Club Website Stage 2, K9): "Place closed" in the Moved chip's place, until the
   * coach moves or cancels the game or the club reopens. Absent: a page that doesn't read closure marks.
   */
  closureMarks?: Record<string, unknown>;
}

/** The data all three views draw from. */
export interface ScheduleViewData {
  events: RepTeamEvent[];
  tryoutSessions: RepTryoutSession[];
  unmirroredGames: CoachScheduleTournamentGame[];
  /** The team's sport id — the tryout row's field word. */
  sport: string;
  /** Where a tryout row goes (the Tryouts tab); null where the reader has no door to it (a read-only row). */
  tryoutsHref: string | null;
  decor: ScheduleRowDecor;
  /**
   * E12 (Board Ready Stage 5 Part 2 Session 3): the club's events listed on this team, one row per day — read-only, never
   * moved or edited. Absent: a page that doesn't read them (the club admin's copy of a rep schedule).
   */
  clubEvents?: readonly ClubEventDay[];
  /** Opens the club event's read-only sheet; absent, the row opens nothing. */
  openClubEvent?: (e: TeamClubEvent) => void;
  /**
   * Club schedules Stage 5 (Ask 9 A; the 5C drawing, tabs 1–3): another team's practice OFFERED to this one, one row per week
   * of the offer — dashed, the amber "Practice offer" pill, never the team's own event (no count, no attendance). Only on the
   * page of a coach who may answer it; absent elsewhere (an admin's copy of a schedule).
   */
  practiceOffers?: readonly PracticeOfferRow[];
  /** Opens the offer (the taker's offer window). */
  openPracticeOffer?: (tradeId: string) => void;
}

/** The result words, one spelling each (C9); the chip's style sets them in capitals. */
const RESULT_WORD: Record<string, string> = { win: 'Win', loss: 'Loss', tie: 'Tie' };
export const resultWord = (result: string): string => RESULT_WORD[result] ?? result;

/** An inline style carrying a chip's edge colour (its kind's, C6 / R4). */
const edge = (colour: string): CSSProperties => ({ ['--chip-edge' as string]: colour });

/**
 * THE CALENDAR-CELL CHIP (C6, register K-21) — one shape for every booking inside a Week column, a desk Month cell
 * and the day sheet: the time line (with the state words at its end), the title line, the edge in the kind's colour,
 * the ⚠ in the corner. On a phone the same element is a hairlined row in its day's frame, with a chevron.
 */
const CHIP_VARIANT = { tryout: styles.calChipDashed, scrimmage: styles.calChipOutline, tournament: styles.calChipTournament, offer: styles.calChipOffer };

export function CellChip({ as, href, onClick, colour, time, states, name, flag, title, cancelled, variant, closed }: {
  as: 'button' | 'link' | 'static';
  href?: string;
  onClick?: () => void;
  colour: string;
  time: ReactNode;
  states?: ReactNode;
  name: ReactNode;
  flag?: ReactNode;
  title?: string;
  cancelled?: boolean;
  /** A tryout's dashed edge; a scrimmage outlined in the game's colour (a shape cue, D6); a tournament game's gold wash. */
  variant?: keyof typeof CHIP_VARIANT;
  /** The club closed this game's place and it waits for a new date (loose ends Session B, owner 2026-12-21): an amber outline, the
   *  one cue the desk Month cell carries, since that cell shows no state words. */
  closed?: boolean;
}) {
  const cls = [styles.calChip, cancelled && styles.calChipCancelled, variant && CHIP_VARIANT[variant], closed && styles.calChipClosed].filter(Boolean).join(' ');
  const inner = (
    <>
      <span className={styles.calChipTime}>
        <span className={styles.calChipClock}>{time}</span>
        {states ? <span className={styles.calChipStates}>{states}</span> : null}
      </span>
      <span className={styles.calChipName}>{name}</span>
      {flag}
      <ChevronRight size={16} className={styles.calChipChevron} aria-hidden />
    </>
  );
  if (as === 'link' && href) return <Link href={href} className={cls} style={edge(colour)} title={title}>{inner}</Link>;
  if (as === 'button') return <button type="button" className={cls} style={edge(colour)} title={title} onClick={onClick}>{inner}</button>;
  return <div className={`${cls} ${styles.calChipStatic}`} style={edge(colour)} title={title}>{inner}</div>;
}

/**
 * THE LIST'S STACKED DATE (owner 2026-12-19): on a phone the season list's rows carry the date in their own column and the
 * clock at the right. A day-scoped row (Month's chosen day) is headed by its day already, and an undated one has none.
 */
function listDate(day: string | null | undefined, time: ReactNode, sameDay: boolean | undefined, dayKey: string | undefined) {
  return day && !dayKey ? { ...stackedDay(day, tournamentToday()), time, sameDay } : undefined;
}

// A tryout session projected onto the calendar — read-only, visually distinct from a game (dashed
// rail, clipboard, muted text), links to the Tryouts tab rather than opening the event editor.
//
// ⚠ THE DISTINCTNESS IS THE DASHED RAIL AND THE MUTED TEXT IN A CELL — NOT A DIFFERENT ROW SHAPE (owner, 2026-08-24).
// The list row carries its day like every row around it, its clipboard sits in the lead-mark slot, and its place sits
// in the detail column like every row's (owner, 2026-12-01).
function TryoutChip({ session, sport, dayKey, href, listRow, sameDay }: { session: RepTryoutSession; sport: string; dayKey?: string; href: string | null; listRow?: boolean; sameDay?: boolean }) {
  // ⚠ A session is a real moment now, read in the CLUB's zone like every event beside it — see
  // lib/tryout-session-label for why it used to be sliced, and why that was wrong.
  const time = formatTryoutSessionTime(session.startsAt);
  const day = tryoutSessionDay(session.startsAt);
  // A day-scoped view already carries the date in its heading; the flat list leads with the day (C8).
  const lead = dayKey ? time : [dayWords(day), time].filter(Boolean).join(' · ');
  const place = [session.label, session.location, surfaceLabel(sport, session.fieldNumber)].filter(Boolean).join(' · ');
  // The LIST view's face (standard §3.10, F-26): the clipboard is the one lead mark; the detail is where it is, or the
  // session's own label when it has no place (the label shows on the Tryouts tab the row opens).
  if (listRow) {
    const where = [session.location, surfaceLabel(sport, session.fieldNumber)].filter(Boolean).join(', ') || session.label;
    const face = {
      className: styles.schedRow,
      'data-day': day,
      dated: listDate(day, time, sameDay, dayKey),
      mark: <ClipboardList size={12} aria-hidden />,
      lead, leadKind: dayKey ? 'time' as const : 'date-time' as const,
      title: 'Tryout',
      titleWeight: 'plain' as const,
      caption: where || undefined,
    };
    return href
      ? <CoachRow as="link" href={href} tooltip="Tryout — opens your Tryouts tab" {...face} />
      : <CoachRow as="static" {...face} />;
  }
  return (
    <CellChip
      as={href ? 'link' : 'static'}
      href={href ?? undefined}
      title="Tryout — opens your Tryouts tab"
      colour="var(--home-line-strong)"
      variant="tryout"
      time={time}
      name={<span className={styles.eventChipOpp}>Tryout{place ? ` · ${place}` : ''}</span>}
    />
  );
}

/**
 * A CLUB EVENT ON THIS TEAM'S SCHEDULE (E12; Part 2 Session 1 rulings 4, 5, 11) — read-only: the club practice row's
 * construction ("Rep year-end banquet" and "From Riverdale Minor Ball": the list gives the source its column, a cell trails
 * it in grey), its own outlined grey mark (no program's colour). A cancelled one is struck with the quiet Cancelled right
 * after its name, the source left as it is, as a cancelled club practice reads. It opens the read-only sheet (no door).
 */
function ClubEventChip({ row, dayKey, listRow, onOpen, sameDay }: { row: ClubEventDay; dayKey?: string; listRow?: boolean; onOpen?: (e: TeamClubEvent) => void; sameDay?: boolean }) {
  const e = row.event;
  const time = row.allDay ? CW.allDay : fmtTime(row.startsAt);
  // dot-join-ok: the list's date column, a day and its time (C8, as every row beside it).
  const lead = dayKey ? time : `${dayWords(row.day)} · ${time}`;
  // Pass ask 10 (Session B): the coach's list reads "From the club" on a club event and a practice the club gave alike.
  const from = CLUB_TIME_WORDS.fromTheClub;
  // dot-join-ok: the name and its grey source, two items, drawn and ruled (ruling 4: "Rep year-end banquet · From …").
  const named = <>{e.name}<span className={styles.eventChipOpp}> · {from}</span></>;
  const mark = <Calendar size={12} style={{ color: 'var(--text-secondary)' }} aria-hidden />;
  // dot-join-ok: a tooltip, the row's own words in one line.
  // The chip and the tooltip read one answer: neither says anything when the chip has nothing to show.
  const answerWords = !e.cancelled ? teamListChipShown(e.teamList) : null;
  const answer = answerWords && e.teamList ? <TeamListChip list={e.teamList} /> : null;
  // dot-join-ok: the chip's tooltip and spoken name, one string by nature
  const label = `${e.name} · ${from}${e.cancelled ? ` · ${CW.cancelled}` : ''}${answerWords ? ` · ${answerWords}` : ''}`;
  if (listRow) {
    const title = e.cancelled ? (
      <span className={styles.notOnTitle}>
        <span className={styles.notOnName}>{e.name}</span>
        <span className={styles.eventChipCancelled}>{CW.cancelled}</span>
      </span>
    ) : e.name;
    // Ask 82A: a moved event's caption leads with the day it moved from (S3P4 drawing tab 3).
    const caption = e.movedFrom ? `${CW.movedFrom(formatShortWeekdayDate(e.movedFrom))} ${from}` : from;
    const face = { className: styles.schedRow, 'data-day': row.day, dated: listDate(row.day, time, sameDay, dayKey), mark, lead, leadKind: dayKey ? 'time' as const : 'date-time' as const, title, titleWeight: 'plain' as const, caption, trail: answer ?? undefined };
    return onOpen
      ? <CoachRow as="button" onClick={() => onOpen(e)} aria-haspopup="dialog" tooltip={label} {...face} />
      : <CoachRow as="static" {...face} />;
  }
  return (
    <CellChip
      as={onOpen ? 'button' : 'static'}
      onClick={onOpen ? () => onOpen(e) : undefined}
      colour="var(--text-secondary)"
      cancelled={e.cancelled}
      variant="scrimmage"
      title={label}
      time={time}
      states={e.cancelled ? <span className={styles.eventChipCancelled}>{CW.cancelled}</span> : answer ?? undefined}
      name={named}
    />
  );
}

/** Part 5 Session 2 (drawing tab 3, F4): the team's answer to a club event offered to it — amber while the list waits on the
 *  team ("List not sent", "List saved, not sent"), plain once it is answered ("26 coming", "Not coming as a team"). */
function teamListChipWords(l: TeamListAnswer): string {
  const R = TEAM_SIGNUP_WORDS.row;
  return l.answer === 'sent' ? R.coming(l.people) : l.answer === 'not_coming' ? R.notComing : l.answer === 'saved' ? R.saved : R.notSent;
}
/** The chip's words, or null when there is no chip: a list that can no longer change and was never sent says nothing more
 *  than the event's own row. */
function teamListChipShown(list?: TeamListAnswer): string | null {
  if (!list || (!list.open && (list.answer === 'none' || list.answer === 'saved'))) return null;
  return teamListChipWords(list);
}
function TeamListChip({ list }: { list: TeamListAnswer }) {
  const waits = list.answer === 'none' || list.answer === 'saved';
  return <span className={`${styles.badge}${waits ? ` ${styles.badgePending}` : ''}`}>{teamListChipWords(list)}</span>;
}

// WI-2B: a REAL tournament game projected onto the calendar — read-only, gold accent, links to the
// public game page (never opens the event editor). Mirrors TryoutChip; games flow through none of the
// editor / attendance / lineup / save paths. `dayKey` present in day-scoped views (week/month) → show
// the time only; the flat list shows the date too.
function TournamentGameChip({ game, dayKey, listRow, sameDay }: { game: CoachScheduleTournamentGame; dayKey?: string; listRow?: boolean; sameDay?: boolean }) {
  const lead = dayKey
    ? (game.timeLabel ?? (game.phase === 'live' ? 'Live' : 'TBD'))
    : [game.gameDate ? dayWords(game.gameDate) : null, game.timeLabel].filter(Boolean).join(' · ') || game.dateLabel;
  // The name and the trail (a live score, or the final score and result) are built ONCE so the
  // calendar cell's chip and the list view's row cannot drift apart — the same shape EventChip
  // takes below.
  const matchup = <>{homeAwayWord(game.homeAway === 'home')} {game.opponentName}</>;
  const tag = <span className={styles.tournamentChipTag}>Tournament</span>;
  const title = (
    // dot-join-ok: a calendar cell's chip, as it shipped; the list gives the tag its own column.
    <>{matchup}<span className={styles.eventChipOpp}> · </span>{tag}</>
  );
  const trail = game.phase === 'live' ? (
    <span className={styles.eventChipResult} style={{ color: 'var(--danger)' }}>
      <span className={styles.tournamentLiveDot} aria-hidden />{game.myScore ?? 0}–{game.oppScore ?? 0}
    </span>
  ) : game.phase === 'final' ? (
    <>
      <span className={styles.eventChipScore}>{game.myScore}–{game.oppScore}</span>
      {game.result && (
        <span className={styles.eventChipResult} style={{ color: resultColor(game.result) }}>{resultWord(game.result)}</span>
      )}
    </>
  ) : null;
  // The LIST view's face (§3.10, F-26); the chip is the calendar cell's (K-21).
  if (listRow) {
    const face = {
      mark: <Trophy size={12} style={{ color: 'var(--warning)' }} aria-hidden />,
      className: styles.schedRow,
      lead, leadKind: dayKey ? 'time' as const : 'date-time' as const,
      dated: listDate(game.gameDate, game.timeLabel ?? '', sameDay, dayKey),
      title: matchup, titleWeight: 'plain' as const, caption: tag,
      trail,
      'data-day': game.gameDate ?? undefined,
    };
    return game.href
      ? <CoachRow as="link" href={game.href} tooltip="Open the live game page" {...face} />
      : <CoachRow as="static" {...face} />;
  }
  return (
    <CellChip
      as={game.href ? 'link' : 'static'}
      href={game.href ?? undefined}
      title="Open the live game page"
      colour="var(--warning)"
      variant="tournament"
      time={lead}
      states={trail}
      name={title}
    />
  );
}

function EventChip({ event, onClick, dayKey, mismatch, awardCount, moved, bookRecord, gameDayHref, listRow, clubSource, headcount, placeClosed, sameDay }: { event: RepTeamEvent; sameDay?: boolean; onClick: () => void; dayKey?: string; mismatch?: boolean; awardCount?: number; moved?: boolean; placeClosed?: boolean; bookRecord?: string | null; gameDayHref?: string | null; listRow?: boolean; clubSource?: { scheduleName: string; handedBack: boolean; ask?: { id: string; late?: boolean } | null; trade?: Pick<TradeMark, 'open' | 'traded'> | null } | null; headcount?: { words: string; short: boolean } | null }) {
  const color = EVENT_COLORS[event.eventType];
  const Icon = EVENT_ICONS[event.eventType];
  const cancelled = event.status === 'cancelled';
  /* A ROW THAT ISN'T HAPPENING (Club Tier Stage 11d part C, Ask 14 — hub C1b option B, ruled 2026-10-16): struck, with a
     filled QUIET pill — Handed back, or Cancelled — right after its title, every event kind, at every width (a phone
     already lays it beside the title). What WAITS keeps the row's end in amber (Hand-back asked, Money asked): what the
     row IS reads with its title, what waits reads at its end — an exception to 2026-10-12's one chip place, ruled with it.
     A calendar CELL has no room beside its title (C6: time, then title): there the strike stays and the same pill rides
     the time line, quiet. */
  const notOn = cancelled ? notOnWord(clubSource?.handedBack) : null;
  // Lead text (the slot that normally shows the start time). Tournaments are all-day and may
  // run multiple days, so they read as a date range (list view) or "Day n/N" (a specific
  // calendar day) instead of a misleading clock time.
  const span = tournamentSpan(event);
  let lead: string;
  // The stacked date's right-hand column: the clock, or for a tournament where it runs to (its first day is the date).
  let clock: string;
  if (span) {
    clock = span.days > 1 ? `to ${formatStoredDate(span.end, { withYear: false })}` : 'All day';
    lead = dayKey
      ? (span.days > 1 ? `Day ${daysBetween(span.start, dayKey) + 1}/${span.days}` : 'All day')
      : (formatEventDateRange(span.start, span.end, false) ?? '');
  } else {
    // Day-scoped views (week/month/day-sheet) already carry the date as their heading, so show only
    // the time there. The flat LIST view has just a month band, so the lead says the day — with its
    // weekday ("Tue, Oct 13 · 1:00 p.m.", C8): a coach scanning a season asks "is that a Tuesday?"
    clock = event.startsAt ? fmtTime(event.startsAt) : '';
    lead = event.startsAt
      // dot-join-ok: the list's date column, a day and its time (C8, as every row beside it).
      ? (dayKey ? clock : `${dayWords(dayStr(event.startsAt))} · ${clock}`)
      : '';
  }
  // Opponent safety-net: games auto-name "vs Lady Jays" / "@ Lady Jays" (opponent already in the name),
  // so only append "vs/@ {opp}" when the opponent is set but NOT already in the name. One shared
  // rule (lib/coach-tournament-games) — the Attendance page names events the same way.
  const oppSuffix = opponentSuffix(event);
  // Final score (team-relative: your team first) for a played game.
  const hasScore = !span && event.teamScore != null && event.opponentScore != null;
  // The trail — STATE only (Moved, your record vs them, Scrimmage, Cancelled, the score). Built once so the calendar
  // cell's chip and the list view's row cannot drift apart. The lineup ⚠ is the list row's trail and the chip's corner.
  const states = (
    <>
      {/* Batch 4: the organizer rescheduled this since the coach last looked here. Their lineup
          and attendance came with it — this only exists so they know the time changed. */}
      {moved && !cancelled && (
        <span className={styles.eventChipMoved} title="The organizer moved this game">Moved</span>
      )}
      {/* Club Website Stage 2 (K9): the club closed this game's place; it waits for the coach to give it a new date. */}
      {placeClosed && !cancelled && (
        <span className={styles.eventChipClosed} title={clubSource ? CLUB_TIME_WORDS.closedChip : MARK_WORDS.chipTitle}>{MARK_WORDS.coachPill}</span>
      )}
      {/* Scouting book glance: your record vs this opponent, upcoming games only (the
          caller passes null once a score exists — the trail slot is the score's then). */}
      {bookRecord && !cancelled && (
        <span className={styles.scoutRecChip} data-tone="even" title={`Your record vs ${event.opponent}`}>{bookRecord}</span>
      )}
      {/* The WORD for a scrimmage, whenever the box is ticked — muted on purpose: it says "left out
          of the record", never a result, and the mark beside the row stays the game's own (D6). */}
      {event.isScrimmage && <span className={styles.scrimmageChip}>{SCRIMMAGE_LABEL}</span>}
      {/* Club Tier Stage 11d (specimen 2): the practice is in an ask for money back the club hasn't answered — the built
          amber waiting badge; families see the practice as usual. Part C: a LATE ask waits on a practice already handed
          back — the amber Money asked, at the row's end, beside the struck title's Handed back. */}
      {clubSource?.ask && !cancelled && <HandBackAskedPill />}
      {/* Club schedules Stage 4 (drawing tab 4, note 1): the practice is in an open trade — the same amber waiting pill,
          "Trade offered" on the team that offered, "Trade offer" on the team asked. No pill once it is traded. */}
      {clubSource?.trade?.open && !cancelled && <TradePill side={clubSource.trade.open.side} give={clubSource.trade.open.kind === 'give'} />}
      {clubSource?.ask?.late && cancelled && <MoneyAskedPill />}
      {cancelled ? (
        // One spelling, styled as a chip (C9). The list row says it beside the title instead (Ask 14).
        !listRow && <span className={styles.eventChipCancelled}>{notOn}</span>
      ) : (
        <>
          {!!awardCount && (
            <span className={styles.eventChipResult} title={`${awardCount} award${awardCount === 1 ? '' : 's'} given`} style={{ color: 'var(--logic-lime)' }}>
              🏆 {awardCount}
            </span>
          )}
          {hasScore && <span className={styles.eventChipScore}>{event.teamScore}–{event.opponentScore}</span>}
          {!span && event.result && (
            <span className={`${styles.eventChipResult} ${styles.eventChipResultWord}`} style={{ color: resultColor(event.result) }}>
              {resultWord(event.result)}
            </span>
          )}
        </>
      )}
    </>
  );
  const mismatchMark = mismatch && !cancelled
    ? <TriangleAlert size={12} style={{ color: 'var(--warning)', flexShrink: 0 }} aria-label="Lineup needs a look" />
    : null;
  const name = (
    <>
      {event.name}{oppSuffix && <span className={styles.eventChipOpp}>{oppSuffix}</span>}
      {/* dot-join-ok: the name and its grey source, as a club event's chip (ruling 4); /design 2026-12-08 asked to drop it
          from 390 cells, recorded as an owner call. */}
      {clubSource && <span className={styles.eventChipOpp}> · {CLUB_TIME_WORDS.fromTheClub}</span>}
    </>
  );
  // The list row's title: the name (a game's opponent beside it, no dot), and for a row that isn't happening the strike
  // with the quiet pill right after it (Ask 14). Where it came from has its own column, unstruck (/design D-1,
  // 2026-10-16; the column: owner, 2026-12-01).
  // dot-join-ok: takes the shared suffix's dot OFF for the list.
  const listName = <>{event.name}{oppSuffix && <span className={styles.eventChipOpp}>{oppSuffix.replace(' · ', ' ')}</span>}</>;
  const listTitle = notOn ? (
    <span className={styles.notOnTitle}>
      <span className={styles.notOnName}>{listName}</span>
      <span className={styles.eventChipCancelled}>{notOn}</span>
    </span>
  ) : listName;
  // Stage 5 (drawing tab 5): a practice this team gave away stays struck, saying to whom — in place of its source.
  const listDetail = cancelled && clubSource?.trade?.traded?.kind === 'given'
    ? GIVE_WORDS.givenLine(clubSource.trade.traded.otherTeam, clubSource.trade.traded.at)
    : clubSource ? CLUB_TIME_WORDS.fromTheClub : undefined;
  // The LIST view's face (standard §3.10, F-26 — owner-ruled 2026-09-16): one row in one frame,
  // the type icon as the one lead mark (the colour edge stays in the calendar cell, K-21), the
  // date-time as a date column, the name as a record read (400). The row is a real button that
  // opens the drawer; the Game day link sits BESIDE it in the same <li>, never inside it.
  if (listRow) {
    return (
      <CoachRow
        as="button"
        onClick={onClick}
        className={styles.schedRow}
        data-day={event.startsAt ? dayStr(event.startsAt) : undefined}
        // No whole-row fade (C1b: the fade was spent — the struck title is already the caption's grey); the strike and
        // the pill say it.
        mark={<Icon size={12} style={{ color }} aria-hidden />}
        lead={lead}
        leadKind={span ? 'text' : dayKey ? 'time' : 'date-time'}
        dated={listDate(event.startsAt ? dayStr(event.startsAt) : null, clock, sameDay, dayKey)}
        title={listTitle}
        titleWeight="plain"
        caption={listDetail}
        // Who is coming (Stage 4b): the row's count. Only the shortfall is coloured, in the event window's Out word style (ask 7).
        count={headcount
          ? <span className={styles.sheetDoorTone} data-tone={headcount.short ? 'out' : undefined}>{headcount.words}</span>
          : undefined}
        countWide={headcount?.short}
        trail={<>{mismatchMark}{states}</>}
        beside={gameDayHref ? <Link href={gameDayHref} className={styles.gdEntryBtn}>Game day</Link> : undefined}
      />
    );
  }
  const chip = (
    <CellChip
      as="button"
      onClick={onClick}
      colour={color}
      cancelled={cancelled}
      variant={event.isScrimmage && !cancelled ? 'scrimmage' : undefined}
      time={lead}
      states={states}
      name={name}
      flag={mismatchMark ? <span className={styles.calChipFlag}>{mismatchMark}</span> : null}
    />
  );
  if (!gameDayHref) return chip;
  return (
    <div className={styles.eventChipRow}>
      {chip}
      <Link href={gameDayHref} className={styles.gdEntryBtn}>Game day</Link>
    </div>
  );
}

/**
 * ANOTHER TEAM'S PRACTICE OFFERED TO THIS ONE (Club schedules Stage 5, Ask 9 A; the 5C drawing, approved 2026-11-30). It must
 * never read as booked: the whole edge dashed in the waiting colour, no kind's colour, the amber "Practice offer" pill on its
 * time line (a desk Month hides pills, so its name says "Offer: 15U AAA"). The list row is the Stage 5 drawing's dashed row
 * in the list's columns: "Practice", then who it is from (owner, 2026-12-01); the field is in the opened offer.
 * Opens the offer.
 */
export function PracticeOfferChip({ row, dayKey, listRow, month, onOpen, sameDay }: { row: PracticeOfferRow; dayKey?: string; listRow?: boolean; month?: boolean; onOpen?: (tradeId: string) => void; sameDay?: boolean }) {
  // dot-join-ok: the list's date column, a day and its time (C8, as every row beside it).
  const lead = dayKey ? fmtTime(row.startsAt) : `${dayWords(dayStr(row.startsAt))} · ${fmtTime(row.startsAt)}`;
  const pill = <TradePill side="asked" give />;
  const open = () => onOpen?.(row.tradeId);
  const Icon = EVENT_ICONS.practice;
  if (listRow) {
    return (
      <CoachRow as="button" onClick={open} className={`${styles.schedRow} ${styles.rowListOffer}`} data-day={dayStr(row.startsAt)}
        // The practice icon in the mark's own grey, never the kind's colour: nothing is booked.
        mark={<Icon size={12} aria-hidden />} lead={lead} leadKind={dayKey ? 'time' : 'date-time'} title={EVENT_LABELS.practice} titleWeight="plain"
        dated={listDate(dayStr(row.startsAt), fmtTime(row.startsAt), sameDay, dayKey)}
        caption={GIVE_WORDS.rowFrom(row.fromTeam)} trail={pill} />
    );
  }
  return (
    <CellChip as="button" onClick={open} colour="transparent" variant="offer" time={fmtTime(row.startsAt)} states={pill}
      title={GIVE_WORDS.cellTitle(row.fromTeam, row.place)}
      name={month ? GIVE_WORDS.monthName(row.fromTeam) : GIVE_WORDS.rowName(row.fromTeam)} />
  );
}

/** The offers on one club day. */
const offersOn = (data: ScheduleViewData, key: string) => (data.practiceOffers ?? []).filter(o => orgDayKey(o.startsAt) === key);

/** One event's row or chip, carrying the page's decorations — the one call every view makes. */
export function ScheduleEventChip({ event, decor, dayKey, listRow, sameDay }: { event: RepTeamEvent; decor: ScheduleRowDecor; dayKey?: string; listRow?: boolean; sameDay?: boolean }) {
  return (
    <EventChip
      event={event}
      dayKey={dayKey}
      onClick={() => decor.openEvent(event)}
      mismatch={decor.mismatchIds.has(event.id)}
      awardCount={decor.awardCountByEventId[event.id]}
      moved={decor.movedEventIds.has(event.id)}
      bookRecord={decor.bookRecordFor(event)}
      gameDayHref={decor.gameDayHrefById.get(event.id) ?? null}
      listRow={listRow}
      sameDay={sameDay}
      clubSource={decor.clubSourceOf?.(event) ?? null}
      headcount={decor.headcountFor?.(event) ?? null}
      placeClosed={!!decor.closureMarks?.[event.id]}
    />
  );
}

/** A row's club-local clock as a sortable "18:30" — every kind sorts on the clock it DISPLAYS. */
const clock24 = (iso: string) => formatInOrgZone(iso, { hour: '2-digit', minute: '2-digit', hour12: false });

/**
 * THE NOW LINE (C7, the design review 2026-10-10): where today falls in a season list — between the last played row
 * and the next, or above today's first row on a day with events. The timeline's now line, never a band: a band would
 * head the rows under it, and those aren't today's. The list opens with it at the top of its frame (C3).
 */
export function NowLine({ today }: { today: string }) {
  return (
    <li className={styles.rowListNow} data-now-line role="presentation">
      <span>{dayHeading(today, today)}</span>
    </li>
  );
}

export function ScheduleListView({ data, canAddEvents, onAddEvent, onHelp, readOnlyEmptyText }: {
  data: ScheduleViewData;
  canAddEvents: boolean;
  /** The empty state's "Add Event" — opens the header's add menu. */
  onAddEvent: () => void;
  onHelp: () => void;
  /** A team's schedule (admin): no create, no coach help — the empty state is this one sentence. */
  readOnlyEmptyText?: string;
}) {
  const { events, tryoutSessions, unmirroredGames, sport, tryoutsHref, decor } = data;
  const clubEvents = data.clubEvents ?? [];
  if (!events.length && !tryoutSessions.length && !unmirroredGames.length && !clubEvents.length && !data.practiceOffers?.length) {
    if (readOnlyEmptyText) return <p className={styles.calReadOnlyEmpty}>{readOnlyEmptyText}</p>;
    return (
      <CoachEmptyState
        icon={<Calendar size={22} aria-hidden />}
        eyebrow="Schedule"
        headline="No events scheduled yet"
        description="One calendar for games, practices, meetings and tournaments — with arrival times, field numbers and a tap-to-open map on each one."
        payoff="It's what the rest of the portal builds on: lineups attach to these games, attendance is taken from them, your Overview shows the next one, and families see the same dates you do."
        blocker={canAddEvents
          ? undefined
          : 'Adding events needs schedule access — ask your head coach to turn it on.'}
        primaryAction={canAddEvents ? {
          label: 'Add Event',
          icon: <Plus size={15} aria-hidden />,
          onClick: onAddEvent,
        } : undefined}
        secondaryAction={{
          label: 'How the schedule works',
          icon: <CircleHelp size={15} aria-hidden />,
          onClick: onHelp,
        }}
      />
    );
  }
  const grouped: Record<string, RepTeamEvent[]> = {};
  for (const e of events) {
    const mk = monthKey(e.startsAt);
    (grouped[mk] ??= []).push(e);
  }
  const tryByMonth: Record<string, RepTryoutSession[]> = {};
  for (const s of tryoutSessions) {
    const mk = tryoutSessionDay(s.startsAt).slice(0, 7); // the club's calendar month, like every event
    (tryByMonth[mk] ??= []).push(s);
  }
  // WI-2B: group the real tournament games by month too, so they list alongside self-entered
  // events. A game with no date yet (an unresolved bracket slot) has no month — collect those
  // separately so the list view still shows them (a trailing "To be scheduled" group) rather than
  // silently dropping them, matching the free-portal Schedule.
  const gamesByMonth: Record<string, CoachScheduleTournamentGame[]> = {};
  const tbdGames: CoachScheduleTournamentGame[] = [];
  for (const g of unmirroredGames) {
    const mk = (g.gameDate ?? '').slice(0, 7);
    if (mk) (gamesByMonth[mk] ??= []).push(g);
    else tbdGames.push(g);
  }
  const clubByMonth: Record<string, ClubEventDay[]> = {};
  for (const c of clubEvents) (clubByMonth[c.day.slice(0, 7)] ??= []).push(c);
  const offerByMonth: Record<string, PracticeOfferRow[]> = {};
  for (const o of data.practiceOffers ?? []) (offerByMonth[orgDayKey(o.startsAt).slice(0, 7)] ??= []).push(o);
  const months = Array.from(
    new Set([...Object.keys(grouped), ...Object.keys(tryByMonth), ...Object.keys(gamesByMonth), ...Object.keys(clubByMonth), ...Object.keys(offerByMonth)]),
  ).sort((a, b) => a.localeCompare(b));

  // The list as one flat run — each month's band, then its rows in time order — so the now line can be set between
  // two rows wherever today falls, even across a month with nothing left in it.
  // A row is drawn once it has its place: whether the row above is the same day decides if it says its date again.
  type Draw = (sameDay: boolean) => ReactNode;
  type Item = { kind: 'band'; month: string } | { kind: 'row'; day: string; at: string; node: ReactNode; key: string };
  const items: Item[] = [];
  for (const mk of months) {
    const trys = tryByMonth[mk] ?? [];
    const games = gamesByMonth[mk] ?? [];
    /**
     * ⚠ ONE CHRONOLOGICAL LIST, NOT THREE STACKED BLOCKS (owner, 2026-08-24). Sorted on the club-local day and
     * clock every row DISPLAYS, built as a comparable `YYYY-MM-DDTHH:mm`; undated rows sort last.
     */
    const row = (key: string, day: string, time: string, draw: Draw) =>
      ({ key, day: day || '9999-12-31', at: `${day || '9999-12-31'}T${time || '99:99'}`, draw });
    const rows = [
      ...(grouped[mk] ?? []).map(e => row(e.id, e.startsAt ? orgDayKey(e.startsAt) : '', e.startsAt ? clock24(e.startsAt) : '',
        sameDay => <ScheduleEventChip key={e.id} event={e} decor={decor} listRow sameDay={sameDay} />)),
      ...games.map(g => row(`g-${g.id}`, g.gameDate ?? '', g.startsAt ? clock24(g.startsAt) : '',
        sameDay => <TournamentGameChip key={`g-${g.id}`} game={g} listRow sameDay={sameDay} />)),
      ...trys.map(s => row(s.id, tryoutSessionDay(s.startsAt), clock24(s.startsAt),
        sameDay => <TryoutChip key={s.id} session={s} sport={sport} href={tryoutsHref} listRow sameDay={sameDay} />)),
      ...(clubByMonth[mk] ?? []).map(c => row(`ce-${clubEventDayKey(c)}`, c.day, c.allDay ? '00:00' : clock24(c.startsAt),
        sameDay => <ClubEventChip key={`ce-${clubEventDayKey(c)}`} row={c} onOpen={data.openClubEvent} listRow sameDay={sameDay} />)),
      ...(offerByMonth[mk] ?? []).map(o => row(`po-${o.tradeId}-${o.week}`, orgDayKey(o.startsAt), clock24(o.startsAt),
        sameDay => <PracticeOfferChip key={`po-${o.tradeId}-${o.week}`} row={o} onOpen={data.openPracticeOffer} listRow sameDay={sameDay} />)),
    ].sort((a, b) => a.at.localeCompare(b.at));
    items.push({ kind: 'band', month: mk }, ...rows.map((r, i): Item =>
      ({ kind: 'row', key: r.key, day: r.day, at: r.at, node: r.draw(i > 0 && rows[i - 1].day === r.day) })));
  }
  // Where today falls (C7 — `nowLineAt`, unit-tested): before the first row on or after today, closing the earlier
  // month when that row opens a later one; after the last row when the season is behind today.
  const today = tournamentToday();
  const nowAt = nowLineAt(items, today);

  // The LIST view is a row list on the recipe (§3.10, F-26): one frame on the card, compact
  // rows with a hairline, months as bands. The week and month views keep their chips (K-21).
  // It scrolls in its own frame at every width and opens on the now line (C3; the page sets the position).
  return (
    <CoachRowList label="Schedule">
      {items.map((item, i) => (
        <Fragment key={item.kind === 'band' ? `m-${item.month}` : item.key}>
          {i === nowAt && <NowLine today={today} />}
          {item.kind === 'band' ? <CoachRowBand>{monthWords(item.month)}</CoachRowBand> : item.node}
        </Fragment>
      ))}
      {nowAt === items.length && <NowLine today={today} />}
      {tbdGames.length > 0 && (
        <>
          <CoachRowBand>To be scheduled</CoachRowBand>
          {tbdGames.map(g => (
            <TournamentGameChip key={`g-${g.id}`} game={g} listRow />
          ))}
        </>
      )}
    </CoachRowList>
  );
}

export function ScheduleWeekView({ data, curWeek }: { data: ScheduleViewData; curWeek: string }) {
  const { events, tryoutSessions, unmirroredGames, sport, tryoutsHref, decor } = data;
  const today = tournamentToday();
  // The seven days from calendar parts, Monday first (C2) — never a locally-built midnight read back through a clock.
  const cells = weekDays(curWeek).map(key => {
    const dayEvents = sortDayEvents(events.filter(e => eventOnDay(e, key)));
    const dayTryouts = tryoutSessions.filter(s => tryoutSessionDay(s.startsAt) === key);
    const dayGames = unmirroredGames
      .filter(g => g.gameDate === key)
      .sort((a, b) => (a.startsAt ?? '').localeCompare(b.startsAt ?? ''));
    const dayClub = (data.clubEvents ?? []).filter(c => c.day === key);
    const dayOffers = offersOn(data, key);
    return {
      key, dayEvents, dayTryouts, dayGames, dayClub, dayOffers,
      hasEvents: dayEvents.length + dayTryouts.length + dayGames.length + dayClub.length + dayOffers.length > 0,
      // The phone's quiet line names its days in the one spelling ("Mon, Oct 5 – Tue, Oct 6"); an empty today
      // stands alone, said in words (C7).
      label: dayHeading(key, today),
      today: key === today,
    };
  });
  // A WEEK WITHOUT BLANKS (stage 2 · C2, owner ruling 2026-09-21): at ≤640 a run of empty days is
  // one quiet line and a day with something keeps its frame. Both forms render (the seven columns for ≥641, the
  // grouped stack for ≤640) and the stylesheet shows one per width, so the server and the browser agree on first
  // paint. The grouping is `groupWeekDays` (lib/coach-schedule-phone), unit-tested.
  const groups = groupWeekDays(cells);
  const byKey = new Map(cells.map(c => [c.key, c]));
  const renderDay = ({ key, dayEvents, dayTryouts, dayGames, dayClub, dayOffers }: (typeof cells)[number]) => (
          <div key={key} className={`${styles.calWeekDay}${key === today ? ` ${styles.calWeekDayToday}` : ''}`}>
            {/* The day's heading in the display face, in capitals (2026-09-28 ruling 1); today says so in words (C7). */}
            <div className={styles.calWeekDayLabel}>{dayHeading(key, today)}</div>
            <div className={styles.calWeekDayEvents}>
              {dayEvents.length === 0 && dayTryouts.length === 0 && dayGames.length === 0 && dayClub.length === 0 && dayOffers.length === 0
                ? <span className={styles.calWeekEmpty}>—</span>
                : (
                  <>
                    {dayEvents.map(e => (
                      <ScheduleEventChip key={e.id} event={e} decor={decor} dayKey={key} />
                    ))}
                    {dayGames.map(g => (
                      <TournamentGameChip key={`g-${g.id}`} game={g} dayKey={key} />
                    ))}
                    {dayTryouts.map(s => (
                      <TryoutChip key={s.id} session={s} sport={sport} dayKey={key} href={tryoutsHref} />
                    ))}
                    {dayClub.map(c => (
                      <ClubEventChip key={`ce-${clubEventDayKey(c)}`} row={c} dayKey={key} onOpen={data.openClubEvent} />
                    ))}
                    {dayOffers.map(o => (
                      <PracticeOfferChip key={`po-${o.tradeId}-${o.week}`} row={o} dayKey={key} onOpen={data.openPracticeOffer} />
                    ))}
                  </>
                )
              }
            </div>
          </div>
  );
  return (
    <>
      <div className={`${styles.calWeekGrid} ${styles.calWeekWide}`}>
        {cells.map(renderDay)}
      </div>
      <div className={styles.calWeekPhone}>
        {groups.map(g => g.kind === 'day'
          ? renderDay(byKey.get(g.key)!)
          : g.today
            ? <p key={g.from} className={`${styles.calWeekQuiet} ${styles.calWeekQuietToday}`}><b>{g.label}</b> · {WEEK_EMPTY_SUFFIX}</p>
            : <p key={g.from} className={styles.calWeekQuiet}>{weekEmptyLine(g.label)}</p>)}
      </div>
    </>
  );
}

export function ScheduleMonthView({ data, curMonth, selectedDay, onSelectDay, onOpenDay }: {
  data: ScheduleViewData;
  curMonth: string;
  /** The touch Month (≤768, C6): the tapped day, whose rows sit under the grid. */
  selectedDay: string;
  onSelectDay: (key: string) => void;
  /** "+N more" in a cell: one event opens it, several open the day list. `dayOffers`: the day's offered practices, which
   *  the list shows beside its events. */
  onOpenDay: (key: string, dayEvents: RepTeamEvent[], dayOffers: PracticeOfferRow[]) => void;
}) {
  const { events, tryoutSessions, unmirroredGames, sport, tryoutsHref, decor } = data;
  const today = tournamentToday();

  /**
   * One day's rows in the LIST's row shape with a time-only lead (`dayKey`) — the rows under the
   * touch Month (stage 2 · C2; ≤768 since 6c). Sorted the way the list sorts a month: on the club-local
   * clock every row displays, every kind together (the 2026-08-24 one-chronological-list rule).
   */
  function dayRows(key: string) {
    const rows = [
      ...sortDayEvents(events.filter(e => eventOnDay(e, key))).map(e => ({
        at: e.startsAt ? clock24(e.startsAt) : '99:99',
        node: <ScheduleEventChip key={e.id} event={e} decor={decor} dayKey={key} listRow />,
      })),
      ...unmirroredGames.filter(g => g.gameDate === key).map(g => ({
        at: g.startsAt ? clock24(g.startsAt) : '99:99',
        node: <TournamentGameChip key={`g-${g.id}`} game={g} dayKey={key} listRow />,
      })),
      ...tryoutSessions.filter(t => tryoutSessionDay(t.startsAt) === key).map(t => ({
        at: clock24(t.startsAt),
        node: <TryoutChip key={t.id} session={t} sport={sport} dayKey={key} href={tryoutsHref} listRow />,
      })),
      ...(data.clubEvents ?? []).filter(c => c.day === key).map(c => ({
        at: c.allDay ? '00:00' : clock24(c.startsAt),
        node: <ClubEventChip key={`ce-${clubEventDayKey(c)}`} row={c} dayKey={key} onOpen={data.openClubEvent} listRow />,
      })),
      ...offersOn(data, key).map(o => ({
        at: clock24(o.startsAt),
        node: <PracticeOfferChip key={`po-${o.tradeId}-${o.week}`} row={o} dayKey={key} onOpen={data.openPracticeOffer} listRow />,
      })),
    ].sort((a, b) => a.at.localeCompare(b.at));
    return rows.map(r => r.node);
  }

  // Monday first (C2): the cells come from calendar parts, like the Week one click away.
  const cells = monthCells(curMonth);

  const grid = (
    <div className={styles.calMonthGrid}>
      {WEEKDAY_HEADS.map(d => (
        <div key={d} className={styles.calMonthHeader}>{d}</div>
      ))}
      {cells.map((key, i) => {
        if (!key) return <div key={i} className={`${styles.calMonthCell} ${styles.calMonthCellPad}`} />;
        const dayEvents = sortDayEvents(events.filter(e => eventOnDay(e, key)));
        const dayTryouts = tryoutSessions.filter(s => tryoutSessionDay(s.startsAt) === key);
        const dayGames = unmirroredGames.filter(g => g.gameDate === key);
        const dayClub = (data.clubEvents ?? []).filter(c => c.day === key);
        const dayOffers = offersOn(data, key);
        // The desk cell's three: offers first, then the team's own events (the "+N more" counts what's left of both).
        const shownOffers = dayOffers.slice(0, 3);
        const eventRoom = 3 - shownOffers.length;
        // What the cell's three leave out, offers and events alike.
        const hidden = (dayOffers.length - shownOffers.length) + Math.max(0, dayEvents.length - eventRoom);
        const isToday = key === today;
        const isSelected = key === selectedDay;
        // The cell's accessible name on the touch Month, where the chips are dots: the day, in a sentence, and what
        // is on it.
        const longDay = `${isToday ? 'Today, ' : ''}${formatWeekdayDate(key)}`;
        const onDay = dayEvents.length + dayGames.length + dayTryouts.length + dayClub.length;
        // Games at a closed place waiting for a new date: said in the cell's name, since its dots are decoration.
        const needDate = dayEvents.filter(e => !!decor.closureMarks?.[e.id] && e.status !== 'cancelled').length;
        return (
          <div key={key} className={`${styles.calMonthCell} ${isToday ? styles.calMonthCellToday : ''}${isSelected ? ` ${styles.calMonthCellSelected}` : ''}`}>
            <span className={styles.calMonthDayNum}>{dayOfMonth(key)}</span>
            {/* THE CELL IS THE TAP on the touch Month (≤768, C6): a button over the whole cell selects
                the day and its rows appear under the grid. Rendered at every width and shown only
                at ≤768 by the stylesheet — a button INSIDE the cell rather than the cell as a
                button, because the desk's chips beneath are buttons of their own and a button
                cannot hold one. The dots are decoration; the name carries the day and its count. */}
            <button
              type="button"
              className={styles.calMonthDayBtn}
              aria-pressed={isSelected}
              aria-label={`${longDay}${onDay ? `, ${onDay} event${onDay === 1 ? '' : 's'}` : ''}${needDate ? `, ${needDate} ${needDate === 1 ? 'needs' : 'need'} a new date` : ''}${dayOffers.length ? `, ${dayOffers.length} practice offer${dayOffers.length === 1 ? '' : 's'}` : ''}`}
              onClick={() => onSelectDay(key)}
            />
            <span className={styles.calMonthDots} aria-hidden>
              {dayEvents.slice(0, 4).map(e => {
                const outlined = e.isScrimmage && e.status !== 'cancelled';
                const closed = !!decor.closureMarks?.[e.id] && e.status !== 'cancelled';
                return (
                  <span
                    key={e.id}
                    className={`${styles.calMonthDot}${outlined ? ` ${styles.calMonthDotOutline}` : ''}${closed ? ` ${styles.calMonthDotClosed}` : ''}${e.status === 'cancelled' ? ` ${styles.calMonthDotCancelled}` : ''}`}
                    style={{ color: EVENT_COLORS[e.eventType] }}
                  />
                );
              })}
              {dayGames.slice(0, 2).map(g => <span key={`g-${g.id}`} className={styles.calMonthDot} style={{ color: 'var(--warning)' }} />)}
              {dayTryouts.length > 0 && <span className={`${styles.calMonthDot} ${styles.calMonthDotOutline}`} style={{ color: 'var(--text-tertiary)' }} />}
              {dayClub.length > 0 && <span className={`${styles.calMonthDot} ${styles.calMonthDotOutline}`} style={{ color: 'var(--text-secondary)' }} />}
              {/* Stage 5 (the 5C drawing, tab 3, Ask 1 A): an offer waits that day — a dashed amber ring, never a booked dot. */}
              {dayOffers.length > 0 && <span className={`${styles.calMonthDot} ${styles.calMonthDotOffer}`} />}
            </span>
            {/* The desk Month says what and when (C6, F09): each chip the time over the title, cut with an ellipsis;
                up to three, then "+N more", which opens the day. */}
            <div className={styles.calMonthDayEvents}>
              {/* Stage 5 (/review 2026-11-30): an offer waits on an answer, so it leads the cell and counts in its three —
                  the cell never grows past them. */}
              {shownOffers.map(o => (
                <PracticeOfferChip key={`po-${o.tradeId}-${o.week}`} row={o} dayKey={key} month onOpen={data.openPracticeOffer} />
              ))}
              {dayEvents.slice(0, eventRoom).map(e => {
                // Multi-day tournament: continuation days get a "›" lead so the span reads as one run.
                const span = tournamentSpan(e);
                const isCont = !!span && key > span.start;
                const cancelled = e.status === 'cancelled';
                const label = span && span.days > 1 ? `${isCont ? '› ' : ''}${e.name}` : e.name;
                const time = span
                  ? (span.days > 1 ? `Day ${daysBetween(span.start, key) + 1}/${span.days}` : 'All day')
                  : (e.startsAt ? fmtTime(e.startsAt) : '');
                const placeClosed = !!decor.closureMarks?.[e.id] && !cancelled;
                const title = [
                  label, span ? formatEventDateRange(span.start, span.end, false) : null,
                  // The same hover words the week's chip carries; the cell itself shows an amber outline, no word.
                  placeClosed ? (decor.clubSourceOf?.(e) ? CLUB_TIME_WORDS.closedChip : MARK_WORDS.chipTitle) : null,
                  // The not-on word, as the row says it (Ask 14): a practice this team handed back reads Handed back.
                  e.isScrimmage ? SCRIMMAGE_LABEL : null, cancelled ? notOnWord(decor.clubSourceOf?.(e)?.handedBack) : null,
                ].filter(Boolean).join(' · ');
                return (
                  <CellChip
                    key={e.id}
                    as="button"
                    onClick={() => decor.openEvent(e)}
                    colour={EVENT_COLORS[e.eventType]}
                    cancelled={cancelled}
                    variant={e.isScrimmage && !cancelled ? 'scrimmage' : undefined}
                    closed={placeClosed}
                    title={title}
                    time={time}
                    name={label}
                  />
                );
              })}
              {hidden > 0 && (
                <button
                  type="button"
                  className={styles.calMonthMoreDots}
                  onClick={() => onOpenDay(key, dayEvents, dayOffers)}
                >
                  +{hidden} more
                </button>
              )}
              {dayGames.slice(0, 2).map(g => (
                <TournamentGameChip key={`g-${g.id}`} game={g} dayKey={key} />
              ))}
              {/* Cap tournament-game chips like events do, so a busy pool-play day can't overflow the
                  cell (Week/List views show the full set). */}
              {dayGames.length > 2 && (
                <span className={styles.calMonthMoreDots} title="Switch to Week or List to see all games">
                  +{dayGames.length - 2} game{dayGames.length - 2 === 1 ? '' : 's'}
                </span>
              )}
              {dayTryouts.slice(0, 1).map(s => (
                <TryoutChip key={s.id} session={s} sport={sport} dayKey={key} href={tryoutsHref} />
              ))}
              {dayClub.slice(0, 1).map(c => (
                <ClubEventChip key={`ce-${clubEventDayKey(c)}`} row={c} dayKey={key} onOpen={data.openClubEvent} />
              ))}
              {/* As the games' cap: the Week and List views show every one (/review 2026-11-28). */}
              {dayClub.length > 1 && (
                <span className={styles.calMonthMoreDots} title="Switch to Week or List to see all club events">
                  +{dayClub.length - 1} club event{dayClub.length - 1 === 1 ? '' : 's'}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
  // THE CHOSEN DAY'S ROWS UNDER THE GRID (the touch Month, ≤768): the list's own row shape with a time-only lead,
  // the day as the band in the one spelling ("Tue, Oct 13"; "Today · Sat, Oct 10"), and an empty day saying so once.
  // Hidden above 768, where the cells carry their chips and "+N more" opens the day sheet.
  const selectedRows = dayRows(selectedDay);
  return (
    <>
      {grid}
      <div className={styles.calMonthDayRows}>
        <CoachRowList label={`On ${formatWeekdayDate(selectedDay)}`}>
          <CoachRowBand>{dayHeading(selectedDay, today)}</CoachRowBand>
          {selectedRows.length > 0
            ? selectedRows
            : <CoachRow as="static" title={<span className={styles.calMonthQuiet}>{NOTHING_SCHEDULED}</span>} titleWeight="plain" />}
        </CoachRowList>
      </div>
    </>
  );
}

/**
 * ⚖ THE VIEW SWITCH — ONE control on every calendar (Club Tier 6c, Ask 13 — standard §11.3; owner 2026-10-10, §289): the
 * white card with the strong line, the chosen view olive, as hub v78 drew it (`.c6-seg`). The build first matched only the
 * chosen view's colour, and the coach's Schedule kept the portal's see-through `.viewToggle` beside the club's white switch
 * — the owner caught the two side by side. The coach's Schedule, the club Calendar and a team's schedule (admin) all render
 * this, never their own — the kit's `ViewSwitch` with the three calendar words.
 */
export type CalendarViewMode = 'list' | 'week' | 'month';
const CALENDAR_VIEW_WORD: Record<CalendarViewMode, string> = { list: 'List', week: 'Week', month: 'Month' };
export function CalendarViewSwitch<V extends CalendarViewMode>({ views, value, onChange, label }: {
  views: readonly V[]; value: V; onChange: (view: V) => void; label: string;
}) {
  return <ViewSwitch views={views.map(v => ({ id: v, label: CALENDAR_VIEW_WORD[v] }))} value={value} onChange={onChange} label={label} />;
}

/**
 * THE DATE ROW (Week / Month) — named arrows that step the calendar, and the range in the one spelling (C8): "Oct 5 – 11,
 * 2026", the year dropped on a phone; "October 2026". Every calendar draws it — the coach's schedule, a team's schedule
 * (admin) and the club Calendar (whose List is a week, so it passes 'week') — white boxes, as the switch (§289).
 */
export function ScheduleDateNav({ view, cursor, onStep, range, ends }: {
  view: 'week' | 'month'; cursor: string; onStep: (dir: -1 | 1) => void;
  /**
   * A range of the caller's own instead of the cursor's week — the club scheduler's grid (Club Tier 11a, Ask 27): a
   * schedule held on one weekday reads that weekday's dates seven at a time ("Oct 4 – Nov 15, 2026"), and the arrows
   * stop at the schedule's own ends (absent there, never a dead press).
   */
  range?: { long: string; short: string; canBack: boolean; canForward: boolean; prevLabel: string; nextLabel: string };
  /** The cursor's own week or month, with arrows that stop (absent, as at a range's end): the coach's trade list. */
  ends?: { canBack: boolean; canForward: boolean };
}) {
  const back = (range ?? ends)?.canBack ?? true, forward = (range ?? ends)?.canForward ?? true;
  return (
    <div className={styles.calNav}>
      {/* At a range's end the arrow is ABSENT — hidden in place so the dates never shift (absent beats disabled). */}
      <button type="button" className={styles.calNavBtn} onClick={() => onStep(-1)} style={back ? undefined : { visibility: 'hidden' }}
        aria-label={range?.prevLabel ?? (view === 'month' ? 'Previous month' : 'Previous week')}><ChevronLeft size={16} aria-hidden /></button>
      <span className={styles.calNavLabel}>
        {range ? (
          <>
            <span className={styles.calNavLong}>{range.long}</span>
            <span className={styles.calNavShort}>{range.short}</span>
          </>
        ) : view === 'month' ? monthWords(cursor) : (
          <>
            <span className={styles.calNavLong}>{weekRangeWords(cursor)}</span>
            <span className={styles.calNavShort}>{weekRangeWords(cursor, false)}</span>
          </>
        )}
        <span className={styles.calNavSizer} aria-hidden>
          <span className={styles.calNavLong}>{widestRangeWords(cursor)}</span>
          <span className={styles.calNavShort}>{widestRangeWords(cursor, false)}</span>
        </span>
      </span>
      <button type="button" className={styles.calNavBtn} onClick={() => onStep(1)} style={forward ? undefined : { visibility: 'hidden' }}
        aria-label={range?.nextLabel ?? (view === 'month' ? 'Next month' : 'Next week')}><ChevronRight size={16} aria-hidden /></button>
    </div>
  );
}

/** An empty chosen day, said once (the band already names it). */
export const NOTHING_SCHEDULED = 'Nothing scheduled.';
