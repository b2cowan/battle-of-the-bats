'use client';
/**
 * A TOURNAMENT TEAM'S HAND REFUND (Online payments Stage 4, C4; drawing tab 6, owner ruling Ask 5 A, 2026-12-14). Opened by
 * "Refund…" in a hand-typed payment's edit form. Amount (up to what is left of the payment), Sent on, How. Writes a refund
 * against that payment and, when the payment's receipt is in the tournament's book, one "Refunds" line there; a day in a
 * closed fiscal year stays on the refund and the line goes on today, said under the date before saving (C3). The team then
 * owes its fee less what it kept. Every word is lib/hand-refund-words.ts.
 */
import { useState } from 'react';
import KitDialog from '@/components/admin/kit/club/KitDialog';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import DateInput from '@/components/shared/DateInput';
import ClosedYearRefundNote, { useClubFiscalYears } from '@/components/admin/kit/club/money/ClosedYearRefundNote';
import { TOURNAMENT_REFUND_WORDS as HR } from '@/lib/hand-refund-words';
import { TEAM_PAYMENT_WORDS as W } from '@/lib/registration-words';
import { formatPaymentMoney, type TeamPayment } from '@/lib/team-payments';
import { formatStoredDate } from '@/lib/timezone';

const METHODS = ['etransfer', 'cash', 'cheque', 'card', 'other'] as const;
type Method = typeof METHODS[number];
const cents = (n: number) => Math.round(n * 100) / 100;

export default function HandRefundWindow({ payment, feeTotal, paid, orgQuery, today, send, onClose }: {
  payment: TeamPayment;
  /** The team's fee, for "After this refund, the team owes …" (null when it has none: the line is left out). */
  feeTotal: number | null;
  /** What the team has paid now (posted rows, net of refunds). */
  paid: number;
  orgQuery: string;
  today: string;
  /** Sends the refund; the refusal's words, or null when it went through. */
  send: (r: { amount: number; sentOn: string; method: Method }) => Promise<string | null>;
  onClose: () => void;
}) {
  const left = cents(payment.amount - (payment.refundedAmount ?? 0));
  const [amount, setAmount] = useState(String(left));
  const [sentOn, setSentOn] = useState(today);
  const [method, setMethod] = useState<Method | ''>(payment.method && (METHODS as readonly string[]).includes(payment.method) ? payment.method as Method : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fiscal = useClubFiscalYears(orgQuery);

  const n = Number(amount);
  const owesAfter = feeTotal != null && Number.isFinite(n) && n > 0 && n <= left ? Math.max(0, cents(feeTotal - (paid - n))) : null;

  async function go() {
    if (busy) return;
    if (!Number.isFinite(n) || n <= 0) { setError(HR.amountError); return; }
    if (cents(n) > left) { setError(HR.overError(formatPaymentMoney(left))); return; }
    if (!sentOn) { setError(HR.dateMissing); return; }
    if (sentOn > today) { setError(HR.dateFuture); return; }
    if (payment.paidOn && sentOn < payment.paidOn) { setError(HR.dateBeforePayment(formatStoredDate(payment.paidOn))); return; }
    if (!method) { setError(HR.howMissing); return; }
    setBusy(true); setError(null);
    const failed = await send({ amount: cents(n), sentOn, method });
    if (failed) { setError(failed); setBusy(false); }
  }

  return (
    <KitDialog kind="form" size="medium" raised title={HR.title} onClose={onClose} busy={busy}
      footerAbove={owesAfter != null ? HR.owesAfter(formatPaymentMoney(owesAfter)) : undefined}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.cancel}</button>
          <button type="button" className="btn btn-lime" onClick={() => void go()} disabled={busy}>{busy ? HR.saving : HR.save}</button>
        </>
      )}>
      {error && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{error}</p>}
      <label className={ck.field}>
        <span className={ck.label}>{HR.amount}<span className={ck.required} aria-hidden>*</span></span>
        <input className={ck.input} type="number" inputMode="decimal" min="0" step="0.01" max={left} autoFocus aria-required="true"
          value={amount} onChange={e => setAmount(e.target.value)} />
        <span className={ck.hint}>{HR.amountHint(formatPaymentMoney(left))}</span>
      </label>
      <label className={ck.field}>
        <span className={ck.label}>{HR.sentOn}<span className={ck.required} aria-hidden>*</span></span>
        <DateInput className={ck.input} max={today} min={payment.paidOn ?? undefined} aria-required="true" value={sentOn} onChange={setSentOn} />
      </label>
      <ClosedYearRefundNote day={sentOn} fiscal={fiscal} record="payment" />
      <label className={ck.field}>
        <span className={ck.label}>{HR.how}<span className={ck.required} aria-hidden>*</span></span>
        <select className={ck.select} value={method} onChange={e => setMethod(e.target.value as Method | '')} aria-required="true">
          <option value="">{W.howNone}</option>
          {METHODS.map(m => <option key={m} value={m}>{W.methods[m]}</option>)}
        </select>
      </label>
      {payment.inLedger && <p className={ck.hint}>{HR.hintBook}</p>}
    </KitDialog>
  );
}
