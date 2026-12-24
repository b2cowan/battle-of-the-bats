'use client';
/**
 * A TOURNAMENT TEAM'S PAY PAGE (Club Tier Stage 12a — drawn 12c §1–§3 and the Checkout tab; words copy §8, §9, §13, §18).
 * In the tournament's theme (it sits under the tournament's own address and layout). The pay block's shared pieces —
 * the button, the confirming wait, not finished, the receipt card — are THE one pay block (`./PayBlock`, Stage 12b §0e d);
 * this page adds the team's own part:
 *
 *   owing          deposit or full (A7, deposit pre-selected; the saving only while the team pays the fee), Pay {total}
 *                  by card and (12c) by bank debit — the choices and both buttons disable on press
 *   clearing       12c: a bank debit on its way: no buttons, the place held, the club's contact
 *   returned       12c: the bank debit came back before it cleared: said above the owing block
 *   confirming     back from Stripe: waits for the RECORD, never "Paid" on the redirect alone; polls the status route
 *   not finished   left Stripe's page: nothing charged, the owing block again
 *   paid           the receipt(s); the balance still owed, if any, under them
 *   nothing / already paid / refused, and NOT TAKING PAYMENTS — today's panel, word for word (A6)
 *
 * FOCUSED (Public tournament pages Stage 7 — the layout's slim band and short footer around it):
 * the heading line is "Team payment" (the band names the event) over the team at the page-title size (A7), and one
 * contact line follows the pay block on every state (A1) — but clearing, which names the club in its own sentence, and a
 * real link opened under another tournament's address, whose organizer cannot send a new one (A2). The pay block inside
 * is untouched.
 */
import { useMemo, useState } from 'react';
import { Check, Copy, CreditCard } from 'lucide-react';
import { useCopyToClipboard } from '@/lib/hooks/useCopyToClipboard';
import { leaveForStripe } from '@/lib/leave-for-stripe';
import { BANK_DEBIT_WORDS as B, PAY_WORDS as W, payerQuestions } from '@/lib/online-payment-words';
import { possessive } from '@/lib/utils';
import { formatStoredDate } from '@/lib/timezone';
import type { PayPageView, PayPageReceipt } from '@/lib/team-pay-view';
import type { PayScope } from '@/lib/team-pay-options';
import reg from '@/app/[orgSlug]/register/register.module.css';
import {
  ClearingState, ConfirmingState, NotFinishedState, OtherWays, PayButtons, PayError, PayFrame, PayerEmailField, ReceiptCard, RefundWords, receiptTitle,
  Receipts as ReceiptList, ReturnedNotice, ReversedNotice, TestLine, openCheckout, payBlockStyles as pb, payDollars as dollars, usePaymentConfirming, useShownRefundWords,
  type PayRail,
} from './PayBlock';
import styles from './TeamPay.module.css';

const day = (d: string | null) => (d ? formatStoredDate(d, { withYear: false }) : null); // tz-default: a stored day (date-only), never re-zoned

