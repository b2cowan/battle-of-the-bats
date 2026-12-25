'use client';
/**
 * A PAYMENT REQUEST, AND THE QUESTIONS BEFORE MONEY MOVES (Club Tier Stage 3a, specimen 4 — Asks 1, 3
 * and 5b; C07, C15, S3A-03, J4-014).
 *
 *   the request — the coach's own words; the direction in the coach's words (To club / From club);
 *                 how the coach FILED it (new money or money back — read, never changed by the club,
 *                 D1); the budget item it hits in the team's plan; who asked and when; how they'd like
 *                 it. Decline · Approve (lime). A waiting request that holds up the team's end-of-season
 *                 payout says so in a red-edged notice — the one thing only the club can unblock.
 *   approve     — asks for the day, how and the reference, and names the line and the coach's side.
 *                 A To-club request reads "Confirm $180.00 received".
 *   decline     — keeps its required reason (the coach reads it).
 *   reverse     — quiet, at the foot of an approved request, with a reason; NOT red (a correction:
 *                 both lines stay, marked void).
 * On a phone the request opens full-screen (a form covers the nav), its answers docked at its foot.
 */
import { useState } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import KitDialog from '../KitDialog';
import { Callout, RepChip, RowAction, repKit } from '../RepKit';
import { REQUEST_TRADE_WORDS as RT, requestForWords, type RequestTrade } from '@/lib/club-schedule-trade-words';
import { REQUEST_DIRECTION_WORD, UNLINKED_APPROVAL, lockedRecordWords, methodWord, requestStatusWord } from '@/lib/club-money-words';
import fy from './FiscalYear.module.css';
import { clubMoneyInWord, requestMethodLabel } from '@/lib/coach-club-money';
import { formatShortWeekdayDate, orgDayKey, tournamentToday } from '@/lib/timezone';
import { HAND_BACK_WORDS as HB, shortDay } from '@/lib/club-hand-back-words';
import { requestIsSettled } from '@/lib/club-money-figures';
import { DUES_PAYMENT_METHODS, type DuesPaymentMethod } from '@/lib/types';
import type { TeamPicks } from '@/lib/team-order';
import {
  DayField, Facts, FormError, MethodField, Quote, ReasonQuestion, TextField, day, isStale, jsonInit, money, moneyFetch, moneyKit, moneyMove, refusalText,
} from './MoneyKit';
import { possessive } from '@/lib/utils';

export interface RequestRow {
  id: string; teamId: string; teamName: string;
  requestType: 'payment_to_org' | 'charge_to_org';
  amount: number; description: string; paymentMethod: string | null; notes: string | null;
  status: 'pending' | 'approved' | 'denied' | 'reversed' | string;
  denialReason: string | null;
  moneyInMeaning: 'funding' | 'reimbursement' | null;
  budgetCategoryName: string | null; budgetItemName: string | null;
  createdAt: string; reviewedAt: string | null;
  paidOn: string | null; paidMethod: string | null; paidReference: string | null;
  reversedAt: string | null; reversedReason: string | null;
  askedBy: string | null; decidedBy: string | null; reversedByName: string | null;
  waitingDays: number | null; holdingPayout: boolean;
  /** An approval whose lines sit in a CLOSED fiscal year (Stage 3c, Ask 8d): Reverse is absent; this says why. */
  lockedIn?: { yearName: string; reopen: string | null } | null;
  /** The hand-back ask it carries (Stage 11d): a waiting one is answered in the Answer window, never here. */
  handBack?: { id: string; state: string; scheduleName: string; count: number; first: string | null; last: string | null; weekday: number | null; closedAt: string | null } | null;
  /** The hand-back or the schedule send that raised it (Stage 11d) — a reversal leaves the club owing it again. */
  clubHandBackId?: string | null; clubScheduleSendId?: string | null;
  /** The coach give or uneven trade that raised it (Club schedules Stage 5, Session 5D): its title, For and Agreed by. */
  trade?: RequestTrade | null;
}

