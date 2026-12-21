'use client';
/**
 * THE DISPUTE BLOCK (Club Tier Stage 12d-1 Part 3; words docs/projects/active/CLUB_TIER_STAGE12D_COPY.md §1.2). One block,
 * every flow: under a house-league record's Fee facts, under a team's payment rows, and (online payments Stage 3 Session B3,
 * Ask 1) under a club event sign-up's payment facts in Who's coming, in the event's words (`d.book === 'event'`). Everyone who opens the record reads
 * it. Amber and "Answer in Stripe" are the answerer's alone (the person who set up payouts, the only one who can sign in
 * to Stripe) and absent for anyone else; "Copy the facts" for whoever refunds in that flow and the owner. The treasurer
 * reads the facts with no button. Nothing is ever submitted from here (ask 13).
 *
 * "Copy the facts" is ONE labelled button in a desk window and on a phone alike: the words rule it a labelled act, not a
 * reference, so the symbol-alone rule for Copy in a small window does not apply (§1.2, `dispute.button.copy`). The Stripe
 * reference keeps that rule.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Copy } from 'lucide-react';
import { Facts } from './money/MoneyKit';
import { RepChip } from './RepKit';
import { disputeOutcome, isInquiry, isPastDue, type DisputeRecord } from '@/lib/online-payment-dispute';
import { DISPUTE_WORDS as D, PAYOUTS_WORDS, disputeDue, disputeWhyFull, money } from '@/lib/online-payment-words';
import { CARD_REFUND_WORDS } from '@/lib/house-league-money-words';
import { REFUND_WORDS as EVENT_REFUND_WORDS } from '@/lib/club-event-refund-words';
import { formatStoredDate } from '@/lib/timezone';
import { leaveForStripe, opensInSecureTab } from '@/lib/leave-for-stripe';
import { childList } from '@/lib/league-pay-words';
import css from './DisputeBlock.module.css';

const R = CARD_REFUND_WORDS.record;
const day = (v: string | null | undefined) => (v ? formatStoredDate(v, { withYear: false }) : '—');

/** The block shows while a dispute is open, after a win, and after a loss; a closed inquiry or a prevented dispute moved no
 *  money and shows nothing. */
export const disputeShows = (d: Pick<DisputeRecord, 'status'> | null | undefined): d is DisputeRecord =>
  !!d && (disputeOutcome(d.status) === 'open' || d.status === 'won' || d.status === 'lost');

/** The block's lost state says the loss (Stage 3 Session B3: the event window then leaves its own taken-back line out). */
export const disputeSaysLoss = (d: Pick<DisputeRecord, 'status' | 'lostBookedAt'> | null | undefined): boolean =>
  d?.status === 'lost' && !!d.lostBookedAt;

function useTransient(): [string | null, (s: string) => void] {
  const [said, setSaid] = useState<string | null>(null);
  useEffect(() => {
    if (!said) return;
    const t = window.setTimeout(() => setSaid(null), 2000);
    return () => window.clearTimeout(t);
  }, [said]);
  return [said, setSaid];
}

/** Stripe's reference and its Copy (the house-league record's own shape): the word on a desk, the symbol on a phone. */
function Reference({ value, isPhone }: { value: string; isPhone: boolean }) {
  const [said, setSaid] = useTransient();
  const ref = useRef<HTMLSpanElement>(null);
  async function copy() {
    try { await navigator.clipboard.writeText(value); setSaid('copied'); } catch {
      const node = ref.current; const sel = window.getSelection();
      if (node && sel) { const range = document.createRange(); range.selectNodeContents(node); sel.removeAllRanges(); sel.addRange(range); }
      setSaid('failed');
    }
  }
  return (
    <span className={css.refLine}>
      <span ref={ref} className={css.refValue}>{value}</span>
      {isPhone
        ? <button type="button" className={css.refCopyIcon} aria-label={R.copyAria} onClick={copy}><Copy size={18} aria-hidden /></button>
        : <button type="button" className={css.refCopy} onClick={copy}>{said === 'copied' ? R.copied : R.copy}</button>}
      {isPhone && said === 'copied' && <span className={css.said} role="status">{R.copied}</span>}
      {said === 'failed' && <span className={css.said} role="status">{isPhone ? R.copyFailed : R.copyFailedDesk}</span>}
    </span>
  );
}

