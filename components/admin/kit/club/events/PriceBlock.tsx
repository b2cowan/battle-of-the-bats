'use client';
/**
 * THE EVENT WINDOW'S PRICE (Board Ready Stage 5 Part 4, Session 2; drawing BOARD_READY_STAGE5_P4_DRAWINGS.html tab 2; Session 1
 * rulings 4, 5 and 10, all A 2026-11-30). Inside the Sign-up section, after Spots and Sign up by, and ONLY while paid events
 * are open (the window asks `paidEventsOpen()`): Price (Free · One price · Adult and Child, $0.00 allowed), then for a priced
 * event GST/HST (a registered club only, Taxable by default with its two hints), Hold spots for and How families pay (a club
 * that records payments: every club until card payment arrives), and the club's ONE refund policy, read-only with "Change in
 * Settings" (ruling 4) — or club events' own words where the club wrote them (refund wording per source, 2026-11-30). With no
 * club policy yet, the owner writes it here (ruling 23); anyone else reads ruling 4's line, and the event still saves. Every field saves with the window (as you go when editing).
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import ck from '../ClubKit.module.css';
import moneyKit from '../money/Money.module.css';
import css from './Events.module.css';
import { eventsApi, eventsQuery } from './api';
import { EVENT_PRICE_KINDS, HOLD_DAYS_MAX, HOW_TO_PAY_MAX, REFUND_POLICY_MAX, parseMoney, taxInside, unitPrices, type EventPaidSettings } from '@/lib/club-event-price';
import { joinWithAnd } from '@/lib/utils';
import { PAID_WORDS as PW } from '@/lib/club-event-paid-words';
import { GST_READ_WORDS as GR } from '@/lib/money-setup-words';
import type { ClubEventDraft, EventField } from '@/lib/club-events';
import type { PaidSetup } from '@/lib/club-event-money-server';

/** The window's read of the club's paid facts (null while it loads, or if it failed: the section then says nothing it can't). */
export function usePaidSetup(slug: string, eventId: string | null, enabled: boolean) {
  const [setup, setSetup] = useState<PaidSetup | null>(null);
  const [key, setKey] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const ac = new AbortController();
    const url = `${eventsApi(slug, '/paid-setup')}${eventId ? `&eventId=${encodeURIComponent(eventId)}` : ''}`;
    fetch(url, { signal: ac.signal, cache: 'no-store' })
      .then(r => (r.ok ? r.json() : null)).then(d => { if (d) setSetup(d as PaidSetup); }).catch(() => { /* the section reads what it has */ });
    return () => ac.abort();
  }, [slug, eventId, enabled, key]);
  return { setup, reload: () => setKey(k => k + 1) };
}

/** Do teams send lists on this event (and so get a bill)? Club staff events are teams only; Families and teams is both. */
export const teamsOnEvent = (draft: ClubEventDraft): boolean =>
  draft.signupsOn && (draft.shownTo === 'staff' || draft.signupWho === 'team' || draft.signupWho === 'both');
/** Do families sign up too? (Not on a team-only event.) */
const familiesOnEvent = (draft: ClubEventDraft): boolean => !(draft.shownTo === 'staff' || draft.signupWho === 'team');

/** What a priced event still needs before families can sign up (the foot's line; not drawn). Empty when ready or free. */
export function paidNotReady(draft: ClubEventDraft, setup: PaidSetup | null): string | null {
  if (!draft.signupsOn || draft.priceKind === 'free' || !setup) return null;
  const missing: string[] = [];
  const card = setup.way?.kind === 'card' ? setup.way : null;
  if (!setup.policy) missing.push(PW.window.notReady.policy);
  // Session 3: a club that takes cards needs no How families pay; one that can't take them now says what it waits for
  // (/legal Session 3 item 7) — it never falls back to Hold my spots.
  // A team pays the club by hand whatever the club's own way of taking cards (Session 3, mig 628: the team's bill carries it),
  // so a card club that takes team lists still fills the words in.
  const teams = teamsOnEvent(draft);
  if ((!card || teams) && !draft.howToPay.trim()) missing.push(!teams ? PW.window.notReady.howToPay
    : !familiesOnEvent(draft) || card ? PW.window.notReady.howTeamsPay : PW.window.notReady.howFamiliesAndTeamsPay);
  if (card?.why === 'terms') missing.push(setup.isOwner ? PW.online.window.termsOwner : PW.online.window.termsOther);
  if (card?.why === 'paused') missing.push(PW.online.window.paused);
  if (draft.taxClass !== 'exempt' && setup.tax.registered && !setup.tax.rate) missing.push(PW.window.notReady.tax);
  if (!setup.hasAddress) missing.push(PW.window.notReady.address);
  if (!missing.length) return null;
  return `${PW.window.notReady.lead} ${joinWithAnd(missing)}.`;
}

