'use client';
/**
 * REFUND BY HAND (Board Ready Stage 5 Part 4 Session 4A; drawing tabs 3 and 4; rulings 4A-1, 4A-7, 4A-10). The card on an event's
 * page, above Who's coming, shown only when the event has rows: what the club sends back itself (a payment it recorded, or a card
 * or bank refund Stripe refused) and the refunds Stripe has accepted but not finished (read only: "Refund on its way", no Mark
 * refunded). A row opens its window, never a button in a cell. Mark refunded takes the day and how, no reference, and sends the
 * family no email — except on a taxable sign-up, whose credit note it emails (Session 4B ruling 5; its window says so, /legal M8).
 * A withdrawal's row carries only the part it refunds. Every word is lib/club-event-refund-words.ts.
 */
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { REFUND_WORDS, WITHDRAW_WORDS, methodWord, refundFailureWords } from '@/lib/club-event-refund-words';
import { PAID_WORDS as PW, PAY_METHODS, type PayMethod } from '@/lib/club-event-paid-words';
import { EVENTS_WORDS } from '@/lib/club-events-words';
import { money } from '@/lib/club-event-price';
import { formatRecordDay, tournamentToday } from '@/lib/timezone';
import type { RefundListRow } from '@/lib/club-event-refund';
import KitDialog, { DialogCancel } from '../KitDialog';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import ck from '../ClubKit.module.css';
import { DayField, FormError } from '../money/MoneyKit';
import ClosedYearRefundNote, { useClubFiscalYears } from '../money/ClosedYearRefundNote';
import { ClubRow, ClubRowList, ClubSection, repKit } from '../RepKit';
import { eventsApi } from './api';
import css from './Events.module.css';
import wc from './WhosComing.module.css';

const B = REFUND_WORDS.club.byHand;
const WR = WITHDRAW_WORDS.recorded;

/** The line under a row's name (and the window's): why the club sends this one itself, or where Stripe has it. */
export function refundWhy(r: { status: 'by_hand' | 'pending' | 'waiting' | 'succeeded'; rail: 'card' | 'bank_debit' | null; failureReason: string | null; waitsForDispute?: boolean; teamOff?: number | null; teamCancel?: boolean }): string {
  // Part 4 (S3P4 drawing tab 4): a team's money going back because the club cancelled the event.
  if (r.teamCancel) return TEAM_BILL_WORDS.cancelled.refundWhy;
  // Part 3 (S3P3 drawing tab 5): a team's money given back after people came off its billed list.
  if (r.teamOff != null) return TEAM_BILL_WORDS.answer.refundWhy(r.teamOff);
  if (r.status === 'pending') return r.waitsForDispute ? B.waitsForDispute : B.onItsWay(r.rail ?? 'card');
  if (r.status === 'waiting') return REFUND_WORDS.club.cancel.what.clearing;
  if (r.status === 'succeeded') return '';
  return r.rail ? refundFailureWords(r.failureReason) : B.whyDirect;
}

export default function RefundByHandCard({ slug, eventId, eventName, rows, onDone }: {
  slug: string; eventId: string; eventName: string; rows: RefundListRow[];
  /** Said on the page after Mark refunded ("Marked refunded."), then the page reads again. */
  onDone: (text: string) => void;
}) {
  const isPhone = useIsPhone();
  const [open, setOpen] = useState<RefundListRow | null>(null);
  if (rows.length === 0) return null;
  // A refund Stripe still has is not "to do": the money is already on its way.
  const todo = rows.filter(r => r.status === 'by_hand');
  const how = (r: RefundListRow) => (r.rail ? PW.whosComing.howCell[r.rail] : r.paidMethod ? PW.whosComing.howCell[r.paidMethod as keyof typeof PW.whosComing.howCell] ?? PW.whosComing.noHow : PW.whosComing.noHow);
  return (
    <ClubSection title={B.title} meta={todo.length > 0 ? B.count(todo.length, todo.reduce((n, r) => n + r.amountCents, 0)) : undefined}>
      {/* Stage 3 Session B (U8): what "Refund by hand" means, under the title. */}
      <p className={`${ck.hint} ${ck.noteAbove}`}>{B.line}</p>
      {isPhone ? (
        <div className={`${wc.rows} ${wc.ruled}`}>
          <ClubRowList inset label={B.title}>
            {rows.map(r => (
              <ClubRow key={r.refundId} as="button" onClick={() => setOpen(r)} aria-haspopup="dialog"
                title={r.name} caption={refundWhy(r)} trail={<span className={wc.figure}>{money(r.amountCents)}</span>} chevron />
            ))}
          </ClubRowList>
        </div>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col">{B.head.who}</th>
                <th scope="col" className={repKit.num} style={{ width: '1%' }}>{B.head.paid}</th>
                <th scope="col" style={{ width: '1%' }}>{B.head.how}</th>
                <th scope="col">{B.head.why}</th>
                <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.refundId} className={repKit.rowOpens} onClick={() => setOpen(r)}>
                  <td>
                    <button type="button" className={`${repKit.nameButton} ${repKit.nameLink}`} aria-haspopup="dialog"
                      onClick={ev => { ev.stopPropagation(); setOpen(r); }}>{r.name}</button>
                    {(r.teamOff != null || r.teamCancel) && <span className={wc.names}>{TEAM_BILL_WORDS.answer.refundRow}</span>}
                  </td>
                  <td className={repKit.num}>{money(r.amountCents)}</td>
                  <td className={wc.nowrap}>{how(r)}</td>
                  <td className={wc.answer}>{refundWhy(r)}</td>
                  <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && (open.status === 'by_hand'
        ? <MarkRefundedWindow slug={slug} eventId={eventId} eventName={eventName} refundId={open.refundId} name={open.name} amountCents={open.amountCents} taxable={open.taxable} part={open.part}
          team={!!open.teamCancel || open.teamOff != null}
          onClose={() => setOpen(null)} onDone={text => { setOpen(null); onDone(text); }} />
        : (
          <KitDialog kind="form" record size="medium" eyebrow={eventName} title={open.name} onClose={() => setOpen(null)}
            footer={<DialogCancel>{B.close}</DialogCancel>}>
            <dl className={css.facts}>
              <dt>{PW.whosComing.window.amount}</dt>
              <dd>{money(open.amountCents)}</dd>
              <dt>{PW.whosComing.window.payment}</dt>
              <dd><span className={`${repKit.chip} ${repKit.chipWarn}`}>{open.waitsForDispute ? REFUND_WORDS.club.pills.waitsForDispute : REFUND_WORDS.club.pills.onItsWay}</span><span className={css.factSub}>{refundWhy(open)}</span></dd>
            </dl>
          </KitDialog>
        ))}
    </ClubSection>
  );
}

