'use client';
/**
 * CAMPS AND CLINICS IN THE EVENT WINDOW (Board Ready Stage 7, Session 2; drawing tab 2; C2, C3, C10, C14). Picking Camp or
 * Clinic swaps the window's Day and Time for these:
 *   · `CampSessionsField` — the Sessions list (a row each: name, days and time; spots and price in their own column) with
 *     "＋ Add a session", and the line saying the span the camp runs. Each session opens `SessionWindow`, raised over the event
 *     window (KitDialog `raised`): Name, A run of days or Chosen dates, Time each day, Spots, Price and Early-bird price.
 *   · `CampWhoFields` — Who it's for (birth years, the shipped boxes) and Overnight.
 *   · `CampPayingFields` — Early bird until, Deposit a session and The rest is due by, on a priced camp only (C10).
 *   · `CampTaxField` — GST/HST, to a registered club only, starting on Exempt (C14), with /accounting's warnings while Exempt is
 *     chosen. A warning never blocks and the choice never flips by itself.
 *   · `CampSignupFields` (Session 3) — the Sign-up block: Take sign-ups on the camp's page, Accept sign-ups while there are
 *     spots (off by default, C8), Sign up by, and Offer a freed spot for N days (C9).
 * Every rule is `lib/club-event-camp.ts`; every word `lib/club-event-camp-words.ts`.
 */
import { useMemo, useState } from 'react';
import { Pencil, X } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import ck from '../ClubKit.module.css';
import { BornYearsBoxes, BornHeld } from '../BornYears';
import DateInput from '@/components/shared/DateInput';
import TimeInput from '@/components/shared/TimeInput';
import { endFollowingStart, endMinFor } from '@/lib/date-field';
import { JAN_1 } from '@/lib/born-years';
import { formatEventDateRange, formatShortWeekdayDate, isCalendarDate, tournamentToday } from '@/lib/timezone';
import { ratePct } from '@/lib/club-event-price';
import {
  SESSION_NAME_MAX, campIsPriced, campSpan, campTaxWarnings, checkSessionDraft, newSessionDraft, sessionPriceAdmin, sessionWhenLine,
  sortSessions, type CampSession, type SessionDraft, type SessionField, type SessionFieldErrors,
} from '@/lib/club-event-camp';
import { CAMP_WORDS as CW } from '@/lib/club-event-camp-words';
import type { ClubEventDraft, ClubEventKind, EventField } from '@/lib/club-events';
import type { PaidSetup } from '@/lib/club-event-money-server';
import { GstSetLine } from './PriceBlock';
import evCss from './Events.module.css';
import css from './Camp.module.css';

type ErrLine = (f: EventField) => React.ReactNode;
type Aria = (f: EventField) => Record<string, unknown>;

/** The sessions the draft holds that prove whole (the list shows these; a session window only ever saves a whole one). */
export function provedSessions(drafts: readonly SessionDraft[] | undefined): CampSession[] {
  return (drafts ?? []).flatMap(d => { const r = checkSessionDraft(d); return r.ok ? [r.value] : []; });
}

const newId = () => (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)));

