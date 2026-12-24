'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { asIs, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import LoadingState from '@/components/shared/LoadingState';
import { APP_LOADING } from '@/lib/bar-loading-words';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { CoachRow, CoachRowBand, CoachRowList } from '@/components/coaches/CoachRowList';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import BottomSheet from '@/components/admin/BottomSheet';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { addCalendarDays, formatShortWeekdayDate } from '@/lib/timezone';
import {
  SCHEDULE_WORDS as W, attendanceCount, attendanceLine, rowStateWords, rowTime, rowTitle, sortRows, tournamentDayLine,
  firstInView, mergeShared, PICK_ALL, type ScheduleGroup, type SchedulePage, type SchedulePayload, type ScheduleRow,
} from '@/lib/my-schedule-view';
import { monthWords, stackedDay } from '@/lib/calendar-recipe';
import warm from './warmTheme.module.css';
import FindTeamButton from './FindTeamButton';
import styles from './ScheduleClient.module.css';

const ALL = PICK_ALL;
const SECTIONS = ['teams', 'clubs', 'following'] as const;

/** The one read: what the list opens with, or the next page either way (Show earlier, Show later). */
async function readSchedule<T>(query: string, take: QuietRead = asIs): Promise<T> {
  const res = await take(fetch(`/api/consumer/schedule${query}`, { cache: 'no-store' }));
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
const groupParam = (pick: string) => (pick === ALL ? '' : `group=${encodeURIComponent(pick)}`);
const readFirst = (pick: string, take?: QuietRead) => readSchedule<SchedulePayload>(pick === ALL ? '' : `?${groupParam(pick)}`, take);
const readPage = (dir: 'after' | 'before', day: string, pick: string, take?: QuietRead) =>
  readSchedule<SchedulePage>(`?dir=${dir}&day=${day}${pick === ALL ? '' : `&${groupParam(pick)}`}`, take);

/** What is loaded for one pick: the payload, and the first day shown (rows before it are held for Show earlier). */
type Loaded = SchedulePayload & { pick: string; shownFrom: string };
type Way = 'earlier' | 'later';

/**
 * Schedule (One app R1, Session 3 — drawing ONE_APP_R1_SCHEDULE_DRAWING.html, asks ruled 2026-12-18; month headings with the date
 * on each row, ruled 2026-12-19): one person's list, in day order,
 * of everything they can already open — their teams, their clubs' own events and tournament days, the teams they follow. Opens
 * on today, TWENTY AT A TIME (owner 2026-12-18, replacing ruling 4's four weeks: a quiet team's next game is the first row, never
 * an empty month); one olive pill narrows it to one team, club or followed team (ruling 5), and the pick is read for itself;
 * the list only, on a phone and a computer (ruling 3). Show earlier and Show later are offered only toward something: the page
 * before today is read with the first one and held, and every page says whether more lies past it. A row opens a sheet that
 * reads and has one named door; nothing is edited here.
 */
export default function ScheduleClient() {
  const [data, setData] = useState<Loaded | null>(null);
  // The pill's picks outlive a pick's reload, so the pill stays put while the list under it reads.
  const [groups, setGroups] = useState<ScheduleGroup[]>([]);
  const [pick, setPick] = useState<string>(ALL);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<Record<Way, boolean>>({ earlier: false, later: false });
  const [moreFailed, setMoreFailed] = useState<Way | null>(null);
  /* The row sheet attaches inside the warm ground, not on <body>: the --home-* tokens live on the ground, so a sheet on
     <body> fell back to the admin's dark surface and the door lost its olive fill (owner 2026-12-18). */
  const [sheetHost, setSheetHost] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState<ScheduleRow | null>(null);
  /* Show earlier keeps the reader's place (3F ask 2 = A, 2026-12-18): the row on screen when the earlier days arrive stays at
     the same height, and they sit above it, one short scroll up. Before paint, so nothing flashes. */
  const pageRef = useRef<HTMLDivElement>(null);
  const anchor = useRef<{ el: Element; top: number } | null>(null);
  useLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    if (!a || !a.el.isConnected) return;
    const shift = a.el.getBoundingClientRect().top - a.top;
    // Instant: the site scrolls smoothly by default, and a glide back would be the very jump this undoes.
    if (shift) window.scrollBy({ top: shift, behavior: 'instant' });
  }, [data]);

  // A Show earlier tap that lands while the page before is still being read is kept, and shown the moment it arrives.
  const revealWhenRead = useRef(false);
  // Each pick's read is numbered: an answer for a pick no longer chosen is dropped, never drawn over the new one.
  const reads = useRef(0);
  const load = useCallback(async (which: string) => {
    const mine = ++reads.current;
    setData(null);
    setFailed(false);
    setMoreFailed(null);
    setBusy({ earlier: false, later: false });
    revealWhenRead.current = false;
    try {
      const first = await readFirst(which);
      if (mine !== reads.current) return;
      setGroups(first.groups);
      setData({ ...first, pick: which, shownFrom: first.today });
    } catch {
      if (mine === reads.current) setFailed(true);
    }
  }, []);
  useEffect(() => { void load(ALL); }, [load]);
  // Back after a minute away (One app C2-A): what is on the list is read again, as far each way as the person had opened it, and
  // swapped in place.
  const dataRef = useRef<Loaded | null>(null);
  useLayoutEffect(() => { dataRef.current = data; }, [data]);
  const readAgain = useCallback(async (quiet: QuietRead) => {
    const was = dataRef.current;
    if (!was) return;
    const mine = reads.current;
    try {
      const next: Loaded = { ...(await readFirst(was.pick, quiet)), pick: was.pick, shownFrom: was.shownFrom };
      const later = async () => {
        while (next.moreAfter && next.to < was.to) {
          const page = await readPage('after', addCalendarDays(next.to, 1), was.pick, quiet);
          if (!(page.edge > next.to)) break; // a page that does not move on would ask for ever
          next.rows = mergeShared([...next.rows, ...page.rows]); next.to = page.edge; next.moreAfter = page.more;
        }
      };
      const earlier = async () => {
        while (next.moreBefore && next.from > was.from) {
          const page = await readPage('before', next.from, was.pick, quiet);
          if (!(page.edge < next.from)) break; // a page that does not move on would ask for ever
          next.rows = mergeShared([...page.rows, ...next.rows]); next.from = page.edge; next.moreBefore = page.more;
        }
      };
      await Promise.all([later(), earlier()]);
      // A new day began while it was away: a list that opened on today still opens on today.
      if (was.shownFrom === was.today) next.shownFrom = next.today;
      if (mine !== reads.current || dataRef.current !== was) return;
      anchor.current = readAnchor(pageRef.current);
      setGroups(next.groups);
      setData(next);
    } catch { /* the list on screen stays */ }
  }, []);
  useFreshOnReturn(quiet => void readAgain(quiet), { enabled: !!data, paused: busy.earlier || busy.later });
  const choose = useCallback((id: string) => {
    // The pick already shown is not read again (the list would blink to its placeholder for nothing).
    if (id === (data?.pick ?? pick)) return;
    setPick(id);
    void load(id);
  }, [load, data, pick]);


  /** Read the next page one way into what is loaded; `show` reveals an earlier page as it lands (else it is held). */
  const fetchPage = useCallback(async (way: Way, d: Loaded, show: boolean) => {
    const mine = reads.current;
    setBusy(b => ({ ...b, [way]: true }));
    try {
      const page = way === 'later' ? await readPage('after', addCalendarDays(d.to, 1), d.pick) : await readPage('before', d.from, d.pick);
      if (mine !== reads.current) return;
      const reveal = show || (way === 'earlier' && revealWhenRead.current);
      if (way === 'earlier') revealWhenRead.current = false;
      // The new rows can land above what is being read (an earlier page, or the pill first appearing): hold its place.
      if (reveal) anchor.current = readAnchor(pageRef.current);
      setData(x => x && {
        ...x,
        // A row read twice is kept once, by the server's own rule (a coach's game and its followed copy are one row, 3F).
        rows: mergeShared([...page.rows, ...x.rows]),
        from: way === 'earlier' ? page.edge : x.from,
        to: way === 'later' ? page.edge : x.to,
        moreBefore: way === 'earlier' ? page.more : x.moreBefore,
        moreAfter: way === 'later' ? page.more : x.moreAfter,
        shownFrom: way === 'earlier' && reveal ? page.edge : x.shownFrom,
      });
      // Only this way's own failure is cleared: a held page landing never hides a Show later that failed.
      setMoreFailed(f => (f === way ? null : f));
    } catch {
      // A held page that failed is asked again on the tap; only a page someone asked for says so.
      if (mine === reads.current && (show || (way === 'earlier' && revealWhenRead.current))) {
        revealWhenRead.current = false;
        setMoreFailed(way);
      }
    } finally {
      if (mine === reads.current) setBusy(b => ({ ...b, [way]: false }));
    }
  }, []);

  const held = !!data && data.rows.some(r => r.day < data.shownFrom);
  const more = useCallback((way: Way) => {
    if (!data) return;
    if (way === 'later') { if (!busy.later) void fetchPage('later', data, true); return; }
    if (held) {
      // The page before is already here: show it at once, and read the one before that to hold for the next tap.
      anchor.current = readAnchor(pageRef.current);
      const shown = { ...data, shownFrom: data.from };
      setData(shown);
      if (data.moreBefore && !busy.earlier) void fetchPage('earlier', shown, false);
      return;
    }
    // Nothing held yet: read it now, or, while the held page is still on its way, show it when it lands.
    if (busy.earlier) revealWhenRead.current = true;
    else void fetchPage('earlier', data, true);
  }, [data, busy, held, fetchPage]);

  const picked = groups.some(g => g.id === pick) ? pick : ALL;
  const rows = useMemo(() => (data ? sortRows(data.rows.filter(r => r.day >= data.shownFrom)) : []), [data]);
  // Whose it is leads the title only while more than one thing is on the list (the drawing's one-team coach reads "Practice").
  const showWho = picked === ALL && groups.length > 1;
  // Everything first, then Your teams, Your clubs, Following. No count at a row's end: each pick is read for itself.
  const pickOptions = useMemo(() => [
    { id: ALL, label: W.everything },
    ...SECTIONS.flatMap(section => groups.filter(g => g.section === section).map(g => ({ id: g.id, label: g.name, group: W.sections[section] }))),
  ], [groups]);
  const today = data?.today ?? '';
  const empty = !!data && data.rows.length === 0 && groups.length === 0;
  // Each way is offered only toward something (owner 2026-12-18): nothing ahead is no button and no line.
  const canEarlier = held || !!data?.moreBefore;
  const canLater = !!data?.moreAfter;
  const nothing = !!data && !empty && rows.length === 0 && !canEarlier && !canLater;

  return (
    <div className={`${warm.warmTab} ${styles.ground}`} {...coachWarmAttr} data-app-floor="">
      <div className={styles.page} ref={pageRef}>
        {/* At phone width the app's top bar names the page (One app C1-A). */}
        <h1 className={styles.title} data-bar-named="">{W.title}</h1>

        {groups.length > 1 && (
          <div className={styles.tools}>
            {/* The product's pick-one pill (the club calendar's Team filter's family): a menu on a computer, the sheet on a
                phone, with headings. It chooses what is read, so it leads. */}
            <SingleSelectDropdown lead label={W.pickTitle} value={picked} onChange={choose} options={pickOptions} />
          </div>
        )}

        {!data && !failed && <LoadingState label={APP_LOADING['/schedule']} inline />}
        {failed && !data && (
          <p className={styles.quiet} role="status">
            {W.failed} <button type="button" className={styles.retry} onClick={() => void load(pick)}>{W.retry}</button>
          </p>
        )}

        {empty && (
          <div className={styles.empty}>
            <CalendarDays size={28} aria-hidden />
            <p className={styles.emptyTitle}>{W.emptyTitle}</p>
            <p className={styles.quiet}>{W.emptyBody}</p>
            <FindTeamButton />
          </div>
        )}

        {nothing && <p className={styles.quiet}>{W.emptyTitle}.</p>}

        {data && !empty && !nothing && (
          <CoachRowList label={W.title} className={styles.list}>
            {canEarlier && (
              <li className={styles.moreItem}>
                <button type="button" className={styles.more} onClick={() => more('earlier')}>{W.earlier}</button>
              </li>
            )}
            <Months rows={rows} today={today} from={data.shownFrom} to={data.to} showWho={showWho} onOpen={setOpen} />
            {canLater && (
              <li className={styles.moreItem}>
                <button type="button" className={styles.more} onClick={() => more('later')} disabled={busy.later}>{W.later}</button>
              </li>
            )}
          </CoachRowList>
        )}
        {moreFailed && (
          <p className={styles.quiet} role="status">{W.moreFailed} <button type="button" className={styles.retry} onClick={() => more(moreFailed)}>{W.retry}</button></p>
        )}
      </div>

      <div className={styles.sheetHost} ref={setSheetHost} />
      <BottomSheet
        portalTo={sheetHost}
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? rowTitle(open, true) : undefined}
        subtitle={open ? `${formatShortWeekdayDate(open.day)}, ${rowTime(open)}` : undefined}
        footer={open ? <Link href={open.door.href} className={styles.door}>{open.door.label}</Link> : undefined}
      >
        {open && <RowFacts row={open} />}
      </BottomSheet>
    </div>
  );
}