export default function TeamPayContent({ token, view, returnedSession, left, contactEmail }: {
  token: string; view: PayPageView; returnedSession: string | null; left: boolean;
  /** The address's organizer's public contact; null when the organizer hides it. */
  contactEmail: string | null;
}) {
  // Back from Stripe: wait for the record. Paid reloads the page from the server; nothing here ever says Paid by itself.
  const { confirming, slow } = usePaymentConfirming(s => `/api/pay/team/${token}/status?session=${encodeURIComponent(s)}`, returnedSession);

  // A1: every state but clearing (its own sentence names the club); A2: not under another tournament's address.
  // D13: with no public address the line names the organizer instead of going silent (an invalid link knows no organizer).
  const contact = view.kind === 'clearing' || view.misaddressed ? null
    : contactEmail ? <ContactLine email={contactEmail} />
      : view.clubName ? <div className={styles.contact}><span className={styles.contactLabel}>{payerQuestions(view.clubName, null)}</span></div> : null;

  // No `page-content` wrapper (it padded a page below the old fixed event header and was a screen tall at the least): the
  // focused page has no fixed header, and its short footer already sits at the foot of the screen.
  if (view.kind === 'invalid') {
    return <div className={styles.page}><div className={`${reg.errorCard} ${styles.errorFocused}`}><p>{view.message}</p></div>{contact}</div>;
  }

  return (
    <div className={styles.page} data-pay-focused="">
      <div className={reg.formCard}>
        <PayFrame>
          <p className={styles.eyebrow}>{W.focusedEyebrow}</p>
          <h1 className={`${styles.title} ${styles.titleFocused}`}>{W.who(view.teamName, view.divisionName)}</h1>
          {view.testMode && <TestLine text={W.testLine} />}

          {confirming ? (
            <ConfirmingState slow={slow} payerEmail={view.payerEmail} />
          ) : (
            <>
              {left && view.kind === 'owing' && <NotFinishedState />}
              <Receipts view={view} />
              {view.kind === 'clearing' && view.debit && (
                <ClearingState totalCents={view.debit.totalCents} last4={view.debit.last4} startedAt={view.debit.startedAt}
                  held={B.holdTeam(possessive(view.teamName))} clubName={view.clubName} contact={view.clubContact}
                  balance={view.clearingBalance && view.clearingBalance.dueDate
                    ? B.clearingBalance(dollars(view.clearingBalance.cents), day(view.clearingBalance.dueDate)!) : null} />
              )}
              {view.kind === 'owing' && view.debit?.state === 'returned' && (
                <ReturnedNotice returnedAt={view.debit.returnedAt} reason={view.debit.reason} held={B.holdTeam(possessive(view.teamName))} />
              )}
              {view.kind === 'owing' && view.debit?.state === 'reversed' && (
                <ReversedNotice totalCents={view.debit.totalCents} reversedAt={view.debit.reversedAt} reason={view.debit.reason}
                  receiptNo={view.debit.receiptNo} owingAgainCents={view.debit.baseCents} />
              )}
              {view.kind === 'owing' && <Owing token={token} view={view} />}
              {view.kind === 'already' && view.receipts.length === 0 && (
                <div className={pb.state}><h2>{W.alreadyTitle(view.teamName)}</h2><p>{W.alreadyBody}</p></div>
              )}
              {view.kind === 'already' && view.receipts.length > 0 && !view.receipts.every(r => r.refunded) && (
                <p className={pb.note}>{W.alreadyBody}</p>
              )}
              {view.kind === 'nothing' && (
                <div className={pb.state}><h2>{W.nothingTitle}</h2><p>{W.nothingBody(view.teamName)}</p></div>
              )}
              {view.kind === 'refused' && <div className={pb.state}><p>{view.message}</p></div>}
              {view.kind === 'not_taking' && <TodaysPanel view={view} />}
            </>
          )}
        </PayFrame>
        {contact}
      </div>
    </div>
  );
}

/** A1: the focused page's one way to ask — the organizer's public address, with Copy (the footer's own pattern). */
function ContactLine({ email }: { email: string }) {
  const { copied, copy } = useCopyToClipboard();
  return (
    <div className={styles.contact}>
      <span className={styles.contactLabel}>{W.questions}</span>
      <div className={styles.mailRow}>
        <a href={`mailto:${email}`} className={styles.mail}>{email}</a>
        <button type="button" className={styles.copy} onClick={() => copy(email)}
          aria-label="Copy email address" title={copied ? 'Copied' : 'Copy email address'}>
          {copied ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}
        </button>
        <span className={styles.srOnly} aria-live="polite">{copied ? 'Copied' : ''}</span>
      </div>
    </div>
  );
}

/** The team's receipts on this link: each card payment, newest first, with a refund marked as such. */
function Receipts({ view }: { view: PayPageView }) {
  if (!view.receipts.length) return null;
  return <ReceiptList revisit={W.revisit}>{view.receipts.map(r => <Receipt key={r.id} r={r} view={view} />)}</ReceiptList>;
}

function Receipt({ r, view }: { r: PayPageReceipt; view: PayPageView }) {
  return (
    <ReceiptCard
      title={receiptTitle(r)}
      refunds={r.refunds} refundedWhole={r.refunded}
      reversedAt={r.reversedAt}
      test={r.test} totalCents={r.totalCents} clubName={view.clubName} brand={r.brand} last4={r.last4}
      paidAt={r.paidAt} receiptNo={r.receiptNo}
      lines={[{ label: W.receiptLine[r.scope], cents: r.baseCents }]}
      feeCents={r.feePaidByPayer ? r.feeCents : null}
      bank={r.bank ? { last4: r.bankLast4, startedAt: r.startedAt } : null}
    />
  );
}

/** Deposit or full (A7), the refund words, then Pay by card. The server re-reads the amount (a changed one sends the team
 *  back here) and the words (changed ones are shown in place, with why). */
