'use client';
/**
 * A TEAM'S BILL FOR EVENT TICKETS — THE CLUB'S WINDOWS (Board Ready Stage 5 Part 5 Session 3, part 2a; drawing
 * BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html tabs 1 and 2; asks 68, 69, 70, 75).
 *
 *   the bill       — opened from a Coming due row (ask 68): the three figures that add up (Billed, Collected, Outstanding) with one
 *                    line under Outstanding, the bill's lines and the tax inside, when it is due, what the team said, and the doors:
 *                    Confirm received (Record received when the team never said it sent it), See the bill, Open the event.
 *   receive        — opened over the bill, or straight from Who's coming's Teams view: the day, how, the reference, the whole bill
 *                    only (ask 69), and what it writes and where, the team's book included, filed or not (ask 70).
 *   undo           — a question: every entry voided and kept, the bill owed again.
 *
 * ⚠ Never shown for a team: a hold or "held until" day, and the names on the list (Open the event, then the team's row, shows them).
 * No notice goes to anyone in part 2 (ask 75): Coming due's Sent band tells the club, the Club tab tells the team.
 */
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';
import KitDialog, { DialogCancel } from '../KitDialog';
import MoneySummaryBand from '@/components/coaches/MoneySummaryBand';
import { RecordFacts } from '@/components/coaches/kit/Ledger';
import { RowAction } from '../RepKit';
import { DayField, FormError, MethodField, TextField, moneyKit } from '../money/MoneyKit';
import { jsonInit, moneyFetch, refusalText } from '@/lib/money-fetch';
import { money, ratePct } from '@/lib/club-event-price';
import { formatShortWeekdayDate, formatStoredDate, orgDayKey, parseDateOnlyParts, tournamentToday } from '@/lib/timezone';
import { paymentMethodInSentence, type DuesPaymentMethod } from '@/lib/types';
import { daysLateWords } from '@/lib/club-money-words';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import { PAY_METHODS } from '@/lib/club-event-paid-words';
import type { TeamBill } from '@/lib/club-event-team-bill-server';
import css from './TeamBillWindows.module.css';

const C = TEAM_BILL_WORDS.club;
/** A team's event money never comes by card here (that is Stripe's, and a team pays the club by hand). */
const BILL_METHODS: readonly DuesPaymentMethod[] = PAY_METHODS;

const api = (slug: string, id: string, extra = '') => `/api/admin/accounting/event-bills/${id}?orgSlug=${encodeURIComponent(slug)}${extra}`;
/** "Fri, Jun 11, 2027": a bill is a dated document, so its days carry the year. */
const longDay = (d: string) => { const p = parseDateOnlyParts(d); return p ? `${formatShortWeekdayDate(d)}, ${p.y}` : d; };
const shortDay = (d: string) => formatStoredDate(d, { withYear: false });
/** The club's ledger line, as mig 629 writes it: "Year-end banquet, Jun 26, 2027, U13 Ospreys". */
const lineReads = (b: TeamBill) => `${b.eventName}, ${formatStoredDate(b.eventDay)}, ${b.teamName}`;
const howWords = (how: string | null, method: string | null) => (how ? (method ? paymentMethodInSentence(how) : how) : null);

/** The bill's lines, its total and the tax inside it: a small table, the same rows the document prints. */
export function TeamBillLines({ bill }: { bill: TeamBill }) {
  return (
    <table className={css.lines}>
      <tbody>
        {bill.lines.map(l => (
          <tr key={l.kind}>
            <td>{C.line[l.kind]}</td>
            <td>{C.times(l.count, money(l.eachCents))}</td>
            <td>{money(l.amountCents)}</td>
          </tr>
        ))}
        <tr className={css.total}><td>{C.total}</td><td /><td>{money(bill.totalCents)}</td></tr>
        {bill.taxName && bill.taxRateBp != null && bill.taxCents > 0 && (
          <tr className={css.tax}><td>{C.includes(bill.taxName, ratePct(bill.taxRateBp))}</td><td /><td>{money(bill.taxCents)}</td></tr>
        )}
      </tbody>
    </table>
  );
}

/**
 * The whole flow from one door: the bill window, with Confirm received and Undo over it. `start` 'receive' opens Confirm received
 * straight away (the Teams view's row action), and closing it closes the flow.
 */
type BillRead = { bill: TeamBill; daysLate: number; canMove: boolean; opensEvents: boolean };