/** The first of the list's rows still on screen, and where it sits (Show earlier's anchor). Rows only: a month heading stays
 *  pinned under the top bar, so it never moves when the earlier days arrive. */
function readAnchor(root: HTMLElement | null): { el: Element; top: number } | null {
  if (!root) return null;
  const items = [...root.querySelectorAll('li[data-row-list-row]')];
  const boxes = items.map(el => el.getBoundingClientRect());
  const i = firstInView(boxes);
  return i < 0 ? null : { el: items[i], top: boxes[i].top };
}

/** The rows by month: a heading for each month, the date on the row (owner 2026-12-19), and a "Now" line when nothing is on
 *  today. The line only ever sits BETWEEN a finished row and the next one: at the top or bottom of the list it divides
 *  nothing and just repeats what the dates already say (owner 2026-12-18). */
function Months({ rows, today, from, to, showWho, onOpen }: {
  rows: ScheduleRow[]; today: string; from: string; to: string; showWho: boolean; onOpen: (r: ScheduleRow) => void;
}) {
  const nowLine = today >= from && today <= to && !rows.some(r => r.day === today);
  const nowAt = nowLine ? rows.findIndex(r => r.day > today) : -1;
  const out: ReactNode[] = [];
  let lastMonth = '';
  rows.forEach((r, i) => {
    if (i === nowAt && i > 0) out.push(<NowLine key="now" />);
    const month = r.day.slice(0, 7);
    if (month !== lastMonth) {
      lastMonth = month;
      out.push(<CoachRowBand key={`band:${month}`}>{monthWords(month)}</CoachRowBand>);
    }
    // The now line never falls inside a day, so the row above is the one that decides.
    out.push(<Row key={r.key} row={r} today={today} sameDay={i > 0 && rows[i - 1].day === r.day} showWho={showWho} onOpen={onOpen} />);
  });
  return <>{out}</>;
}