/** The Payment requests read (`GET /api/admin/accounting/payment-requests`) — Payment requests' list, and a team's account's
 *  requests (`?teamId=`), whose rows its request flow opens over the account. */
export interface RequestsRead {
  asOf: string;
  canMove?: boolean;
  waiting: { count: number; total: number; holdingPayout: number; requests: RequestRow[] };
  decided: { count: number; requests: RequestRow[] };
  /** The Team filter's choices in the club's one order (Team Structure Stage 3b); null when that read failed. */
  teams?: TeamPicks | null;
}

export const toClub = (r: Pick<RequestRow, 'requestType'>) => r.requestType === 'payment_to_org';

/** "New money" / "Money back" / null (a To-club request), or "—" filed before mig 271 asked. */
export function filedAs(r: RequestRow): { word: string | null; legacy: boolean } {
  if (toClub(r)) return { word: null, legacy: false };
  if (!r.moneyInMeaning) return { word: null, legacy: true };
  return { word: clubMoneyInWord(r), legacy: false };
}

/** The decided request's line: "Approved Sep 5 by Priya Nair · E-transfer" / "Declined Sep 2 · “…”". */
export function decisionLine(r: RequestRow): string | null {
  if (r.status === 'approved') {
    return [`Approved ${day(r.paidOn ?? r.reviewedAt)}${r.decidedBy ? ` by ${r.decidedBy}` : ''}`, methodWord(r.paidMethod)].filter(Boolean).join(' · ');
  }
  if (r.status === 'denied') return `Declined ${day(r.reviewedAt)}${r.denialReason ? ` · “${r.denialReason}”` : ''}`;
  if (r.status === 'reversed') return `Reversed ${day(r.reversedAt)}${r.reversedReason ? ` · “${r.reversedReason}”` : ''}`;
  // Stage 11d: a hand-back the club accepted (it still pays), and one settled whole by a credit.
  if (r.status === 'accepted') return HB.acceptedToPay(orgDayKey(r.reviewedAt ?? r.createdAt));
  if (r.status === 'credited') return HB.statusCredited(orgDayKey(r.reviewedAt ?? r.createdAt));
  return null;
}

/** A hand-back's request names its schedule and the Sundays it asks about ("Winter dome · Sundays · Sun, Mar 7 – Mar 28"). */
export function handBackLine(r: RequestRow): string | null {
  const h = r.handBack;
  if (!h) return null;
  const range = h.first ? `${formatShortWeekdayDate(h.first)}${h.last && h.last !== h.first ? ` – ${shortDay(h.last)}` : ''}` : null;
  return [h.scheduleName, range].filter(Boolean).join(' · ');
}

export function StateChip({ r }: { r: RequestRow }) {
  if (requestIsSettled(r.status)) return <RepChip tone="good">{requestStatusWord(r.status)}</RepChip>;
  if (r.status === 'pending') return null;
  return <RepChip>{requestStatusWord(r.status)}</RepChip>;
}