/** The prices the draft reads as (for the hints and the foot), or null while one is unfinished. */
export function draftPrices(draft: ClubEventDraft): { adult: number; child: number } | null {
  return unitPrices({
    kind: draft.priceKind as EventPaidSettings['kind'],
    cents: parseMoney(draft.price), adultCents: parseMoney(draft.priceAdult), childCents: parseMoney(draft.priceChild),
  });
}

export default function PriceBlock({ slug, draft, saved, setup, onChange, errLine, aria, onPolicySaved }: {
  slug: string;
  draft: ClubEventDraft;
  /** The event as last saved (editing), for the "keep the price" line; null when adding. */
  saved: Pick<EventPaidSettings, 'kind' | 'cents' | 'adultCents' | 'childCents' | 'taxClass'> | null;
  setup: PaidSetup | null;
  onChange: (patch: Partial<ClubEventDraft>) => void;
  errLine: (f: EventField) => React.ReactNode;
  aria: (f: EventField) => Record<string, unknown>;
  onPolicySaved: () => void;
}) {
  const priced = draft.priceKind !== 'free';
  const teams = teamsOnEvent(draft);
  const families = familiesOnEvent(draft);
  const howLabel = !teams ? PW.window.howToPay : families ? PW.window.howFamiliesAndTeamsPay : PW.window.howTeamsPay;
  const howHint = !teams ? PW.window.howToPayHint : families ? PW.window.howFamiliesAndTeamsPayHint : PW.window.howTeamsPayHint;
  const prices = draftPrices(draft);
  const rate = setup?.tax.registered ? setup.tax.rate : null;
  const one = draft.priceKind === 'one';
  const changedSinceSaved = !!saved && saved.kind !== 'free' && (
    saved.kind !== draft.priceKind || saved.taxClass !== draft.taxClass
    || (one ? saved.cents !== parseMoney(draft.price) : saved.adultCents !== parseMoney(draft.priceAdult) || saved.childCents !== parseMoney(draft.priceChild)));

  return (
    <>
      <fieldset className={css.priceKinds} {...aria('priceKind')}>
        <legend className={ck.label}>{PW.window.price}</legend>
        <div className={css.priceKindRow}>
          {EVENT_PRICE_KINDS.map(k => (
            <label key={k} className={css.tick}>
              <input type="radio" name="ev-price-kind" checked={draft.priceKind === k} onChange={() => onChange({ priceKind: k })} />
              {PW.window.kinds[k]}
            </label>
          ))}
        </div>
        {errLine('priceKind')}
      </fieldset>

      {priced && (
        <>
          {one ? (
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ev-price">{PW.window.each}</label>
              <input id="ev-price" className={`${ck.input} ${moneyKit.amountInput} ${css.priceInput}`} inputMode="decimal" placeholder="$0.00"
                value={draft.price} {...aria('price')} onChange={e => onChange({ price: e.target.value })} />
              <p className={ck.hint}>{PW.window.priceHintOne}</p>
              {errLine('price')}
            </div>
          ) : (
            <>
              <div className={css.twoCol}>
                <div className={ck.field}>
                  <label className={ck.label} htmlFor="ev-price-adult">{PW.window.adult}</label>
                  <input id="ev-price-adult" className={`${ck.input} ${moneyKit.amountInput}`} inputMode="decimal" placeholder="$0.00"
                    value={draft.priceAdult} {...aria('priceAdult')} onChange={e => onChange({ priceAdult: e.target.value })} />
                  {errLine('priceAdult')}
                </div>
                <div className={ck.field}>
                  <label className={ck.label} htmlFor="ev-price-child">{PW.window.child}</label>
                  <input id="ev-price-child" className={`${ck.input} ${moneyKit.amountInput}`} inputMode="decimal" placeholder="$0.00"
                    value={draft.priceChild} {...aria('priceChild')} onChange={e => onChange({ priceChild: e.target.value })} />
                  {errLine('priceChild')}
                </div>
              </div>
              <p className={ck.hint}>{PW.window.priceHint}</p>
            </>
          )}
          {changedSinceSaved && setup && setup.pricedComing > 0 && <p className={ck.hint}>{PW.window.priceChanged(setup.pricedComing)}</p>}

          {setup?.tax.registered && (
            <fieldset className={css.priceKinds}>
              <legend className={ck.label}>{PW.window.tax}</legend>
              <GstSetLine setup={setup} />
              {(['taxable', 'exempt'] as const).map(t => (
                <label key={t} className={`${css.tick} ${css.tickWithHint}`}>
                  <input type="radio" name="ev-tax" checked={(draft.taxClass === 'exempt' ? 'exempt' : 'taxable') === t} onChange={() => onChange({ taxClass: t })} />
                  <span>
                    <span className={css.choiceName}>{t === 'taxable' ? PW.window.taxable : PW.window.exempt}</span>
                    {rate && (
                      <span className={ck.hint}>
                        {t === 'exempt' ? PW.window.exemptHint(rate.name)
                          : prices ? PW.window.taxableHint(rate.name, taxInside(prices.adult, rate.bp), one ? null : taxInside(prices.child, rate.bp)) : null}
                      </span>
                    )}
                  </span>
                </label>
              ))}
              <p className={ck.hint}>{PW.window.taxNote}</p>
            </fieldset>
          )}

          {setup?.way?.kind === 'card' ? (<>
            {/* Session 3 (drawing tab 2, D:496): a club whose payouts are connected — paid at the press, the fee as its Payouts card says. */}
            {families && (
              <div className={ck.field}>
                <span className={ck.label}>{PW.window.howToPay}</span>
                <p className={ck.hint} style={{ marginTop: 0 }}>
                  {setup.way.bank ? PW.online.window.how : PW.online.window.howCardOnly}{' '}
                  {setup.way.feePayer === 'family' ? PW.online.window.feeFamily : PW.online.window.feeClub}
                </p>
                {/* Stage 3 Session B (U2 B): connecting took Hold my spots away. Everyone who edits events reads it. */}
                <p className={ck.hint}>{PW.online.window.noHold}</p>
              </div>
            )}
            {teams && (
              // Families pay at the press; a team’s bill is paid by hand, so the club still says how (mig 628).
              <div className={ck.field}>
                <label className={ck.label} htmlFor="ev-how">{PW.window.howTeamsPay}</label>
                <textarea id="ev-how" className={ck.textarea} rows={2} maxLength={HOW_TO_PAY_MAX} value={draft.howToPay}
                  placeholder={PW.window.howToPayPlaceholder} aria-describedby="ev-how-hint" {...aria('howToPay')}
                  onChange={e => onChange({ howToPay: e.target.value })} />
                <p className={ck.hint} id="ev-how-hint">{PW.window.howTeamsPayHint}</p>
                {errLine('howToPay')}
              </div>
            )}
          </>) : (
          <div className={css.twoCol}>
            {families && (
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ev-hold">{PW.window.holdFor}</label>
              <span className={css.holdRow}>
                <input id="ev-hold" className={`${ck.input} ${css.holdInput}`} inputMode="numeric" maxLength={String(HOLD_DAYS_MAX).length}
                  value={draft.holdDays} aria-describedby="ev-hold-hint" {...aria('holdDays')} disabled={draft.holdManual === true}
                  onChange={e => onChange({ holdDays: e.target.value.replace(/[^\d]/g, '') })} />
                <span>{PW.window.days(Number(draft.holdDays) || 0)}</span>
              </span>
              <label className={`${css.tick} ${css.tickWithHint}`}>
                <input type="checkbox" checked={draft.holdManual === true} aria-describedby="ev-hold-hint" onChange={e => onChange({ holdManual: e.target.checked })} />
                <span><span className={css.choiceName}>{PW.window.holdManual}</span></span>
              </label>
              <p className={ck.hint} id="ev-hold-hint">{draft.holdManual === true ? PW.window.holdManualHint : `${PW.window.holdHint} ${PW.window.holdSafety}`}</p>
              {errLine('holdDays')}
            </div>
            )}
            <div className={ck.field}>
              <label className={ck.label} htmlFor="ev-how">{howLabel}</label>
              <textarea id="ev-how" className={ck.textarea} rows={2} maxLength={HOW_TO_PAY_MAX} value={draft.howToPay}
                placeholder={PW.window.howToPayPlaceholder} aria-describedby="ev-how-hint" {...aria('howToPay')}
                onChange={e => onChange({ howToPay: e.target.value })} />
              <p className={ck.hint} id="ev-how-hint">{howHint}</p>
              {errLine('howToPay')}
            </div>
          </div>
          )}
          {/* Stage 3 Session B (U2 A, drawing tab 2 A): the owner of a club that could take cards, on an event families sign up
              for — one hint with the door to the Payouts card. */}
          {families && setup?.way?.kind === 'records' && setup.way.setUpHref && (
            <p className={ck.hint}>
              {PW.online.window.setUpHint}{' '}
              {/* A new tab, so the event being written here is not lost (the set-up window's terms link does the same). */}
              <Link href={setup.way.setUpHref} target="_blank" rel="noopener noreferrer" className={ck.link}>
                {PW.online.window.setUpLink} →<span className="sr-only"> (opens in a new tab)</span>
              </Link>
            </p>
          )}

          {setup && <PolicyRead slug={slug} setup={setup} onSaved={onPolicySaved} />}
        </>
      )}
    </>
  );
}