function Owing({ token, view }: { token: string; view: PayPageView }) {
  const [scope, setScope] = useState<PayScope | null>(view.preselected);
  const [email, setEmail] = useState(view.payerEmail ?? '');
  const [opening, setOpening] = useState<PayRail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const refund = useShownRefundWords(view.refundPolicy);
  const chosen = useMemo(() => view.choices.find(c => c.scope === scope) ?? view.choices[0], [scope, view.choices]);
  const deposit = view.choices.find(c => c.scope === 'deposit');
  const full = view.choices.find(c => c.scope === 'full');
  const balance = view.choices.find(c => c.scope === 'balance');

  async function pay(rail: PayRail) {
    if (!chosen) return;
    const totalCents = rail === 'bank_debit' ? chosen.bankTotalCents : chosen.totalCents;
    if (totalCents == null) return;
    setOpening(rail);
    setError(null);
    refund.clearNote();
    // The field opens on the masked address on file: left as it is, send none and the route uses the one on file.
    const r = await openCheckout(`/api/pay/team/${token}`, { scope: chosen.scope, rail, totalCents, refundWords: refund.words, email: email === view.payerEmail ? '' : email });
    if ('url' in r) { void leaveForStripe(r.url); return; }
    if ('policyChanged' in r) { refund.changed(r.policyChanged); setOpening(null); return; }
    if ('changed' in r) { window.location.reload(); return; }
    setError(r.error);
    setOpening(null);
  }

  return (
    <section className={pb.owing}>
      {balance ? (
        <>
          {view.totalPaidCents > 0 && <p className={pb.note}>{W.paidSoFar(view.teamName, dollars(view.totalPaidCents))}</p>}
          <h2>{W.balanceHeading(dollars(balance.baseCents))}</h2>
          {balance.dueDate && <p className={pb.note}>{W.balanceDue(day(balance.dueDate)!)}</p>}
        </>
      ) : deposit && full ? (
        <fieldset className={styles.choices} disabled={opening !== null}>
          <legend className={styles.legend}>{W.heading}</legend>
          <label className={styles.choice}>
            <input type="radio" name="pay-scope" checked={scope === 'deposit'} onChange={() => setScope('deposit')} />
            <span>
              <strong>{W.chooseDeposit(dollars(deposit.baseCents))}</strong>
              <span className={pb.note}>{W.chooseDepositHint(dollars(full.baseCents - deposit.baseCents), day(full.dueDate))}</span>
            </span>
          </label>
          <label className={styles.choice}>
            <input type="radio" name="pay-scope" checked={scope === 'full'} onChange={() => setScope('full')} />
            <span>
              <strong>{W.chooseFull(dollars(full.baseCents))}</strong>
              {view.savingCents && view.savingBankCents ? (
                <span className={pb.note}>{W.savingLineBoth(dollars(view.savingCents), dollars(view.savingBankCents))}</span>
              ) : view.savingCents ? <span className={pb.note}>{W.savingLine(dollars(view.savingCents))}</span> : null}
            </span>
          </label>
        </fieldset>
      ) : full ? (
        <h2>{W.noDepositHeading(dollars(full.baseCents))}</h2>
      ) : null}

      <PayerEmailField value={email} onChange={setEmail} disabled={opening !== null} />
      <PayError message={refund.note} />
      <RefundWords club={view.clubName} words={refund.words} />
      {chosen && (
        <PayButtons totalCents={chosen.totalCents} feeCents={chosen.feeCents} bankTotalCents={chosen.bankTotalCents}
          bankFeeCents={chosen.bankFeeCents} feePaidByPayer={view.feePaidByPayer} opening={opening}
          onPay={rail => void pay(rail)} buttonClass="btn btn-primary" bankButtonClass="btn btn-outline" />
      )}
      <PayError message={error} />
      <OtherWays howToPay={view.howToPay} />
    </section>
  );
}

/** Not taking payments: the "Pay the organizer directly" panel (reworded 2026-10-30). */
function TodaysPanel({ view }: { view: PayPageView }) {
  const s = view.schedule;
  return (
    <div className={reg.paymentNotice}>
      <div className={reg.paymentNoticeHeader}><CreditCard size={18} /><span>{W.notTakingHeader}</span></div>
      {s.totalCents ? (
        <div className={reg.paymentDetails}>
          <div>
            <span>{W.notTakingTotal}</span>
            <strong>{dollars(s.totalCents)}</strong>
            {s.totalDue && <em>{W.notTakingDue(day(s.totalDue)!)}</em>}
          </div>
          {s.depositCents ? (
            <div>
              <span>{W.notTakingDeposit}</span>
              <strong>{dollars(s.depositCents)}</strong>
              {s.depositDue && <em>{W.notTakingDue(day(s.depositDue)!)}</em>}
            </div>
          ) : null}
        </div>
      ) : (
        <p>{W.notTakingNoSchedule}</p>
      )}
      {view.howToPay && (
        <div className={reg.paymentInstructions}>
          <span className={reg.paymentInstructionsLabel}>{W.notTakingHowLabel}</span>
          <p>{view.howToPay}</p>
        </div>
      )}
      <p>{W.notTakingFoot(!!view.howToPay)}</p>
    </div>
  );
}