export function TeamBillFlow({ slug, clubName, paymentId, start = 'bill', onClose, onChanged }: {
  slug: string; clubName: string; paymentId: string; start?: 'bill' | 'receive';
  onClose: () => void;
  /** A confirm or an undo landed: the list behind re-reads. */
  onChanged: () => void;
}) {
  /** The bill and what this member may do with it, as one answer (the route works the days late with Coming due's rule). */
  const [read, setRead] = useState<BillRead | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [step, setStep] = useState<'bill' | 'receive' | 'undo'>(start);
  const [said, setSaid] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await moneyFetch<BillRead>(api(slug, paymentId));
      if (!r.ok) { setLoadError(refusalText(r.data, C.gone)); return; }
      setRead(r.data); setLoadError(null);
    } catch {
      setLoadError(C.failed);
    }
  }, [slug, paymentId]);
  useEffect(() => { void load(); }, [load]);

  const landed = (text: string) => {
    setSaid(text);
    onChanged();
    void load();
    if (start === 'receive') onClose(); else setStep('bill');
  };

  if (!read) {
    return (
      <KitDialog kind="form" size="medium" title={C.title} onClose={onClose}>
        {loadError ? <FormError>{loadError}</FormError> : <p className={moneyKit.lead1} aria-busy>…</p>}
      </KitDialog>
    );
  }
  const { bill, canMove } = read;
  if (step === 'receive' && canMove && !bill.received) {
    return <TeamReceiveWindow slug={slug} bill={bill} raised={start === 'bill'}
      onClose={() => (start === 'receive' ? onClose() : setStep('bill'))} onDone={landed} onStale={() => void load()} />;
  }
  if (step === 'undo' && canMove && bill.received) {
    return <TeamUndoQuestion slug={slug} clubName={clubName} bill={bill} onClose={() => setStep('bill')} onDone={landed} />;
  }
  return <TeamBillWindow slug={slug} bill={bill} daysLate={read.daysLate} canMove={canMove} opensEvents={read.opensEvents} said={said} onClose={onClose}
    onReceive={() => setStep('receive')} onUndo={() => setStep('undo')} />;
}

/** The bill, the club's side (tab 1). */
function TeamBillWindow({ slug, bill: b, daysLate: late, canMove, opensEvents, said, onClose, onReceive, onUndo }: {
  slug: string; bill: TeamBill; daysLate: number; canMove: boolean; opensEvents: boolean; said: string | null;
  onClose: () => void; onReceive: () => void; onUndo: () => void;
}) {
  const collected = b.received ? b.totalCents : 0;
  const outstanding = b.totalCents - collected;
  const owedLine = b.received ? null
    : b.sent ? C.sentLine
    : late > 0 ? <span className={moneyKit.owedLate}><AlertTriangle size={11} aria-hidden />{`${shortDay(b.dueOn)} · ${daysLateWords(late)}`}</span>
    : null;
  return (
    <KitDialog kind="form" size="medium" eyebrow={C.eyebrow(b.eventName, b.teamName)} title={C.title} onClose={onClose}
      status={said ?? undefined}
      footer={(
        <>
          <a className="btn btn-outline" href={api(slug, b.id, '&doc=1')} target="_blank" rel="noopener">{b.received ? C.seeReceipt : C.seeBill}</a>
          {b.eventId && opensEvents && <Link className="btn btn-outline" href={`/${slug}/admin/events/${b.eventId}`}>{C.openEvent}</Link>}
          {canMove && !b.received && (
            <button type="button" className="btn btn-lime" onClick={onReceive}>{b.sent ? C.confirm : C.record}</button>
          )}
        </>
      )}>
      <p className={css.sub}>{C.sub(b.ref, b.billedBy, shortDay(orgDayKey(b.billedOn)))}</p>
      <div className={moneyKit.windowBand}>
        <MoneySummaryBand
          ariaLabel={C.title}
          tiles={[
            { key: 'billed', label: C.billed, figure: money(b.totalCents) },
            { key: 'collected', label: C.collected, figure: money(collected) },
            { key: 'outstanding', label: C.outstanding, figure: money(outstanding), caption: owedLine ?? undefined },
          ]}
        />
      </div>
      <TeamBillLines bill={b} />
      <RecordFacts rows={[
        [C.due, longDay(b.dueOn)],
        !b.received && b.sent && [C.teamSaysPaid, C.teamSaysPaidLine(longDay(b.sent.on), howWords(b.sent.how, b.sent.method), b.sent.byName)],
        b.received && [C.received, C.receivedLine(longDay(b.received.on), howWords(b.received.how, b.received.method), b.received.byName)],
      ]} />
      {canMove && b.received && (
        <p className={moneyKit.quietDoor}>
          <RowAction quiet onClick={onUndo}>{C.undo}</RowAction>
        </p>
      )}
    </KitDialog>
  );
}