function NowLine() {
  return (
    <li className={styles.nowItem} role="presentation">
      <span className={styles.nowLine}><span className={styles.nowWord}>{W.now}</span></span>
    </li>
  );
}

function Row({ row: r, today, sameDay, showWho, onOpen }: {
  row: ScheduleRow; today: string; sameDay: boolean; showWho: boolean; onOpen: (r: ScheduleRow) => void;
}) {
  const struck = r.state === 'cancelled';
  const state = rowStateWords(r);
  const caption = r.tournamentDay ? tournamentDayLine(r.tournamentDay) : r.place;
  const time = <span className={struck ? styles.struck : undefined}>{rowTime(r)}</span>;
  return (
    <CoachRow
      as="button"
      aria-haspopup="dialog"
      onClick={() => onOpen(r)}
      // A computer reads the clock after the date; a phone reads it at the row's end (the same words, one of them drawn).
      lead={time}
      leadKind="time"
      dated={{ ...stackedDay(r.day, today), sameDay, time, everyWidth: true, trailOverCount: true }}
      title={<span className={struck ? styles.struck : undefined}>{rowTitle(r, showWho)}</span>}
      caption={caption ?? undefined}
      count={attendanceCount(r.attendance)}
      trail={state ? <span className={styles.state} data-state={r.result ? 'result' : r.state}>{state}</span> : undefined}
      door="chevron"
      data-day={r.day}
    />
  );
}

/** The sheet: it reads first — where, the state, attendance for a coach, a tournament day's games. No form, no foot of buttons. */
function RowFacts({ row: r }: { row: ScheduleRow }) {
  const state = rowStateWords(r);
  const where = r.tournamentDay ? tournamentDayLine(r.tournamentDay) : r.place;
  return (
    <dl className={styles.facts}>
      {where && (<><dt>{r.tournamentDay ? W.sheet.games : W.sheet.where}</dt><dd>{where}</dd></>)}
      {state && (<><dt>{r.result ? W.sheet.result : W.sheet.status}</dt><dd>{state}</dd></>)}
      {r.attendance && (<><dt>{W.sheet.attendance}</dt><dd>{attendanceLine(r.attendance)}</dd></>)}
    </dl>
  );
}
