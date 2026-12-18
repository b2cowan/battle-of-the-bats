'use client';
/**
 * "FIELD TIME FROM YOUR PERMIT" — the event window's section (Board Ready Stage 5 Part 2, Session 2; drawing tab 2; rulings 2,
 * 4, 7, 8). Between Where and Shown to, and only when the venue is on one of the club's permits or schedules on the event's
 * days (absent otherwise, with no line). Each row is a tick, a title and a hint under it: every slot of every schedule at that
 * venue that day, earliest first, by field (`fieldRows`). A row someone else holds can't be ticked and says who has it; a
 * split field is offered whole only. Several days: a heading per day. A permit day with no schedule slot says ruling 8's line.
 *
 * The host owns what is ticked: while adding, the ticks ride with "Add event"; while editing, each tick shows at once and
 * saves behind it (the host's PUT, one at a time), then the section reads again. The list is never greyed for a save (owner
 * 2026-11-28: it flashed off and the box changed a moment later). `notice` is ruling 7's one line after a new day or venue let time go.
 */
import { useEffect, useState } from 'react';
import { moneyFetch } from '@/lib/money-fetch';
import { FIELD_TIME_WORDS as F, type FieldRow, type FieldTimeRead } from '@/lib/club-event-field-time';
import ck from '../ClubKit.module.css';
import css from './Events.module.css';
import { WhereLine } from '@/components/venue/WhereField';
import type { ClashLine } from '@/lib/venue-clash-words';

export interface FieldTimeAsk {
  venueId: string; startsOn: string; endsOn: string; eventId: string | null;
  /** A camp or clinic (Board Ready Stage 7 C4): field time on its sessions' days and times only. */
  sessions?: { days: string[]; startTime: string; endTime: string }[] | null;
}