export function RequestWindow({ r, canMove, onAsk, onClose }: {
  r: RequestRow; canMove: boolean;
  onAsk: (kind: 'approve' | 'decline' | 'reverse') => void;
  onClose: () => void;
}) {
  const out = toClub(r);
  const filed = filedAs(r);
  const waiting = r.status === 'pending';
  const eyebrow = waiting
    ? `Payment request · waiting ${r.waitingDays === 0 ? 'since today' : `${r.waitingDays} ${r.waitingDays === 1 ? 'day' : 'days'}`}`
    : `Payment request · ${requestStatusWord(r.status).toLowerCase()}`;
  // Stage 5, Session 5D (drawing tab 7): a give's or uneven trade's request — the coach asked for nothing; the club owes it,
  // and the title says what has happened to it since.
  const trade = !out ? r.trade ?? null : null;
  const title = (trade ? RT.title(r.teamName, money(r.amount), r.status) : null)
    ?? (out ? `${r.teamName} pays the club ${money(r.amount)}` : `${r.teamName} asks the club for ${money(r.amount)}`);
  const budget = [r.budgetCategoryName, r.budgetItemName].filter(Boolean).join(' › ');
  const decided = decisionLine(r);
  return (
    // 640, the width Approve / Confirm received opens at in its place: one flow keeps one width (One Window, owner
    // 2026-10-19). Decline and Reverse are questions, which keep the question window's own width.
    <KitDialog
      kind="form"
      size="medium"
      eyebrow={eyebrow}
      title={title}
      onClose={onClose}
      footerStart={canMove && r.status === 'approved' && !r.lockedIn
        ? <RowAction quiet onClick={() => onAsk('reverse')}>Reverse this approval</RowAction>
        : undefined}
      footer={canMove && waiting ? (
        <>
          <button type="button" className="btn btn-outline" onClick={() => onAsk('decline')}>Decline</button>
          <button type="button" className="btn btn-lime" onClick={() => onAsk('approve')}>{out ? `Confirm ${money(r.amount)} received` : 'Approve'}</button>
        </>
      ) : canMove && r.status === 'accepted' ? (
        // Stage 11d (D6): the club already accepted — it records paying, never approves again.
        <button type="button" className="btn btn-lime" onClick={() => onAsk('approve')}>{HB.recordPayingButton(Math.round(r.amount * 100))}</button>
      ) : <button type="button" className="btn btn-outline" onClick={onClose}>Close</button>}
    >
      {waiting && r.holdingPayout && (
        <Callout tone="bad" role="note" icon={<AlertTriangle size={16} aria-hidden />}>
          {/* One paragraph at one size, as drawn: the bold sentence, a space, the reason (/design 2026-10-01). */}
          <b>This is holding up {possessive(r.teamName)} end-of-season payout.</b>{' '}
          {r.askedBy ?? 'The coach'} can’t pay families their share while a request to the club is unanswered.
        </Callout>
      )}
      {/* The coach's own words — only when they wrote some; the request's name is already "For" below. */}
      {r.notes?.trim() && <Quote>{r.notes.trim()}</Quote>}
      <Facts rows={[
        ['Direction', out ? `${REQUEST_DIRECTION_WORD.payment_to_org} — ${r.teamName} pays the club` : `${REQUEST_DIRECTION_WORD.charge_to_org} — the club pays ${r.teamName}`],
        trade
          ? ['For', <>{requestForWords(trade.kind, trade.otherTeam, trade.days.length > 1)}{RT.forDetail(trade) && <span className={repKit.cellSub}>{RT.forDetail(trade)}</span>}</>]
          : ['For', r.description],
        handBackLine(r) ? [HB.factSundays(r.handBack?.weekday ?? null), handBackLine(r)!] : null,
        // A trade's request was filed by the step, not by a coach answering the question.
        !out && !trade ? ['Filed by the coach as', filed.legacy ? '— (filed before we asked)' : filed.word === 'New money' ? 'New money for the season' : 'Money back for a cost'] : null,
        budget ? ['In the team’s budget', budget] : null,
        trade
          ? [RT.agreedLabel, <>{RT.agreedBy(trade)}<span className={repKit.cellSub}>{RT.agreedDetail(trade)}</span></>]
          : ['Asked by', <>{r.askedBy ?? 'A coach'}<span className={repKit.cellSub}>{day(r.createdAt)}</span></>],
        // What the coach answered, by direction (13d-9); a request filed under the old question reads "(as filed)".
        r.paymentMethod ? [requestMethodLabel(r, 'club'), methodWord(r.paymentMethod) ?? r.paymentMethod] : null,
        decided ? ['Decided', decided] : null,
        r.status === 'approved' && r.paidReference ? ['Reference', r.paidReference] : null,
      ]} />
      {!out && waiting && filed.word === 'New money' && (
        <p className={moneyKit.who}>New money adds to what {possessive(r.teamName)} season has. Money back would instead repay a cost the team already spent.</p>
      )}
      {canMove && r.status === 'approved' && r.lockedIn && (
        <p className={fy.lockedNote}>
          <Lock size={13} aria-hidden className={fy.lockedNoteIcon} />
          <span>{lockedRecordWords('reverse', r.lockedIn.yearName, r.lockedIn.reopen)}</span>
        </p>
      )}
    </KitDialog>
  );
}