/**
 * MARK REFUNDED (drawing tab 4; ruling 9): the amount read-only (the whole of a take-off's, the part of a withdrawal's), the day it
 * was sent (not in the future) and how. No reference, no free text. The books' reversal and the credit note are written by the
 * route; a taxable sign-up is emailed its credit note and says so above the buttons (/legal M8), an untaxed one isn't.
 */
export function MarkRefundedWindow({ slug, eventId, eventName, refundId, name, amountCents, taxable, part, team = false, onClose, onDone }: {
  slug: string; eventId: string; eventName: string; refundId: string; name: string; amountCents: number;
  /** A taxable sign-up: the family is emailed the credit note. */
  taxable: boolean;
  /** Only a part of what was paid (a withdrawal's refund). */
  part: boolean;
  /** A team's money on a billed list, not a family's sign-up: the closed-year sentence says "This payment". */
  team?: boolean;
  onClose: () => void; onDone: (text: string) => void;
}) {
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<PayMethod | ''>('');
  // Stage 4 C3: a day in a closed fiscal year stays on the sign-up's refund; the book lines go on today. Said under the date.
  const fiscal = useClubFiscalYears(`orgSlug=${encodeURIComponent(slug)}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    if (busy) return;
    if (!on || on > today || !method) { setError(REFUND_WORDS.club.say.refused); return; }
    setBusy(true); setError(null);
    try {
      const r = await moneyFetch<{ ok?: true; emailed?: boolean; error?: string }>(eventsApi(slug, `/${eventId}/refunds/${refundId}`), jsonInit('POST', { on, method }));
      if (r.ok) onDone(r.data.emailed === false ? B.markDoneNotEmailed(name) : B.markDone); else setError(refusalText(r.data, EVENTS_WORDS.say.failed));
    } catch {
      setError(EVENTS_WORDS.say.failed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <KitDialog kind="form" size="medium" eyebrow={eventName} title={B.markTitle(name, amountCents)} onClose={onClose} busy={busy}
      footerStart={<span>{money(amountCents)}</span>}
      footerAbove={taxable ? WR.windowTaxable(name, amountCents, on ? formatRecordDay(on) : '', method || null) : WR.windowUntaxed(name)}
      footer={(
        <>
          <DialogCancel>{REFUND_WORDS.club.takeOff.keep}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{B.mark}</button>
        </>
      )}>
      <FormError>{error}</FormError>
      <div className={ck.field}>
        <span className={ck.label}>{PW.receive.amount}</span>
        <div className={repKit.readonlyValue}>{money(amountCents)}</div>
        <p className={ck.hint}>{part ? B.amountHintPart : B.amountHint}</p>
      </div>
      <div className={css.twoCol}>
        <DayField id="ev-refd-day" label={B.day} value={on} onChange={setOn} max={today} />
        <label className={ck.field} htmlFor="ev-refd-how">
          <span className={ck.label}>{B.how}<span className={repKit.req} aria-hidden>*</span></span>
          <select id="ev-refd-how" className={ck.select} value={method} onChange={ev => setMethod(ev.target.value as PayMethod | '')}>
            <option value="">{PW.receive.choose}</option>
            {PAY_METHODS.map(k => <option key={k} value={k}>{methodWord(k)}</option>)}
          </select>
        </label>
      </div>
      <ClosedYearRefundNote id="ev-refd-closed" day={on} fiscal={fiscal} record={team ? 'payment' : 'signup'} />
    </KitDialog>
  );
}
