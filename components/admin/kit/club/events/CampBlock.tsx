'use client';
/**
 * CAMPS AND CLINICS IN THE EVENT WINDOW (Board Ready Stage 7, Session 2; drawing tab 2; C2, C3, C10, C14). Picking Camp or
 * Clinic swaps the window's Day and Time for these:
 *   · `CampSessionsField` — the Sessions list (a row each: name, days and time; spots and price in their own column) with
 *     "＋ Add a session", and the line saying the span the camp runs. Each session opens `SessionWindow`, raised over the event
 *     window (KitDialog `raised`): Name, A run of days or Chosen dates, Time each day, Spots, Price, Early-bird price and Deposit.
 *   · `CampWhoFields` — Who it's for (birth years, the shipped boxes) and Overnight.
 *   · `CampPayingFields` — on a priced camp only (C10): Early bird until, The rest is due by once a session has a deposit, how
 *     families pay (Session 4: the club's own words, or by card on their sign-up page), and the club's refund policy they read.
 *   · `CampTaxField` — GST/HST, to a registered club only, starting on Exempt (C14), at the rate of the venue's province (else the
 *     club's own, said), locked once anyone has paid, with /accounting's warnings while Exempt is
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
import { campShutReason, campTaxRate } from '@/lib/club-camp-money';
import { provinceName } from '@/lib/canadian-provinces';
import { ownSalesTaxOf } from '@/lib/gst-hst-rates';
import {
  SESSION_NAME_MAX, campIsPriced, campSpan, campTaxWarnings, checkSessionDraft, lastSessionStartDay, newSessionDraft, sessionPriceAdmin, sessionWhenLine,
  sortSessions, type CampSession, type SessionDraft, type SessionField, type SessionFieldErrors,
} from '@/lib/club-event-camp';
import { CAMP_WORDS as CW } from '@/lib/club-event-camp-words';
import type { ClubEventDraft, ClubEventKind, EventField } from '@/lib/club-events';
import type { PaidSetup } from '@/lib/club-event-money-server';
import { HOW_TO_PAY_MAX } from '@/lib/club-event-price';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import { CAMP_MONEY_WORDS as MW, campFixedRefundLine } from '@/lib/club-camp-money-words';
import { joinWithAnd } from '@/lib/utils';
import { GstSetLine, PolicyRead } from './PriceBlock';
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
                {s.ok && <span>{sessionPriceAdmin(s.value, settings, provedSessions(drafts))}</span>}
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
        {/* C10, owner 2026-12-21: each session's own deposit; only a priced session asks for one. */}
        {d.price.trim() && (
          <div className={evCss.twoCol}>
            <div className={ck.field}>
              <label className={ck.label} htmlFor="cs-deposit">{CW.session.deposit}</label>
              <input id="cs-deposit" className={ck.input} inputMode="decimal" value={d.deposit ?? ''} placeholder="$0.00" {...aria('deposit')}
                aria-describedby={errors.deposit ? 'cs-deposit-hint cs-deposit-err' : 'cs-deposit-hint'} onChange={e => change({ deposit: e.target.value })} />
              <p className={ck.hint} id="cs-deposit-hint">{CW.session.depositHint}</p>
              {err('deposit')}
            </div>
          </div>
        )}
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
  const lastStart = lastSessionStartDay(provedSessions(draft.sessions)) ?? undefined;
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
              <DateInput id="ev-camp-closes" className={ck.input} value={draft.signupClosesOn ?? ''} max={lastStart} openOn={lastStart}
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

/** What a priced camp still needs before families can sign up (the window's foot; not drawn). Null when ready, free or not taking any. */
export function campNotReady(draft: ClubEventDraft, setup: PaidSetup | null, venue: { province?: string | null } | null): string | null {
  if (!setup || draft.shownTo !== 'everyone' || !draft.signupsOn || !campIsPriced(provedSessions(draft.sessions))) return null;
  const facts = {
    policy: setup.policy, address: setup.hasAddress ? 'set' : null, registered: setup.tax.registered, taxable: draft.taxClass === 'taxable',
    rate: campTaxRate(venue?.province, setup.tax.registered ? setup.tax.rate : null, tournamentToday()),
  };
  const missing = [
    ...(!facts.policy ? [PW.window.notReady.policy] : []), ...(!facts.address ? [PW.window.notReady.address] : []),
    ...(campShutReason({ ...facts, policy: 'set', address: 'set' }) === 'tax' ? [PW.window.notReady.tax] : []),
  ];
  return missing.length ? `${MW.window.closedUntil} ${joinWithAnd(missing)}.` : null;
}

/** Early bird until (a session has an early-bird price) and The rest is due by (a session has a deposit), then how families pay and
 *  the refund policy they read (Session 4): a priced camp only (C10). */
