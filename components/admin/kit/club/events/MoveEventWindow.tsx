'use client';
/**
 * MOVE THIS EVENT (Board Ready Stage 5 Part 4 Session 4B, Session 2; 4B ruling 1; drawing tab 1, desk and phone; /legal 4B M3).
 * A form window: the new day (or Several days), the time (or All day) and the venue, the event window's own controls, every one
 * required. It says who is told and what they may then ask, and saves only on "Move it and tell them". The event's eyebrow and
 * "Now Sat, Jun 26, 2027, 6:00 p.m., at Riverdale Legion Hall" say what it is moving from. Closing it with a change asks first.
 * "A move is the club's choice" (RULED 2026-12-14; mig 648): one tick, unticked by default, "Refund anyone who asks, in full, until
 * the new day", and under it what the chosen side means for families and for teams (/legal S3).
 */
import { useMemo, useState } from 'react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endFollowingStart, endMinFor } from '@/lib/date-field';
import { addCalendarDays, formatShortWeekdayDate } from '@/lib/timezone';
import type { ClubEvent, EventField, EventFieldErrors } from '@/lib/club-events';
import { EVENTS_WORDS as W } from '@/lib/club-events-words';
import { MOVE_WORDS as MV } from '@/lib/club-event-move-words';
import { TEAM_BILL_WORDS as TBW } from '@/lib/club-event-team-bill-words';
import { moveDraftOf, moveWhen, type MoveDraft } from '@/lib/club-event-move';
import { eventsQuery, sendMove, type EventVenue } from './api';
import { AddVenueWindow } from '../VenueLibraryWindows';
import VenuePicker from './VenuePicker';
import css from './Events.module.css';