/** GST/HST asked once (Club seats Stage 2, ruling 6): above a registered club's Taxable / Exempt choice, where the answer is
 *  set — a link for someone who can open it, who sets it for anyone else. Events and camps share it. */
export function GstSetLine({ setup }: { setup: PaidSetup }) {
  if (!setup.tax.registered) return null;
  return (
    <p className={ck.hint}>
      {GR.eventLine(setup.tax.rate?.name ?? null, setup.tax.from)}{' '}
      {setup.moneySetup?.gstHref ? <Link href={setup.moneySetup.gstHref} className={ck.link}>{GR.setIn(setup.moneySetup.path)}</Link> : GR.setBy}
    </p>
  );
}

/** The refund words that apply to club events, read-only (ruling 4); the owner writes the first club policy here (23). */
export function PolicyRead({ slug, setup, onSaved }: { slug: string; setup: PaidSetup; onSaved: () => void }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (setup.policy) {
    return (
      <div className={ck.field}>
        <span className={ck.label}>{PW.window.policy}</span>
        {/* The words that apply to club events: their own where the club wrote them, else the club policy. */}
        <p className={css.policyText}>{setup.eventWords ?? setup.policy}</p>
        <p className={ck.hint}>{PW.window.familiesAlsoRead(setup.clubName)}</p>
        <p className={ck.hint}>
          {setup.eventWords ? PW.window.ownPolicyHint : PW.window.policyHint}{' '}
          {/* Club seats Stage 2 (ruling 8): the refund policy's own window, where the club's money settings live. */}
          {setup.isOwner && setup.moneySetup && <a href={setup.moneySetup.refundHref}>{PW.window.changeIn(setup.moneySetup.path)}</a>}
        </p>
      </div>
    );
  }
  if (!setup.isOwner) {
    return (
      <div className={ck.field}>
        <span className={ck.label}>{PW.window.policy}</span>
        <p className={ck.hint}>{PW.window.noPolicyOther}</p>
      </div>
    );
  }
  async function save() {
    const policy = text.trim();
    if (!policy) { setError(PW.check.policyBlank); return; }
    setBusy(true);
    setError(null);
    try {
      // org-slug-ok: eventsQuery(slug) is "orgSlug=…".
      const r = await fetch(`/api/admin/org-settings/refund-policy?${eventsQuery(slug)}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ policy }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setError((d as { error?: string }).error ?? 'That didn’t save. Try again.'); return; }
      onSaved();
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={ck.field}>
      <label className={ck.label} htmlFor="ev-policy">{PW.window.policy}</label>
      <p className={ck.hint}>{PW.window.ownerWritesAbove}</p>
      <textarea id="ev-policy" className={ck.textarea} rows={3} maxLength={REFUND_POLICY_MAX} value={text}
        onChange={e => { setText(e.target.value); setError(null); }} aria-describedby="ev-policy-under" />
      <p className={ck.hint} id="ev-policy-under">{PW.window.ownerWritesUnder(setup.moneySetup?.path ?? 'Accounting › Setup')}</p>
      {error && <p className={css.fieldError} role="alert">{error}</p>}
      <div>
        <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void save()}>{PW.window.savePolicy}</button>
      </div>
    </div>
  );
}