/** Confirm received (or Record received) for a team's bill (tab 2): the whole bill, what it writes and where. */
export function TeamReceiveWindow({ slug, bill: b, raised = false, onClose, onDone, onStale }: {
  slug: string; bill: TeamBill; raised?: boolean;
  onClose: () => void; onDone: (text: string) => void; onStale?: () => void;
}) {
  const R = C.receive;
  const today = tournamentToday();
  const sent = b.sent;
  const [on, setOn] = useState(sent?.on && sent.on <= today ? sent.on : today);
  const [method, setMethod] = useState<DuesPaymentMethod | ''>(
    sent?.method && (BILL_METHODS as readonly string[]).includes(sent.method) ? sent.method as DuesPaymentMethod : '');
  const [reference, setReference] = useState(sent?.reference ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = money(b.totalCents);
  const verb = sent ? 'Confirm' : 'Record';

  async function go() {
    if (busy) return;
    if (!on || on > today) { setError(R.chooseDay); return; }
    if (!method) { setError(R.chooseHow); return; }
    setBusy(true); setError(null);
    try {
      const r = await moneyFetch(api(slug, b.id), jsonInit('POST', { act: 'received', on, method, reference: reference.trim() || null }));
      if (!r.ok) {
        setError(refusalText(r.data, C.failed));
        if (r.status === 409) onStale?.();
        return;
      }
      onDone(R.done(amount, b.teamName));
    } catch {
      setError(C.failed);
    } finally {
      setBusy(false);
    }
  }

  const net = b.totalCents - b.taxCents;
  return (
    <KitDialog kind="form" size="medium" raised={raised} eyebrow={C.eyebrow(b.eventName, b.teamName)} title={R.title(verb, amount)}
      onClose={onClose} busy={busy}
      footer={(
        <>
          <DialogCancel>{R.cancel}</DialogCancel>
          <button type="button" className="btn btn-lime" disabled={busy} onClick={() => void go()}>{busy ? R.busy : R.title(verb, amount)}</button>
        </>
      )}>
      {sent && <p className={moneyKit.lead1}>{R.lead(sent.byName, b.teamName, amount, longDay(sent.on), howWords(sent.how, sent.method))}</p>}
      <FormError>{error}</FormError>
      <div className={moneyKit.pair}>
        <DayField id="tb-on" label={R.on} value={on} onChange={setOn} max={today} />
        <MethodField id="tb-how" label={R.how} value={method} onChange={setMethod} methods={BILL_METHODS} />
      </div>
      <TextField id="tb-ref" label={R.reference} value={reference} onChange={setReference} maxLength={60} hint={R.referenceHint(b.teamName)} />
      <p className={css.whole}>{R.whole(amount)}</p>
      <RecordFacts rows={[
        net > 0 && [R.tickets, R.in(money(net))],
        b.taxCents > 0 && [R.tax, R.in(money(b.taxCents))],
        [R.lineReads, lineReads(b)],
        !!b.teamId && [R.teamBooks(b.teamName), R.teamBooksLine(amount)],
        [R.theBill, R.becomes],
        !!b.teamId && [R.coaches(b.teamName), R.coachesSee],
      ]} />
    </KitDialog>
  );
}

/** Undo Confirm received (tab 2): every entry voided and kept, the bill owed again. */
function TeamUndoQuestion({ slug, clubName, bill: b, onClose, onDone }: {
  slug: string; clubName: string; bill: TeamBill; onClose: () => void; onDone: (text: string) => void;
}) {
  const U = C.undoAsk;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const clubLines = (b.totalCents - b.taxCents > 0 ? 1 : 0) + (b.taxCents > 0 ? 1 : 0);
  async function go() {
    if (busy) return;
    setBusy(true); setError(null);
    try {
      const r = await moneyFetch(api(slug, b.id), jsonInit('POST', { act: 'undo_received' }));
      if (!r.ok) { setError(refusalText(r.data, C.failed)); return; }
      onDone(U.done);
    } catch {
      setError(C.failed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <KitDialog kind="question" busy={busy} onClose={onClose} title={U.title}
      footer={(
        <>
          <DialogCancel>{U.keep}</DialogCancel>
          <button type="button" className="btn btn-danger" disabled={busy} onClick={() => void go()}>{U.go}</button>
        </>
      )}>
      <p className={moneyKit.lead1}>{U.body(clubName, clubLines, b.teamName)}</p>
      <FormError>{error}</FormError>
    </KitDialog>
  );
}
