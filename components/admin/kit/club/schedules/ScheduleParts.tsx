'use client';
/** Shared schedule state, team swatch, summary band, and statement components. */
import type { CSSProperties, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { RepChip, repKit } from '../RepKit';
import { SCHEDULE_SCREEN_WORDS, SCHEDULE_WORDS } from '@/lib/club-schedule-words';
import sch from './Schedules.module.css';

/**
 * A TEAM'S HOURS (owner 2026-11-24): the time on the clock, and — only when a half field or a shared slot made them
 * differ — the full-field hours the bill counts, as a small line under it. Six 1.5-hour Sundays, two on a half field:
 * "9 h" over "7.5 full-field hours". The clock is what a coach recognises; the full-field figure is what the time costs.
 */
export function HoursCell({ minutes, pricedMinutes }: { minutes: number; pricedMinutes: number }) {
  const tenth = (m: number) => Math.round((m / 60) * 10) / 10;
  return (
    <>
      {SCHEDULE_SCREEN_WORDS.hours(minutes / 60)}
      {tenth(pricedMinutes) !== tenth(minutes) && <span className={repKit.cellSub}>{SCHEDULE_SCREEN_WORDS.fullFieldHours(pricedMinutes / 60)}</span>}
    </>
  );
}

/** THE STATE PILL — every schedule wears its state, wherever its name is read (owner ruling 2026-11-14, replacing "a sent
 *  schedule with nothing waiting says nothing more"): Draft (grey) · In review (olive) · Final (green). A final schedule that
 *  has been edited since it was sent wears the amber Changed since sent BESIDE Final, never instead of it — the coaches
 *  still hold a settled schedule, with outstanding work on top. Whether it was billed is not a state: it reads inside the
 *  schedule, on the Bill tile. */
export function ScheduleStateChip({ state, changed }: { state: 'draft' | 'in_review' | 'final'; changed: boolean }) {
  if (state === 'final') {
    return changed
      ? <span className={sch.stateChips}><RepChip tone="good">{SCHEDULE_WORDS.final}</RepChip><RepChip tone="warn">{SCHEDULE_WORDS.changedSinceSent}</RepChip></span>
      : <RepChip tone="good">{SCHEDULE_WORDS.final}</RepChip>;
  }
  if (state === 'in_review') return <span className={sch.reviewChip}>{SCHEDULE_WORDS.inReview}</span>;
  return <RepChip>{SCHEDULE_WORDS.draft}</RepChip>;
}

/** A team's colour as a small square — the one lead mark a list row carries (§3.10.7), never a rail on the row. */
export function Swatch({ colour }: { colour: string }) {
  return <span className={sch.swatch} style={{ '--tc': colour } as CSSProperties} aria-hidden />;
}

/** The statement box: one bold lead, the rest, and its bullets — what saving (or sending) does, said once. */
export function Statement({ lead, rest, bullets }: { lead: ReactNode; rest?: ReactNode; bullets?: readonly string[] }) {
  return (
    <div className={sch.statement}>
      <b>{lead}</b>{rest ? <> {rest}</> : null}
      {bullets && bullets.length > 0 && <ul>{bullets.map(b => <li key={b}>{b}</li>)}</ul>}
    </div>
  );
}

/** The joined band: tiles CONNECTED, never cards with gaps (2026-10-08) — Fair shares' four figures. `across`: one row of
 *  four, above the toolbar (Fair shares B); otherwise two by two. */
export function JoinedBand({ tiles, label, across = false, rowsOnPhone = false }: {
  label: string; across?: boolean;
  /** Stage 5: label/value rows on a phone (a schedule's four figures, hub tab 6's 390 px frame). */
  rowsOnPhone?: boolean;
  /** `onOpen`: the tile is a door (13c Session C, C4 — the Bill tile opens Fair shares and the bill), its label wearing
   *  the shipped door arrow. */
  tiles: { key: string; label: string; value: ReactNode; amber?: boolean; quiet?: boolean; onOpen?: () => void }[];
}) {
  return (
    <div className={`${sch.band}${across ? ` ${sch.bandAcross}` : ''}${rowsOnPhone ? ` ${sch.bandRows}` : ''}`} role="group" aria-label={label}>
      {tiles.map(t => {
        const inner = <>
          <span className={sch.bandLabel}>{t.label}{t.onOpen && <ArrowRight size={13} aria-hidden className={sch.bandArrow} />}</span>
          <span className={`${sch.bandValue}${t.amber ? ` ${sch.amber}` : ''}${t.quiet ? ` ${sch.bandValueQuiet}` : ''}`}>{t.value}</span>
        </>;
        return t.onOpen
          ? <button key={t.key} type="button" className={`${sch.bandTile} ${sch.bandDoor}`} onClick={t.onOpen}>{inner}</button>
          : <div key={t.key} className={sch.bandTile}>{inner}</div>;
      })}
    </div>
  );
}