export function CampPayingFields({ slug, draft, setup, change, onPolicySaved, errLine, aria }: {
  slug: string;
  draft: ClubEventDraft;
  setup: PaidSetup | null;
  change: (patch: Partial<ClubEventDraft>) => void;
  onPolicySaved: () => void;
  errLine: ErrLine;
  aria: Aria;
}) {
  const sessions = provedSessions(draft.sessions);
  if (!campIsPriced(sessions)) return null;
  const first = campSpan(sessions)?.first;
  const early = sessions.some(s => s.earlyPriceCents != null);
  const deposit = sessions.some(s => s.depositCents != null);
  const card = setup?.way?.kind === 'card' ? setup.way : null;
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
      {deposit && (
        <div className={evCss.twoCol}>
          <div className={ck.field}>
            <label className={ck.label} htmlFor="ev-rest-due">{CW.window.restDue}</label>
            <DateInput id="ev-rest-due" className={ck.input} value={draft.restDueOn ?? ''} max={first} {...aria('restDueOn')}
              onChange={v => change({ restDueOn: v })} />
            <p className={ck.hint}>{CW.window.restDueHint}</p>
            {errLine('restDueOn')}
          </div>
        </div>
      )}
      {card ? (
        <div className={ck.field}>
          <span className={ck.label}>{MW.window.how}</span>
          <p className={ck.hint} style={{ marginTop: 0 }}>
            {card.bank ? MW.window.howOnline : MW.window.howOnlineCardOnly}{' '}
            {card.feePayer === 'family' ? PW.online.window.feeFamily : PW.online.window.feeClub}
          </p>
        </div>
      ) : (
        <div className={ck.field}>
          <label className={ck.label} htmlFor="ev-camp-how">{MW.window.how}</label>
          <textarea id="ev-camp-how" className={ck.textarea} rows={2} maxLength={HOW_TO_PAY_MAX} value={draft.howToPay} placeholder={MW.window.howPlaceholder}
            aria-describedby="ev-camp-how-hint" {...aria('howToPay')} onChange={e => change({ howToPay: e.target.value })} />
          <p className={ck.hint} id="ev-camp-how-hint">{MW.window.howHint}</p>
          {errLine('howToPay')}
        </div>
      )}
      {setup && <PolicyRead slug={slug} setup={setup} onSaved={onPolicySaved} />}
      {setup?.policy && <p className={ck.hint}>{campFixedRefundLine(setup.clubName)}</p>}
    </fieldset>
  );
}


/** GST/HST (C14): a registered club only; Exempt to start; /accounting's warnings while Exempt is chosen. */
export function CampTaxField({ kind, draft, setup, venue, locked, change, errLine }: {
  kind: ClubEventKind;
  draft: ClubEventDraft;
  setup: PaidSetup | null;
  /** The venue picked in Where: its province sets the rate. Null: none picked yet. */
  venue: { name: string; province?: string | null } | null;
  /** Someone has paid (or a payment is clearing): the choice can't change for this camp (C14; the database holds it, mig 668). */
  locked: boolean;
  change: (patch: Partial<ClubEventDraft>) => void;
  errLine: ErrLine;
}) {
  if (!setup?.tax.registered) return null;
  const rate = campTaxRate(venue?.province, setup.tax.rate, tournamentToday());
  const taxableHint = venue?.province && rate ? CW.tax.taxableHint(provinceName(venue.province) ?? venue.province, venue.name) : CW.tax.taxableHintClub(venue?.name ?? null);
  const sessions = provedSessions(draft.sessions);
  const first = campSpan(sessions)?.first;
  const year = Number((first ?? tournamentToday()).slice(0, 4));
  const years = (v: string | undefined) => (/^\d{4}$/.test((v ?? '').trim()) ? Number(v) : null);
  // The province the camp is held in: the venue's, or the club's own where the venue names none (the rate's own rule).
  const heldIn = venue?.province || setup.tax.province;
  const own = ownSalesTaxOf(heldIn);
  const warnings = draft.taxClass === 'taxable'
    ? (rate && heldIn && own ? [CW.tax.ownSalesTax(provinceName(heldIn) ?? heldIn, own, ratePct(rate.bp))] : [])
    : campTaxWarnings(kind, { bornFrom: years(draft.bornFrom), bornTo: years(draft.bornTo), overnight: draft.overnight === true }, sessions, year);
  return (
    <fieldset className={`${evCss.choices} ${evCss.signupBlock}`}>
      <legend className={evCss.sectionHead}>{CW.tax.head}</legend>
      {/* Club seats Stage 2 (ruling 6): where the club's registration is set, above the choice, as on an event's price. */}
      <GstSetLine setup={setup} />
      {(['exempt', 'taxable'] as const).map(t => (
        <label key={t} className={`${evCss.tick} ${evCss.tickWithHint}`}>
          <input type="radio" name="ev-camp-tax" disabled={locked} checked={(draft.taxClass === 'taxable' ? 'taxable' : 'exempt') === t} onChange={() => change({ taxClass: t })} />
          <span>
            <span className={evCss.choiceName}>{t === 'exempt' ? CW.tax.exempt : rate ? CW.tax.taxable(rate.name, ratePct(rate.bp)) : CW.tax.taxableNoRate}</span>
            <span className={ck.hint}>{t === 'exempt' ? CW.tax.exemptHint : taxableHint}</span>
          </span>
        </label>
      ))}
      {locked && <p className={ck.hint}>{CW.tax.locked}</p>}
      {!locked && errLine('taxClass')}
      {warnings.map(w => <p key={w} className={css.warn} role="status">{w}</p>)}
    </fieldset>
  );
}