export default function MoveEventWindow({ slug, event: e, venues, standing, holdsFieldTime, onMoved, onVenueAdded, onClose }: {
  slug: string;
  event: ClubEvent;
  venues: readonly EventVenue[];
  standing: { signups: number; priced: number; familyFee: boolean; payingNow: number; teams: number; teamsNotAnswered: string[]; promised: number; teamsPromised: number };
  /** The event holds field time from a permit: a new day or venue lets go of what no longer fits (Part 2 ruling 7). */
  holdsFieldTime: boolean;
  onMoved: (event: ClubEvent, notice: { tone: 'good' | 'bad'; text: string }) => void;
  /** A venue added from the Where list (Club seats Stage 1, ask 9, as the event window): the host adds it to its list. */
  onVenueAdded?: (venue: EventVenue) => void;
  onClose: () => void;
}) {
  const [addingVenue, setAddingVenue] = useState(false);
  const start = useMemo(() => moveDraftOf(e), [e]);
  const [draft, setDraft] = useState<MoveDraft>(start);
  const [errors, setErrors] = useState<EventFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [refundAll, setRefundAll] = useState(false);
  const several = draft.severalDays;
  const dirty = refundAll || JSON.stringify(draft) !== JSON.stringify(start);
  const families = standing.signups > 0 || standing.payingNow > 0;

  const change = (patch: Partial<MoveDraft>) => {
    setDraft(d => ({ ...d, ...patch }));
    setErrors(s => { const next = { ...s }; for (const k of Object.keys(patch)) delete next[k as EventField]; return next; });
    setFormError(null);
  };

  async function move() {
    if (busy) return;
    setBusy(true);
    const r = await sendMove(slug, e.id, draft, refundAll);
    if (!r.ok) {
      setBusy(false);
      setErrors(r.fieldErrors);
      if (!Object.keys(r.fieldErrors).length) setFormError(r.error);
      return;
    }
    onMoved(r.event, r.notice);
  }

  const err = (f: EventField) => errors[f];
  const errLine = (f: EventField) => (err(f) ? <p className={css.fieldError} id={`mv-${f}-err`} role="alert">{err(f)}</p> : null);
  const aria = (f: EventField) => (err(f) ? { 'aria-invalid': true as const, 'aria-describedby': `mv-${f}-err` } : {});
  const current = e.venueId ? { id: e.venueId, name: e.location } : null;

  const timeField = (
    <div className={ck.field}>
      <span className={ck.label} id="mv-time-label">{several ? W.window.timeEachDay : W.window.time} <span className={ck.required} aria-hidden>*</span></span>
      {!draft.allDay && (
        <div className={css.timeRow} role="group" aria-labelledby="mv-time-label">
          <TimeInput className={ck.input} value={draft.startTime} placeholder={W.window.timePlaceholder} aria-label={W.window.time} {...aria('startTime')}
            onChange={v => change({ startTime: v, endTime: endFollowingStart(draft.startTime, v, draft.endTime) })} />
          <span className={css.timeTo}>{W.window.to}</span>
          <TimeInput className={ck.input} value={draft.endTime} aria-label={`${W.window.time} ${W.window.to}`} {...aria('endTime')}
            min={endMinFor(draft.startTime) || undefined} onChange={v => change({ endTime: v })} />
        </div>
      )}
      {errLine('startTime')}
      {errLine('endTime')}
      <label className={css.tick}>
        <input type="checkbox" checked={draft.allDay} onChange={ev => change({ allDay: ev.target.checked, ...(ev.target.checked ? { startTime: '', endTime: '' } : {}) })} />
        {W.allDay}
      </label>
    </div>
  );

  return (
    <KitDialog kind="form" size="medium" busy={busy} dirty={dirty} eyebrow={e.name} title={MV.window.title} onClose={onClose}
      footer={(
        <>
          <DialogCancel>{MV.window.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void move()}>{MV.window.go}</button>
        </>
      )}>
      <p className={css.askMeta}>{MV.window.now(moveWhen(e), e.location)}</p>
      <div className={css.form}>
        <div className={css.twoCol}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="mv-day">{several ? W.window.firstDay : W.window.day} <span className={ck.required} aria-hidden>*</span></label>
            <DateInput id="mv-day" className={ck.input} value={draft.startsOn} {...aria('startsOn')}
              onChange={v => change({ startsOn: v, ...(several && draft.endsOn && v && draft.endsOn <= v ? { endsOn: '' } : {}) })} />
            {errLine('startsOn')}
            <label className={css.tick}>
              <input type="checkbox" checked={several} onChange={ev => change({ severalDays: ev.target.checked, ...(ev.target.checked && !(draft.endsOn > draft.startsOn) ? { endsOn: '' } : {}) })} />
              {W.window.severalDays}
            </label>
          </div>
          {several ? (
            <div className={ck.field}>
              <label className={ck.label} htmlFor="mv-last">{W.window.lastDay} <span className={ck.required} aria-hidden>*</span></label>
              <DateInput id="mv-last" className={ck.input} value={draft.endsOn} rangeStart={draft.startsOn || undefined}
                min={draft.startsOn ? addCalendarDays(draft.startsOn, 1) : undefined} {...aria('endsOn')} onChange={v => change({ endsOn: v })} />
              {errLine('endsOn')}
            </div>
          ) : timeField}
        </div>
        {several && <div className={css.twoCol}>{timeField}</div>}
        <div className={ck.field}>
          <label className={ck.label} htmlFor="mv-where">{W.window.where} <span className={ck.required} aria-hidden>*</span></label>
          <VenuePicker id="mv-where" venues={venues} value={draft.venueId} current={current} invalid={!!err('venueId')}
            describedBy={err('venueId') ? 'mv-venueId-err' : undefined} onChange={venueId => change({ venueId })}
            onAddVenue={onVenueAdded ? () => setAddingVenue(true) : undefined} />
          {errLine('venueId')}
        </div>
        {families && (
          <p className={css.askBody}>
            {standing.signups > 0 && <>{standing.teams > 0 ? MV.window.toldFamilies(standing.signups) : MV.window.told(standing.signups)}{' '}</>}
            {standing.payingNow > 0 && MV.window.paying(standing.payingNow)}
          </p>
        )}
        {/* Part 4 (drawing tab 2; F1): the teams, told apart. */}
        {(standing.teams > 0 || standing.teamsNotAnswered.length > 0) && (
          <p className={css.askBody}>
            {standing.teams > 0 && <>{TBW.moved.teamsTold(standing.teams)}{' '}</>}
            {standing.teamsNotAnswered.length > 0 && TBW.moved.notAnswered(standing.teamsNotAnswered)}
          </p>
        )}
        {/* The club's choice (ruling item 2): what anyone told may then ask, and what the club does about it, before the press. */}
        {/* The name alone is the label; what the tick means is its description, one line per who is told (/design). */}
        {(families || standing.teams > 0) && (
          <div>
            <label className={`${css.tick} ${css.tickWithHint}`}>
              <input type="checkbox" checked={refundAll} onChange={ev => setRefundAll(ev.target.checked)} aria-describedby="mv-refund-hint" />
              <span><span className={css.choiceName}>{MV.window.refundAll}</span></span>
            </label>
            <div id="mv-refund-hint">
              {families && <p className={ck.hint}>{refundAll ? MV.window.limit(e.name, standing.familyFee) : MV.window.yourPolicy}</p>}
              {standing.teams > 0 && <p className={ck.hint}>{refundAll ? TBW.moved.cantSayNo : TBW.moved.yourPolicy}</p>}
              {!refundAll && standing.promised > 0 && <p className={ck.hint}>{MV.window.keptPromise(standing.promised)}</p>}
              {!refundAll && standing.teamsPromised > 0 && <p className={ck.hint}>{TBW.moved.keptPromise(standing.teamsPromised)}</p>}
            </div>
          </div>
        )}
        {holdsFieldTime && <p className={`${ck.hint} ${css.deskOnly}`}>{MV.window.fieldTime(formatShortWeekdayDate(e.startsOn))}</p>}
        {formError && <p className={css.fieldError} role="alert">{formError}</p>}
      </div>
      {addingVenue && (
        // org-slug-ok: the window joins `q` ("orgSlug=…") onto `endpoint`. Anyone who opens Events may add (ask 9).
        <AddVenueWindow<EventVenue> q={eventsQuery(slug)} endpoint="/api/admin/events/venues" raised
          onClose={() => setAddingVenue(false)}
          onAdded={v => { onVenueAdded?.(v); change({ venueId: v.id }); setAddingVenue(false); }} />
      )}
    </KitDialog>
  );
}