/** The section's read: refetched whenever the ask (or `reloadKey`) changes; a stale answer never lands over a newer one. */
export function useFieldTime(slug: string, ask: FieldTimeAsk | null, reloadKey: number) {
  const [read, setRead] = useState<FieldTimeRead | null>(null);
  const [failed, setFailed] = useState(false);
  const sessions = ask?.sessions?.length ? JSON.stringify(ask.sessions) : '';
  const key = ask ? `${ask.venueId}|${ask.startsOn}|${ask.endsOn}|${ask.eventId ?? ''}|${sessions}|${reloadKey}` : '';
  useEffect(() => {
    if (!ask || !slug) { setRead(null); setFailed(false); return; }
    const ctl = new AbortController();
    const q = new URLSearchParams({
      orgSlug: slug, venueId: ask.venueId, startsOn: ask.startsOn, endsOn: ask.endsOn,
      ...(ask.eventId ? { eventId: ask.eventId } : {}), ...(sessions ? { sessions } : {}),
    });
    // A short pause, so typing a date reads once.
    const t = window.setTimeout(() => {
      moneyFetch<FieldTimeRead>(`/api/admin/events/field-time?${q}`, { signal: ctl.signal })
        .then(r => { if (r.ok) { setRead(r.data); setFailed(false); } else setFailed(true); })
        .catch(e => { if (!(e instanceof DOMException && e.name === 'AbortError')) setFailed(true); });
    }, 200);
    return () => { ctl.abort(); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the ask
  }, [slug, key]);
  return { read, failed };
}

export default function FieldTimeBlock({ read, failed, picked, notice, error, onToggle }: {
  read: FieldTimeRead | null;
  failed: boolean;
  /** The slot ids ticked (while adding: the host's; while editing: the rows the event holds, with the ticks still saving). */
  picked: ReadonlySet<string>;
  /** Ruling 7's line after a new day or venue let time go. */
  notice?: string | null;
  /** A refused tick ("That time was just taken…"). */
  error?: string | null;
  onToggle: (row: FieldRow, on: boolean) => void;
}) {
  if (failed) return <p className={css.fieldError} role="alert">{F.failed}</p>;
  if (!read?.shown) return notice ? <p className={css.fieldNotice} role="status">{notice}</p> : null;
  const several = read.days.length > 1;
  return (
    <fieldset className={css.fieldTime}>
      <legend className={css.sectionHead}>{F.title}</legend>
      {notice && <p className={css.fieldNotice} role="status">{notice}</p>}
      {read.days.map(d => (
        <div key={d.day} className={css.fieldDay}>
          {several && <p className={css.fieldDayHead}>{d.dayWords}</p>}
          {d.noSchedule && !d.rows.length && <p className={ck.hint}>{d.noSchedule}</p>}
          {d.rows.map(r => {
            const on = r.slotIds.every(id => picked.has(id)) && r.slotIds.length > 0;
            const held = r.state === 'held';
            return (
              <label key={r.key} className={`${css.fieldRow}${held ? ` ${css.fieldRowHeld}` : ''}`}>
                <input type="checkbox" checked={on && !held} disabled={held}
                  onChange={e => onToggle(r, e.target.checked)} aria-describedby={`ft-${r.key}`} />
                <span>
                  <span className={css.fieldLabel}>{r.label}</span>
                  <span className={ck.hint} id={`ft-${r.key}`}>{r.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
      ))}
      {error && <p className={css.fieldError} role="alert">{error}</p>}
      <p className={ck.hint}>{F.onlyOpen}</p>
    </fieldset>
  );
}

/** Who is on the venue's fields when the event is (Scheduling simplicity pass, ruling 9 as ruled at A1): the form's own day,
 *  time and venue, asked as they are typed. */
export interface WhosThereAsk {
  venueId: string; startsOn: string; endsOn: string; allDay: boolean; startTime: string; endTime: string; eventId: string | null;
}
type WhosThereLine = { day: string; dayWords: string; facilityId: string; line: ClashLine };

export function useWhosThere(slug: string, ask: WhosThereAsk | null): WhosThereLine[] {
  const [lines, setLines] = useState<{ key: string; lines: WhosThereLine[] } | null>(null);
  const key = ask ? JSON.stringify(ask) : '';
  useEffect(() => {
    if (!ask || !slug) return;
    const ctl = new AbortController();
    const q = new URLSearchParams({
      orgSlug: slug, venueId: ask.venueId, startsOn: ask.startsOn, endsOn: ask.endsOn,
      ...(ask.allDay ? { allDay: '1' } : { startTime: ask.startTime, endTime: ask.endTime }),
      ...(ask.eventId ? { eventId: ask.eventId } : {}),
    });
    // A short pause, so typing a time reads once. A failed ask says nothing: the save still answers as it did.
    const t = window.setTimeout(() => {
      moneyFetch<{ lines: WhosThereLine[] }>(`/api/admin/events/whos-there?${q}`, { signal: ctl.signal })
        .then(r => { if (r.ok) setLines({ key, lines: r.data.lines ?? [] }); })
        .catch(() => {});
    }, 300);
    return () => { ctl.abort(); window.clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the ask
  }, [slug, key]);
  return lines && lines.key === key ? lines.lines : [];
}

/** The lines, one per field with a booking (the shared clash sentence); a day heading only when the event runs several days. */
export function WhosThereLines({ lines }: { lines: readonly WhosThereLine[] }) {
  if (!lines.length) return null;
  const days = [...new Set(lines.map(l => l.day))];
  const several = days.length > 1;
  return (
    <div className={css.whosThere}>
      {days.map(day => (
        <div key={day}>
          {several && <p className={css.fieldDayHead}>{lines.find(l => l.day === day)!.dayWords}</p>}
          {lines.filter(l => l.day === day).map(l => (
            <WhereLine key={`${day}|${l.facilityId}`} tone={l.line.tone} lead={l.line.lead} rest={l.line.rest} />
          ))}
        </div>
      ))}
    </div>
  );
}