const methodOf = (v: string | null): DuesPaymentMethod | '' =>
  v && (DUES_PAYMENT_METHODS as readonly string[]).includes(v) ? v as DuesPaymentMethod : '';

/** Approve (From club) / Confirm received (To club): the decision and both ledger lines in ONE step. */
export function ApproveWindow({ r, q, onClose, onDone }: {
  r: RequestRow; q: string; onClose: () => void; onDone: (text: string | null, keepOpen?: boolean) => void;
}) {
  const out = toClub(r);
  const today = tournamentToday();
  const [on, setOn] = useState(today);
  const [method, setMethod] = useState<DuesPaymentMethod | ''>(methodOf(r.paymentMethod));
  const [reference, setReference] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const amount = money(r.amount);
  // Stage 11d (D6): an ACCEPTED request (a hand-back, or time the club moved off a team that had paid) is paid here,
  // titled for what is left to do — the club already accepted, so it records paying rather than approving again.
  const paying = r.status === 'accepted';

  async function go() {
    if (busy) return;
    if (!on) { setError(out ? 'Give the day it came.' : 'Give the day it was paid.'); return; }
    if (!method) { setError(out ? 'Choose how it came.' : 'Choose how it was paid.'); return; }
    setBusy(true); setError('');
    try {
      const res = await moneyFetch(`/api/admin/accounting/payment-requests/${r.id}?${q}`,
        jsonInit('PATCH', { action: 'approve', paidOn: on, method, reference: reference.trim() || null }));
      if (!res.ok) {
        setError(refusalText(res.data, 'The request couldn’t be approved. Please try again.'));
        if (isStale(res.status, res.data)) onDone(null, true);
        return;
      }
      onDone(out
        ? `${amount} from ${r.teamName} is recorded.${r.holdingPayout ? ` ${possessive(r.teamName)} coach can now pay families.` : ''} Their coaches are told.`
        : paying ? HB.recordedPaying(r.teamName, Math.round(r.amount * 100))
        : `${possessive(r.teamName)} request is approved and ${amount} is recorded. Their coaches are told.`);
    } catch {
      setError('The request couldn’t be approved. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <KitDialog
      kind="form"
      size="medium"
      // dot-join-ok: the window's eyebrow: the team and its request (two items)
      eyebrow={paying ? HB.recordPayingEyebrow(orgDayKey(r.reviewedAt ?? r.createdAt)) : `${r.teamName} · ${r.description}`}
      title={out ? `Confirm ${amount} received from ${r.teamName}?` : paying ? HB.recordPayingTitle(r.teamName, Math.round(r.amount * 100)) : `Approve and pay ${r.teamName} ${amount}?`}
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>Cancel</button>
          <button type="button" className="btn btn-lime" onClick={() => void go()} disabled={busy}>
            {busy ? 'Recording…' : out ? `Confirm ${amount} received` : paying ? HB.recordPayingButton(Math.round(r.amount * 100)) : `Approve and record ${amount}`}
          </button>
        </>
      }
    >
      <FormError>{error}</FormError>
      <div className={moneyKit.pair}>
        <DayField id="ap-on" label={out ? 'Received on' : 'Paid on'} value={on} onChange={setOn} max={today} />
        <MethodField id="ap-how" label={out ? 'How it came' : 'How it was paid'} value={method} onChange={setMethod} />
      </div>
      <TextField id="ap-ref" label="Reference" value={reference} onChange={setReference} maxLength={100} placeholder="E-transfer or cheque reference" />
      <Facts rows={[
        // The Record paying window reads what it pays for first (specimen 5); the rest of the built window is unchanged (D6).
        ...(paying ? [['For', `${r.description}${r.handBack ? ` · ${r.handBack.scheduleName}` : ''}`] as [string, string]] : []),
        ['General ledger', `${amount} ${out ? 'in' : 'out'}`],
        ['The line reads', out ? `From ${r.teamName} · ${r.description}` : `Paid to ${r.teamName} · ${r.description}`],
        [`${possessive(r.teamName)} coaches`, out
          ? (r.holdingPayout ? 'See it confirmed, are told, and can pay families' : 'See it confirmed, and are told')
          : paying ? 'See it paid, and are told' : 'See it approved, and are told'],
      ]} />
    </KitDialog>
  );
}

/** Decline — the coach reads the reason; no ledger line. */
export function DeclineWindow({ r, q, onClose, onDone }: {
  r: RequestRow; q: string; onClose: () => void; onDone: (text: string | null, keepOpen?: boolean) => void;
}) {
  return (
    <ReasonQuestion
      eyebrow={`${r.teamName} · ${r.description}`}
      title={`Decline ${possessive(r.teamName)} ${money(r.amount)} request?`}
      placeholder="For example: not in this year’s budget"
      hint="The coach reads this."
      missing="Say why — the coach reads it."
      keepLabel="Keep it waiting"
      confirmLabel="Decline"
      busyLabel="Declining…"
      failText="The request couldn’t be declined."
      submit={reason => moneyMove(`/api/admin/accounting/payment-requests/${r.id}?${q}`, jsonInit('PATCH', { action: 'decline', reason }), {
        fallback: 'The request couldn’t be declined. Please try again.',
        done: `${possessive(r.teamName)} request is declined. Their coaches are told why.`,
      })}
      onClose={onClose}
      onDone={onDone}
    />
  );
}

/** Reverse an approval — both lines voided, kept, with a reason; not red (Ask 3). */
export function ReverseWindow({ r, q, onClose, onDone }: {
  r: RequestRow; q: string; onClose: () => void; onDone: (text: string | null, keepOpen?: boolean) => void;
}) {
  // A hand-back's or a send's request (Stage 11d): taking back Record paying leaves the club owing it — it goes back to
  // Accepted · to pay, never Reversed (/review 2026-10-13).
  const owedAgain = !!(r.clubHandBackId || r.clubScheduleSendId);
  return (
    <ReasonQuestion
      eyebrow={`${r.teamName} · approved ${day(r.paidOn ?? r.reviewedAt)}`}
      title="Reverse this approval?"
      lead={owedAgain
        ? <>The {money(r.amount)} line on the General ledger is voided: it stays, marked void, with your reason. The club still owes {r.teamName} the money, so the request goes back to Accepted · to pay, and {possessive(r.teamName)} coaches are told.</>
        : <>The {money(r.amount)} line on the General ledger is voided: it stays, marked void, with your reason. The request reads Reversed, and {possessive(r.teamName)} coaches see it and are told.</>}
      placeholder="For example: approved against the wrong team"
      hint={owedAgain ? 'Reversing corrects the books. Record paying it again when the money goes out.' : 'Reversing corrects the books. If money really went out, getting it back is between the club and the team.'}
      missing="Say why the approval is being reversed."
      confirmLabel="Reverse the approval"
      busyLabel="Reversing…"
      failText="The approval couldn’t be reversed."
      submit={reason => moneyMove(`/api/admin/accounting/payment-requests/${r.id}?${q}`, jsonInit('PATCH', { action: 'reverse', reason }), {
        fallback: 'The approval couldn’t be reversed. Please try again.',
        done: owedAgain
          ? `The payment is taken back. The club still owes ${r.teamName} ${money(r.amount)}, and their coaches are told why.`
          : `The approval is reversed. ${possessive(r.teamName)} coaches see it and are told why.`,
        codeWords: { unlinked: UNLINKED_APPROVAL },
      })}
      onClose={onClose}
      onDone={onDone}
    />
  );
}