export function CampSessionsField({ kind, campName, draft, onChange, errLine }: {
  kind: ClubEventKind;
  campName: string;
  draft: ClubEventDraft;
  onChange: (sessions: SessionDraft[]) => void;
  errLine: ErrLine;
}) {
  const drafts = useMemo(() => draft.sessions ?? [], [draft.sessions]);
  const [open, setOpen] = useState<{ draft: SessionDraft; isNew: boolean } | null>(null);
  const proved = useMemo(() => sortSessions(drafts.map(d => ({ draft: d, s: checkSessionDraft(d) }))
    .map(x => ({ ...x, days: x.s.ok ? x.s.value.days : [], startTime: x.s.ok ? x.s.value.startTime : '', name: x.draft.name }))), [drafts]);
  const span = campSpan(provedSessions(drafts));
  const settings = { earlyBirdUntil: draft.earlyBirdUntil || null };

  function save(next: SessionDraft) {
    const at = drafts.findIndex(d => d.id === next.id);
    onChange(at < 0 ? [...drafts, next] : drafts.map(d => (d.id === next.id ? next : d)));
    setOpen(null);
  }
  function remove(id: string) {
    onChange(drafts.filter(d => d.id !== id));
    setOpen(null);
  }
  const last = drafts.length ? drafts[drafts.length - 1] : null;

  return (
    <fieldset className={css.sessions}>
      <legend className={evCss.sectionHead}>{CW.sessions}</legend>
      {proved.length > 0 ? (
        <ul className={css.list}>
          {proved.map(({ draft: d, s }) => (
            <li key={d.id} className={css.row}>
              <span className={css.main}>
                <span className={css.name}>{d.name}</span>
                <span className={css.when}>{s.ok ? sessionWhenLine(s.value) : CW.check.sessionFix}</span>
              </span>
              <span className={css.trail}>
                {s.ok && <span>{CW.spots(s.value.spots)}</span>}
                {s.ok && <span>{sessionPriceAdmin(s.value, settings)}</span>}
              </span>
              <button type="button" className={evCss.editButton} aria-label={`Edit ${d.name}`} onClick={() => setOpen({ draft: d, isNew: false })}>
                <Pencil size={15} aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : <p className={ck.hint}>{CW.noSessionsYet}</p>}
      <button type="button" className={`btn btn-outline btn-sm ${css.add}`} {...(errLine('sessions') ? { 'aria-describedby': 'ev-sessions-err' } : {})}
        onClick={() => setOpen({ draft: newSessionDraft(kind, last, newId()), isNew: true })}>{CW.addSessionDoor}</button>
      {span && <p className={css.span}>{CW.runsFrom(kind, formatEventDateRange(span.first, span.last, true) ?? span.first)}</p>}
      {errLine('sessions')}
      {open && (
        <SessionWindow campName={campName} initial={open.draft} isNew={open.isNew}
          onSave={save} onRemove={() => remove(open.draft.id)} onClose={() => setOpen(null)} />
      )}
    </fieldset>
  );
}

function SessionWindow({ campName, initial, isNew, onSave, onRemove, onClose }: {
  campName: string;
  initial: SessionDraft;
  isNew: boolean;
  onSave: (d: SessionDraft) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const [d, setD] = useState<SessionDraft>(initial);
  const [tried, setTried] = useState(false);
  const [adding, setAdding] = useState('');
  const checked = checkSessionDraft(d);
  const errors: SessionFieldErrors = tried && !checked.ok ? checked.errors : {};
  const change = (patch: Partial<SessionDraft>) => setD(x => ({ ...x, ...patch }));
  const err = (f: SessionField) => (errors[f] ? <p className={evCss.fieldError} id={`cs-${f}-err`} role="alert">{errors[f]}</p> : null);
  const aria = (f: SessionField) => (errors[f] ? { 'aria-invalid': true as const, 'aria-describedby': `cs-${f}-err` } : {});
  const run = d.mode !== 'dates';
  const title = isNew ? CW.addSession : initial.name || CW.addSession;

  function press() {
    setTried(true);
    if (!checked.ok) {
      window.requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-session-window] [aria-invalid="true"]')?.focus());
      return;
    }
    onSave({ ...d, name: d.name.trim() });
  }

  return (
    <KitDialog kind="form" size="medium" raised title={title} ariaLabel={`${campName || CW.sessions}: ${title}`} eyebrow={campName || undefined}
      dirty={JSON.stringify(d) !== JSON.stringify(initial)} onClose={onClose}
      footerStart={!isNew ? <button type="button" className="btn btn-ghost" onClick={onRemove}>{CW.removeSession}</button> : undefined}
      footer={(
        <>
          <DialogCancel>{CW.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" onClick={press}>{isNew ? CW.addSession : CW.saveSession}</button>
        </>
      )}>
      <div className={evCss.form} data-session-window data-hold-scroll>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="cs-name">{CW.session.name} <span className={ck.required} aria-hidden>*</span></label>
          <input id="cs-name" className={ck.input} maxLength={SESSION_NAME_MAX} value={d.name} {...aria('name')}
            aria-describedby={errors.name ? 'cs-name-hint cs-name-err' : 'cs-name-hint'} onChange={e => change({ name: e.target.value })} />
          <p className={ck.hint} id="cs-name-hint">{CW.session.nameHint}</p>
          {err('name')}
        </div>

        <fieldset className={evCss.choices}>
          {(['run', 'dates'] as const).map(m => (
            <label key={m} className={`${evCss.choiceRow}${d.mode === m ? ` ${evCss.choiceRowPicked}` : ''}`}>
              <input type="radio" name="cs-mode" checked={d.mode === m}
                onChange={() => change(m === 'run'
                  ? { mode: 'run', firstDay: d.firstDay || d.dates[0] || '', lastDay: d.lastDay || d.dates[d.dates.length - 1] || '' }
                  : { mode: 'dates', dates: d.dates.length ? d.dates : d.firstDay ? [d.firstDay] : [] })} />
              <span>
                <span className={evCss.choiceName}>{m === 'run' ? CW.session.run : CW.session.dates}</span>
                <span className={ck.hint}>{m === 'run' ? CW.session.runHint : CW.session.datesHint}</span>
              </span>
            </label>
          ))}
        </fieldset>

        {run ? (
          <div className={evCss.twoCol}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="cs-first">{CW.session.firstDay} <span className={ck.required} aria-hidden>*</span></label>
              <DateInput id="cs-first" className={ck.input} value={d.firstDay} {...aria('firstDay')}
                onChange={v => change({ firstDay: v, ...(d.lastDay && v && d.lastDay < v ? { lastDay: '' } : {}) })} />
              {err('firstDay')}
            </div>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="cs-last">{CW.session.lastDay} <span className={ck.required} aria-hidden>*</span></label>
              <DateInput id="cs-last" className={ck.input} value={d.lastDay} rangeStart={d.firstDay || undefined}
                min={d.firstDay || undefined} {...aria('lastDay')} onChange={v => change({ lastDay: v })} />
              {err('lastDay')}
            </div>
          </div>
        ) : (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="cs-add-date">{CW.session.addDate} <span className={ck.required} aria-hidden>*</span></label>
            <DateInput id="cs-add-date" className={ck.input} value={adding} {...aria('dates')}
              onChange={v => {
                if (isCalendarDate(v)) { if (!d.dates.includes(v)) change({ dates: [...d.dates, v].sort() }); setAdding(''); }
                else setAdding(v);
              }} />
            {d.dates.length > 0 && (
              <ul className={css.chips}>
                {d.dates.map(day => (
                  <li key={day} className={css.chip}>
                    {formatShortWeekdayDate(day)}
                    <button type="button" className={css.chipRemove} aria-label={CW.session.removeDate(formatShortWeekdayDate(day))}
                      onClick={() => change({ dates: d.dates.filter(x => x !== day) })}><X size={14} aria-hidden /></button>
                  </li>
                ))}
              </ul>
            )}
            {err('dates')}
          </div>
        )}

        <div className={ck.field}>
          <span className={ck.label} id="cs-time-label">{CW.session.time} <span className={ck.required} aria-hidden>*</span></span>
          <div className={evCss.timeRow} role="group" aria-labelledby="cs-time-label">
            <TimeInput className={ck.input} value={d.startTime} aria-label={CW.session.time} {...aria('startTime')}
              onChange={v => change({ startTime: v, endTime: endFollowingStart(d.startTime, v, d.endTime) })} />
            <span className={evCss.timeTo}>{CW.session.to}</span>
            <TimeInput className={ck.input} value={d.endTime} aria-label={`${CW.session.time} ${CW.session.to}`} {...aria('endTime')}
              min={endMinFor(d.startTime) || undefined} onChange={v => change({ endTime: v })} />
          </div>
          {err('startTime')}
          {err('endTime')}
        </div>

        <div className={evCss.twoCol}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="cs-spots">{CW.session.spots} <span className={ck.required} aria-hidden>*</span></label>
            <input id="cs-spots" className={ck.input} inputMode="numeric" value={d.spots} {...aria('spots')}
              onChange={e => change({ spots: e.target.value.replace(/[^\d]/g, '') })} />
            {err('spots')}
          </div>
        </div>

        <div className={evCss.twoCol}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="cs-price">{CW.session.price}</label>
            <input id="cs-price" className={ck.input} inputMode="decimal" value={d.price} placeholder="$0.00" {...aria('price')}
              aria-describedby={errors.price ? 'cs-price-hint cs-price-err' : 'cs-price-hint'} onChange={e => change({ price: e.target.value })} />
            <p className={ck.hint} id="cs-price-hint">{CW.session.priceHint}</p>
            {err('price')}
          </div>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="cs-early">{CW.session.earlyPrice}</label>
            <input id="cs-early" className={ck.input} inputMode="decimal" value={d.earlyPrice} placeholder="$0.00" {...aria('earlyPrice')}
              aria-describedby={errors.earlyPrice ? 'cs-early-hint cs-earlyPrice-err' : 'cs-early-hint'} onChange={e => change({ earlyPrice: e.target.value })} />
            <p className={ck.hint} id="cs-early-hint">{CW.session.earlyPriceHint}</p>
            {err('earlyPrice')}
          </div>
        </div>
      </div>
    </KitDialog>
  );
}

/** Who it's for (birth years by January 1) and Overnight. */
export function CampWhoFields({ draft, change, errText }: {
  draft: ClubEventDraft;
  change: (patch: Partial<ClubEventDraft>) => void;
  /** The held reason's words for a field (the boxes share one line under them). */
  errText: (f: EventField) => string | undefined;
}) {
  const held = errText('bornFrom') || errText('bornTo');
  return (
    <>
      <div className={ck.field}>
        <span className={ck.label} id="ev-born-label">{CW.window.whoFor}</span>
        <div role="group" aria-labelledby="ev-born-label">
          <BornYearsBoxes from={draft.bornFrom ?? ''} to={draft.bornTo ?? ''} cutoff={JAN_1} held={!!held} describedBy="ev-born-hint"
            onFrom={v => change({ bornFrom: v.replace(/[^\d]/g, '') })} onTo={v => change({ bornTo: v.replace(/[^\d]/g, '') })} />
        </div>
        <p className={ck.hint} id="ev-born-hint">{CW.window.bornHint}</p>
        {held && <BornHeld>{held}</BornHeld>}
      </div>
      <label className={`${evCss.tick} ${evCss.tickWithHint}`}>
        <input type="checkbox" checked={draft.overnight === true} onChange={e => change({ overnight: e.target.checked })} />
        <span>
          <span className={evCss.choiceName}>{CW.window.overnight}</span>
          <span className={ck.hint}>{CW.window.overnightHint}</span>
        </span>
      </label>
    </>
  );
}

/** The Sign-up block (Session 3; drawing tab 2): an Everyone camp only, as a family sign-up needs Everyone (mig 569's check). */
export function CampSignupFields({ draft, change, errLine, aria }: {
  draft: ClubEventDraft;
  change: (patch: Partial<ClubEventDraft>) => void;
  errLine: ErrLine;
  aria: Aria;
}) {
  if (draft.shownTo !== 'everyone') return null;
  const first = campSpan(provedSessions(draft.sessions))?.first;
  return (
    <fieldset className={`${evCss.choices} ${evCss.signupBlock}`}>
      <legend className={evCss.sectionHead}>{CW.window.signupHead}</legend>
      <label className={`${evCss.tick} ${evCss.tickWithHint}`}>
        <input type="checkbox" checked={draft.signupsOn === true} onChange={e => change({ signupsOn: e.target.checked })} />
        <span>
          <span className={evCss.choiceName}>{CW.window.takeSignups}</span>
          <span className={ck.hint}>{CW.window.takeSignupsHint}</span>
        </span>
      </label>
      {draft.signupsOn && (
        <>
          <label className={`${evCss.tick} ${evCss.tickWithHint}`}>
            <input type="checkbox" checked={draft.autoAccept === true} onChange={e => change({ autoAccept: e.target.checked })} />
            <span>
              <span className={evCss.choiceName}>{CW.window.autoAccept}</span>
              <span className={ck.hint}>{CW.window.autoAcceptHint}</span>
            </span>
          </label>
          <div className={evCss.twoCol}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ev-camp-closes">{CW.window.signUpBy}</label>
              <DateInput id="ev-camp-closes" className={ck.input} value={draft.signupClosesOn ?? ''} max={first}
                {...aria('signupClosesOn')} onChange={v => change({ signupClosesOn: v })} />
              <p className={ck.hint}>{CW.window.signUpByHint}</p>
              {errLine('signupClosesOn')}
            </div>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ev-offer-days">{CW.window.offerFor}</label>
              <span className={evCss.holdRow}>
                <input id="ev-offer-days" className={`${ck.input} ${evCss.holdInput}`} inputMode="numeric" value={draft.offerDays ?? '3'}
                  {...aria('offerDays')} onChange={e => change({ offerDays: e.target.value.replace(/[^\d]/g, '').slice(0, 2) })} />
                <span>{CW.window.offerDaysUnit(Number(draft.offerDays ?? 3) || 0)}</span>
              </span>
              {errLine('offerDays')}
            </div>
          </div>
        </>
      )}
      <p className={ck.hint}>{CW.window.questionsLater}</p>
    </fieldset>
  );
}

/** Early bird until, Deposit a session and The rest is due by: a priced camp only (C10). */
export function CampPayingFields({ draft, change, errLine, aria }: {
  draft: ClubEventDraft;
  change: (patch: Partial<ClubEventDraft>) => void;
  errLine: ErrLine;
  aria: Aria;
}) {
  const sessions = provedSessions(draft.sessions);
  if (!campIsPriced(sessions)) return null;
  const first = campSpan(sessions)?.first;
  const early = sessions.some(s => s.earlyPriceCents != null);
  return (
    <fieldset className={`${evCss.choices} ${evCss.signupBlock}`}>
      <legend className={evCss.sectionHead}>{CW.window.paying}</legend>
      {early && (
        <div className={evCss.twoCol}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="ev-early-until">{CW.window.earlyBirdUntil}</label>
            <DateInput id="ev-early-until" className={ck.input} value={draft.earlyBirdUntil ?? ''} max={first} {...aria('earlyBirdUntil')}
              onChange={v => change({ earlyBirdUntil: v })} />
            <p className={ck.hint}>{CW.window.earlyBirdHint}</p>
            {errLine('earlyBirdUntil')}
          </div>
        </div>
      )}
      <div className={evCss.twoCol}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-deposit">{`${CW.window.deposit} (${CW.window.depositUnit})`}</label>
          <input id="ev-deposit" className={`${ck.input} ${evCss.priceInput}`} inputMode="decimal" placeholder="$0.00" value={draft.deposit ?? ''}
            {...aria('deposit')} onChange={e => change({ deposit: e.target.value })} />
          <p className={ck.hint}>{CW.window.depositHint}</p>
          {errLine('deposit')}
        </div>
        {(draft.deposit ?? '').trim() && (
          <div className={ck.field}>
            <label className={ck.label} htmlFor="ev-rest-due">{CW.window.restDue}</label>
            <DateInput id="ev-rest-due" className={ck.input} value={draft.restDueOn ?? ''} max={first} {...aria('restDueOn')}
              onChange={v => change({ restDueOn: v })} />
            <p className={ck.hint}>{CW.window.restDueHint}</p>
            {errLine('restDueOn')}
          </div>
        )}
      </div>
    </fieldset>
  );
}


/** GST/HST (C14): a registered club only; Exempt to start; /accounting's warnings while Exempt is chosen. */
export function CampTaxField({ kind, draft, setup, change }: {
  kind: ClubEventKind;
  draft: ClubEventDraft;
  setup: PaidSetup | null;
  change: (patch: Partial<ClubEventDraft>) => void;
}) {
  if (!setup?.tax.registered) return null;
  const rate = setup.tax.rate;
  const sessions = provedSessions(draft.sessions);
  const first = campSpan(sessions)?.first;
  const year = Number((first ?? tournamentToday()).slice(0, 4));
  const years = (v: string | undefined) => (/^\d{4}$/.test((v ?? '').trim()) ? Number(v) : null);
  const warnings = draft.taxClass === 'taxable' ? []
    : campTaxWarnings(kind, { bornFrom: years(draft.bornFrom), bornTo: years(draft.bornTo), overnight: draft.overnight === true }, sessions, year);
  return (
    <fieldset className={`${evCss.choices} ${evCss.signupBlock}`}>
      <legend className={evCss.sectionHead}>{CW.tax.head}</legend>
      {/* Club seats Stage 2 (ruling 6): where the club's registration is set, above the choice, as on an event's price. */}
      <GstSetLine setup={setup} />
      {(['exempt', 'taxable'] as const).map(t => (
        <label key={t} className={`${evCss.tick} ${evCss.tickWithHint}`}>
          <input type="radio" name="ev-camp-tax" checked={(draft.taxClass === 'taxable' ? 'taxable' : 'exempt') === t} onChange={() => change({ taxClass: t })} />
          <span>
            <span className={evCss.choiceName}>{t === 'exempt' ? CW.tax.exempt : rate ? CW.tax.taxable(rate.name, ratePct(rate.bp)) : CW.tax.taxableNoRate}</span>
            <span className={ck.hint}>{t === 'exempt' ? CW.tax.exemptHint : CW.tax.taxableHint}</span>
          </span>
        </label>
      ))}
      {warnings.map(w => <p key={w} className={css.warn} role="status">{w}</p>)}
    </fieldset>
  );
}
