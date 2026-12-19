'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { CalendarDays } from 'lucide-react';
import { CoachRow, CoachRowBand, CoachRowList } from '@/components/coaches/CoachRowList';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import BottomSheet from '@/components/admin/BottomSheet';
import { coachWarmAttr } from '@/lib/coach-warm-preview';
import { formatShortWeekdayDate } from '@/lib/timezone';
import {
  SCHEDULE_WORDS as W, attendanceCount, attendanceLine, dayBand, earlierWindow, emptyWords, groupCounts, inGroup, laterWindow, rowStateWords,
  rowTime, rowTitle, sortRows, tournamentDayLine, uniqueBy, NEAREST_ALL, type ScheduleNearest, type SchedulePayload, type ScheduleRow,
  firstInView, mergeShared,
} from '@/lib/my-schedule-view';
import warm from './warmTheme.module.css';
import styles from './ScheduleClient.module.css';

const ALL = NEAREST_ALL;
const SECTIONS = ['teams', 'clubs', 'following'] as const;

/** The one read: a window of the list, or (`near=1`) the nearest days an empty list points at. */
async function readSchedule<T>(query: string): Promise<T> {
  const res = await fetch(`/api/consumer/schedule${query}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}
const readWindow = (w?: { from: string; to: string }) => readSchedule<SchedulePayload>(w ? `?from=${w.from}&to=${w.to}` : '');
const readNearest = (from: string, to: string) => readSchedule<ScheduleNearest>(`?near=1&from=${from}&to=${to}`);


/**
 * Schedule (One app R1, Session 3 — drawing ONE_APP_R1_SCHEDULE_DRAWING.html, all eight asks ruled 2026-12-18): one person's
 * list, by day, of everything they can already open — their teams, their clubs' own events and tournament days, the teams they
 * follow. Opens on today, four weeks at a time (ruling 4); one olive pill narrows it to one team, club or followed team (ruling
 * 5); the list only, on a phone and a computer (ruling 3). A row opens a sheet that reads and has one named door; nothing is
 * edited here. Every window is ONE request (/api/consumer/schedule, lib/my-schedule.ts).
 */
export default function ScheduleClient() {
  const [data, setData] = useState<SchedulePayload | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<'earlier' | 'later' | null>(null);
  const [moreFailed, setMoreFailed] = useState<'earlier' | 'later' | null>(null);
  const [pick, setPick] = useState<string>(ALL);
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

  const load = useCallback(async () => {
    try {
      setData(await readWindow());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const more = useCallback(async (which: 'earlier' | 'later') => {
    if (!data || busy) return;
    setBusy(which);
    try {
      const next = await readWindow(which === 'later' ? laterWindow(data.to) : earlierWindow(data.from));
      // The earlier days arrive ABOVE what is being read: note it now, put it back once they render (ask 2 = A). Later days
      // land below and leave it where it is, but the pill can first appear above the list with them, so both hold it.
      anchor.current = readAnchor(pageRef.current);
      setData(d => d && {
        ...d,
        from: which === 'earlier' ? next.from : d.from,
        to: which === 'later' ? next.to : d.to,
        // A row or a pick read twice (the edge of a window) is kept once — the newer row, the first pick. Rows join by the
        // server's own rule, so a coach's game and its followed copy read in two windows (their days come from different
        // zones) are still one row (3F).
        rows: mergeShared([...next.rows, ...d.rows]),
        groups: uniqueBy([...d.groups, ...next.groups], g => g.id),
      });
      setMoreFailed(null);
    } catch {
      setMoreFailed(which);
    } finally {
      setBusy(null);
    }
  }, [data, busy]);

  const groups = useMemo(() => data?.groups ?? [], [data]);
  const picked = groups.some(g => g.id === pick) ? pick : ALL;
  const counts = useMemo(() => groupCounts(data?.rows ?? []), [data]);
  const rows = useMemo(() => sortRows((data?.rows ?? []).filter(r => picked === ALL || inGroup(r, picked))), [data, picked]);
  // Whose it is leads the title only while more than one thing is on the list (the drawing's one-team coach reads "Practice").
  const showWho = picked === ALL && groups.length > 1;
  // Everything first, then Your teams, Your clubs, Following — each pick with how many rows it has on what is loaded.
  const pickOptions = useMemo(() => [
    { id: ALL, label: W.everything, detail: data?.rows.length ?? 0 },
    ...SECTIONS.flatMap(section => groups.filter(g => g.section === section).map(g => ({
      id: g.id, label: g.name, group: W.sections[section], detail: counts.get(g.id) ?? 0,
    }))),
  ], [data, groups, counts]);
  const today = data?.today ?? '';
  const empty = !!data && data.rows.length === 0 && groups.length === 0;

  /* An empty list says which days it read and points at the nearest thing (owner 2026-12-18): one read, only while the list
     is empty, for every pick at once, so changing the pick over the same days asks nothing more. */
  const [near, setNear] = useState<ScheduleNearest | null>(null);
  const from = data?.from ?? '';
  const to = data?.to ?? '';
  const nearKnown = !!near && near.from === from && near.to === to;
  const needNear = !!data && !empty && rows.length === 0 && !nearKnown;
  useEffect(() => {
    if (!needNear) return;
    let live = true;
    // A failed read leaves the plain line and both buttons: the list still works without its pointer.
    readNearest(from, to).then(n => { if (live) setNear(n); }, () => {});
    return () => { live = false; };
  }, [needNear, from, to]);
  const before = nearKnown ? near!.before[picked] ?? null : null;
  const after = nearKnown ? near!.after[picked] ?? null : null;
  // A followed team shows what its public page shows: games. Say "No games" only when every pick in view is one.
  const gamesOnly = picked === ALL ? groups.length > 0 && groups.every(g => g.section === 'following') : groups.find(g => g.id === picked)?.section === 'following';
  const emptyLine = data && rows.length === 0 ? emptyWords({ from, to, today, gamesOnly, before, after, known: nearKnown }) : null;
  // Once the nearest days are known, a way that leads nowhere is not offered (Show later on a team with nothing ahead).
  const showEarlier = !(emptyLine && nearKnown && !before);
  const showLater = !(emptyLine && nearKnown && !after);

  return (
    <div className={`${warm.warmTab} ${styles.ground}`} {...coachWarmAttr}>
      <div className={styles.page} ref={pageRef}>
        <h1 className={styles.title}>{W.title}</h1>

        {groups.length > 1 && (
          <div className={styles.tools}>
            {/* The product's pick-one pill (the club calendar's Team filter's family): a menu on a computer, the sheet on a
                phone, headings and a count at each row's end. It chooses what is read, so it leads. */}
            <SingleSelectDropdown lead label={W.pickTitle} value={picked} onChange={setPick} options={pickOptions} />
          </div>
        )}

        {!data && !failed && <div className={styles.skeleton} aria-hidden />}
        {failed && !data && (
          <p className={styles.quiet} role="status">
            {W.failed} <button type="button" className={styles.retry} onClick={() => void load()}>{W.retry}</button>
          </p>
        )}

        {empty && (
          <div className={styles.empty}>
            <CalendarDays size={28} aria-hidden />
            <p className={styles.emptyTitle}>{W.emptyTitle}</p>
            <p className={styles.quiet}>{W.emptyBody}</p>
            <Link href="/discover" className={styles.cta}>{W.findTeam}</Link>
          </div>
        )}

        {data && !empty && (
          <CoachRowList label={W.title}>
            {showEarlier && (
              <li className={styles.moreItem}>
                <button type="button" className={styles.more} onClick={() => void more('earlier')} disabled={busy !== null}>{W.earlier}</button>
              </li>
            )}
            {emptyLine
              ? <CoachRow title={emptyLine.title} titleWeight="plain" caption={emptyLine.pointer ?? undefined} />
              : <Days rows={rows} today={today} from={data.from} to={data.to} showWho={showWho} onOpen={setOpen} />}
            {showLater && (
              <li className={styles.moreItem}>
                <button type="button" className={styles.more} onClick={() => void more('later')} disabled={busy !== null}>{W.later}</button>
              </li>
            )}
          </CoachRowList>
        )}
        {moreFailed && (
          <p className={styles.quiet} role="status">{W.moreFailed} <button type="button" className={styles.retry} onClick={() => void more(moreFailed)}>{W.retry}</button></p>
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

/** The first of the list's rows and day bands still on screen, and where it sits (Show earlier's anchor). */
function readAnchor(root: HTMLElement | null): { el: Element; top: number } | null {
  if (!root) return null;
  const items = [...root.querySelectorAll('li[data-row-list-row], li[data-row-band]')];
  const boxes = items.map(el => el.getBoundingClientRect());
  const i = firstInView(boxes);
  return i < 0 ? null : { el: items[i], top: boxes[i].top };
}

/** The rows by day: a band per day ("Today · Thu, May 20" said in words), and a "Now" line when nothing is on today. */
function Days({ rows, today, from, to, showWho, onOpen }: {
  rows: ScheduleRow[]; today: string; from: string; to: string; showWho: boolean; onOpen: (r: ScheduleRow) => void;
}) {
  const nowLine = today >= from && today <= to && !rows.some(r => r.day === today);
  const nowAt = nowLine ? rows.findIndex(r => r.day > today) : -1;
  const out: ReactNode[] = [];
  let lastDay = '';
  rows.forEach((r, i) => {
    if (i === nowAt) out.push(<NowLine key="now" />);
    if (r.day !== lastDay) {
      lastDay = r.day;
      out.push(<CoachRowBand key={`band:${r.day}`}><span className={r.day === today ? styles.todayBand : undefined}>{dayBand(r.day, today)}</span></CoachRowBand>);
    }
    out.push(<Row key={r.key} row={r} showWho={showWho} onOpen={onOpen} />);
  });
  if (nowLine && nowAt === -1) out.push(<NowLine key="now" />);
  return <>{out}</>;
}

function NowLine() {
  return (
    <li className={styles.nowItem} role="presentation">
      <span className={styles.nowLine}><span className={styles.nowWord}>{W.now}</span></span>
    </li>
  );
}

function Row({ row: r, showWho, onOpen }: { row: ScheduleRow; showWho: boolean; onOpen: (r: ScheduleRow) => void }) {
  const struck = r.state === 'cancelled';
  const state = rowStateWords(r);
  const caption = r.tournamentDay ? tournamentDayLine(r.tournamentDay) : r.place;
  return (
    <CoachRow
      as="button"
      aria-haspopup="dialog"
      onClick={() => onOpen(r)}
      lead={<span className={struck ? styles.struck : undefined}>{rowTime(r)}</span>}
      leadKind="time"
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