export default function DisputeBlock({ d, orgSlug, team, isPhone = false, paidAgain = false }: {
  d: DisputeRecord; orgSlug: string; team: boolean; isPhone?: boolean;
  /** An event sign-up the club marked received again after the loss (4A-9): no taken-back pill, and the line doesn't say "no longer
   *  marked paid" beside the window's "Paid again" (/review 2026-12-13). */
  paidAgain?: boolean;
}) {
  const [opening, setOpening] = useState(false);
  const [openFailed, setOpenFailed] = useState(false);
  const [copied, setCopied] = useTransient();
  const outcome = disputeOutcome(d.status);
  const inquiry = isInquiry(d.status);
  const pastDue = isPastDue(d);
  const amber = d.youAnswer;

  // Only the pop-up-blocked fallback leaves this page; coming Back, the cached page still shows "Opening Stripe…".
  useEffect(() => {
    const restore = (event: PageTransitionEvent) => { if (event.persisted) setOpening(false); };
    window.addEventListener('pageshow', restore);
    return () => window.removeEventListener('pageshow', restore);
  }, []);

  async function answer() {
    setOpening(true);
    setOpenFailed(false);
    // Stripe opens in its own tab so the answerer never leaves the record (owner 2026-12-14). The tab is reserved during the
    // click, before any await, or Safari and phone pop-up blockers refuse it. If a blocker refuses anyway, fall back to this tab.
    // Inside the store app the phone's secure tab opens Stripe instead (no browser tab to reserve; lib/leave-for-stripe.ts).
    const stripeTab = opensInSecureTab() ? null : window.open('about:blank', '_blank');
    if (stripeTab) stripeTab.opener = null;
    try {
      // org-slug-ok: sent in the body
      const res = await fetch('/api/admin/payouts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orgSlug, action: 'dashboard' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || typeof json.url !== 'string') throw new Error('not opened');
      if (stripeTab && !stripeTab.closed) {
        // Navigate the reserved tab without a Referer or any access back to this one.
        const link = stripeTab.document.createElement('a');
        link.href = json.url;
        link.target = '_self';
        link.rel = 'noopener noreferrer';
        link.referrerPolicy = 'no-referrer';
        stripeTab.document.body.appendChild(link);
        link.click();
      } else if (!stripeTab) {
        void leaveForStripe(json.url);
        return; // leaving this page; the button stays "Opening Stripe…"
      }
      setOpening(false);
    } catch {
      stripeTab?.close();
      setOpening(false);
      setOpenFailed(true);
    }
  }

  async function copyFacts() {
    try { await navigator.clipboard.writeText(d.factsText); setCopied('copied'); } catch { setCopied('failed'); }
  }

  if (outcome === 'won') {
    return (
      <section className={css.block} aria-label={D.headingWon}>
        <h4 className={css.head}><span>{D.headingWon}</span></h4>
        <p className={css.line}>{D.won(day(d.wonBackAt ?? d.closedAt))}</p>
        {d.paidAgain.map(n => <p key={n} className={css.line}>{D.againAfterOther(n)}</p>)}
      </section>
    );
  }
  if (outcome === 'lost') {
    // An event sign-up owes no balance: it wears the event's own taken-back pill, and its line names the sign-up's reference.
    // A camp sign-up reads the same way (Board Ready Stage 7 Session 4).
    const saysLoss = disputeSaysLoss(d);
    return (
      <section className={css.block} aria-label={D.headingLost}>
        <h4 className={css.head}>
          <span>{D.headingLost}</span>
          {saysLoss && !((d.book === 'event' || d.book === 'camp') && paidAgain) && <RepChip tone="warn">{d.book === 'event' || d.book === 'camp' ? EVENT_REFUND_WORDS.club.pills.takenBack('card') : D.pillOwingAgain}</RepChip>}
        </h4>
        {saysLoss && (
          <p className={css.line}>
            {d.book === 'event' || d.book === 'camp'
              ? D.lostLineEvent(day(d.lostBookedAt), money(d.amount), d.signupRef ?? '', paidAgain)
              : D.lostLine(day(d.lostBookedAt), String(d.receiptNo ?? ''), d.book, d.owesAgain)}
          </p>
        )}
      </section>
    );
  }

  const why = disputeWhyFull(d.reason).replace(/^: /, '');
  const rows: Array<readonly [string, ReactNode] | null> = [
    [D.opened, day(d.openedAt)],
    why ? [D.why, why.charAt(0).toUpperCase() + why.slice(1)] : null,
    [D.held, inquiry ? D.heldNone : D.heldValue(money(d.held > 0 ? d.held : d.amount))],
    d.answered
      ? [D.answeredLabel, day(d.answeredAt)]
      : d.dueBy ? [pastDue ? D.wasDueLabel : D.answerByLabel, disputeDue(d.dueBy, { clock: true })] : null,
    d.showFee && d.feePaidFrom === 'club' && d.stripeFee != null ? [D.fee, D.feeFromClub(money(d.stripeFee))] : null,
    [D.ref, <Reference key="ref" value={d.stripeDisputeId} isPhone={isPhone} />],
  ];
  const heading = inquiry ? D.headingInquiry : D.heading;
  return (
    <section className={`${css.block}${amber ? ` ${css.amber}` : ''}`} aria-label={heading}>
      <h4 className={css.head}>
        <span>{heading}</span>
        {!d.answered && !pastDue && d.dueBy && <RepChip tone={amber ? 'warn' : 'info'}>{D.pillAnswerBy(disputeDue(d.dueBy))}</RepChip>}
      </h4>
      <Facts rows={rows} />
      {d.refundedOn && <p className={css.line}>{D.refunded(day(d.refundedOn))}</p>}
      {d.children.length > 1 && <p className={css.line}>{(inquiry ? D.siblingsInquiry : D.siblings)(childList(d.children))}</p>}
      {(d.youAnswer || d.canCopy) && (
        <div className={css.buttons}>
          {d.youAnswer && (
            <button type="button" className="btn btn-primary" onClick={() => void answer()} disabled={opening}>
              {opening ? PAYOUTS_WORDS.opening : D.answer}
            </button>
          )}
          {d.canCopy && (
            <button type="button" className="btn btn-secondary" onClick={() => void copyFacts()} aria-label={D.copyAria}>
              {copied === 'copied' ? D.copied : D.copy}
            </button>
          )}
        </div>
      )}
      {openFailed && <p className={css.err} role="alert">{D.openFailed}</p>}
      {copied === 'failed' && <p className={css.said} role="status">{isPhone ? R.copyFailed : R.copyFailedDesk}</p>}
      {d.canCopy && d.factsList && <p className={css.lead}>{D.factsLead(d.factsList)}</p>}
      {d.wordsNotKept && <p className={css.lead}>{D.factPolicyNotKept}</p>}
      {!d.youAnswer && <p className={css.lead}>{D.onlyAnswerer(d.answererName, d.openedEmailedAt ? day(d.openedEmailedAt) : null, team)}</p>}
      {d.canCopy && !inquiry && <p className={css.lead}>{D.noRefund(team)}</p>}
    </section>
  );
}
