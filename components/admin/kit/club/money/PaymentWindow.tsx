'use client';
/**
 * THE PAYMENT WINDOW (Online payments, one standard, Stage 4 Session B, B4; drawing tab 3, ruled 2026-12-14). One online
 * payment, read only: its facts, the payouts it and its refunds went out in (each a door to that payout), and every line it
 * wrote in the club's books (each a door to the Ledger at that line). ⚖ NO REFUND DOOR, FOR ANYONE (owner ruling: the
 * treasurer never refunds, who refunds follows the program) — the foot says where refunds are made, and "Open the team" shows
 * only to someone who can open that record. A disputed payment carries the shared dispute block, read only (Answer in Stripe
 * stays the person's who set up payouts). Opened from a Payments row and from a line of an opened payout.
 */
import { useCallback, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import KitDialog from '../KitDialog';
import DisputeBlock, { disputeShows } from '../DisputeBlock';
import LoadingState from '@/components/shared/LoadingState';
import { LoadFailed, RepChip, repKit, useDeferredLoad, useLatestRead } from '../RepKit';
import { Facts, money, signed } from './MoneyKit';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { formatStoredDate, orgDayKey } from '@/lib/timezone';
import { ONLINE_PAYMENTS_WORDS as W, paidAtLabel } from '@/lib/online-payment-words';
import { STATUS_TONE, type BooksEmpty, type OnlinePaymentRow } from '@/lib/online-payments-list-shape';
import type { DisputeRecord } from '@/lib/online-payment-dispute';
import type { PaymentPayoutLine } from '@/lib/online-payments-payouts';
import s from './OnlinePayments.module.css';

interface WindowRead {
  row: OnlinePaymentRow;
  paidAt: string | null;
  clearingAt: string | null;
  refunds: { amount: number; at: string; name: string | null; status: 'pending' | 'succeeded' | 'failed'; bank: boolean; auto: boolean }[];
  door: { href: string; word: keyof typeof W.window.door } | null;
  dispute: DisputeRecord | null;
  disputeTeam: boolean;
  books: {
    lines: { id: string; date: string; line: string; bookName: string; moneyIn: number | null; moneyOut: number | null; href: string }[];
    empty: BooksEmpty | null;
  };
}

/** A record's day, with its year (a record carries the year). */
const FEE_PAYER: Record<OnlinePaymentRow['program'], keyof typeof W.window.feeBy> = {
  tournaments: 'team', house_league: 'family', events: 'family', camps: 'family', sponsorships: 'sponsor',
};

/** The door to one payout in the Payouts view: its arrival day on screen, the payout opened. */
export function payoutHref(orgSlug: string, l: Pick<PaymentPayoutLine, 'payoutId' | 'sent' | 'arrives'>): string {
  const day = l.arrives ?? orgDayKey(l.sent);
  return `/${orgSlug}/admin/accounting/payouts?view=payouts&from=${day}&to=${day}&payout=${encodeURIComponent(l.payoutId)}`;
}

export default function PaymentWindow({ orgSlug, paymentId, onClose }: { orgSlug: string; paymentId: string; onClose: () => void }) {
  const isPhone = useIsPhone();
  const [read, setRead] = useState<WindowRead | null>(null);
  const [failed, setFailed] = useState(false);
  const base = `/api/admin/accounting/online-payments/${encodeURIComponent(paymentId)}`;
  const q = `orgSlug=${encodeURIComponent(orgSlug)}`;

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    setFailed(false);
    setRead(null);
    const res = await fetch(`${base}?${q}`, { credentials: 'same-origin' }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (!current()) return;
    if (!data) { setFailed(true); return; }
    setRead(data as WindowRead);
  }, [base, q, beginRead]);
  useDeferredLoad(true, load);

  const r = read?.row;
  return (
    <KitDialog
      kind="form"
      size="wide"
      eyebrow={r ? W.window.eyebrow(r.receiptNo) : undefined}
      title={r ? r.payer : W.loading}
      onClose={onClose}
      footerStart={r ? <span className={s.say}>{W.window.footnote[r.program]}</span> : undefined}
      footer={<button type="button" className="btn btn-outline" onClick={onClose}>{W.window.close}</button>}
    >
      {failed ? <LoadFailed title={W.error} onRetry={() => void load()} />
        : !read || !r ? <LoadingState label={W.loading} />
        : (
          <>
            <Facts rows={facts(read, r)} />
            {disputeShows(read.dispute) && (
              <div className={s.dispute}><DisputeBlock d={read.dispute} orgSlug={orgSlug} team={read.disputeTeam} isPhone={isPhone} /></div>
            )}
            <div className={s.section}>{W.window.payouts.heading}</div>
            {r.state === 'clearing' ? <p className={s.say}>{W.window.payouts.clearing}</p> : <Payouts base={base} q={q} orgSlug={orgSlug} onLeave={onClose} />}
            <div className={`${s.section} ${s.sectionLater}`}>{W.window.books.heading}</div>
            <Books read={read} />
          </>
        )}
    </KitDialog>
  );
}

function facts(read: WindowRead, r: OnlinePaymentRow): [string, ReactNode][] {
  const F = W.window.facts;
  const program = W.program[r.program];
  const door = read.door ? <Link href={read.door.href}>{W.window.door[read.door.word]}</Link> : null;
  const out: [string, ReactNode][] = [
    // dot-join-ok: a quiet caption, two items (the program and its door)
    [F.for, <>{r.forName}<span className={s.sub}>{door ? <>{program} · {door}</> : program}</span></>],
  ];
  if (r.state === 'clearing') out.push([F.startedOn, <>{read.clearingAt ? paidAtLabel(read.clearingAt) : formatStoredDate(r.day)}<span className={s.sub}>{W.window.clearingCaption}</span></>]);
  else out.push([F.paidOn, read.paidAt ? paidAtLabel(read.paidAt) : formatStoredDate(r.day)]);
  out.push([F.how, W.how[r.rail]], [F.amount, money(r.amount)]);
  if (r.fee > 0) out.push([F.fee, <>{money(r.fee)}<span className={s.sub}>{W.window.feeBy[r.feePayer === 'club' ? 'club' : FEE_PAYER[r.program]]}</span></>]);
  if (read.refunds.length) {
    out.push([F.refunded, (
      <span key="refunds" className={s.refundLines}>
        {read.refunds.map((f, i) => (
          <span key={i}>
            {W.window.refundLine(money(f.amount), formatStoredDate(f.at))}
            <span className={s.sub}>{f.status === 'failed' ? W.window.refundFailed(f.bank) : f.auto ? W.window.refundTo(f.bank) : W.window.refundBy(f.name, f.bank, f.status === 'pending')}</span>
          </span>
        ))}
      </span>
    )]);
  }
  out.push([F.status, <RepChip key="chip" tone={STATUS_TONE[r.status]}>{W.status[r.status]}</RepChip>]);
  return out;
}

/** "In payouts": Stripe's own answer, its own read, so a slow Stripe never hides the facts or the books. */
function Payouts({ base, q, orgSlug, onLeave }: { base: string; q: string; orgSlug: string; onLeave: () => void }) {
  const [lines, setLines] = useState<PaymentPayoutLine[] | null>(null);
  const [failed, setFailed] = useState(false);
  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    setFailed(false);
    setLines(null);
    const res = await fetch(`${base}/payouts?${q}`, { credentials: 'same-origin' }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (!current()) return;
    if (!data) { setFailed(true); return; }
    setLines((data as { lines: PaymentPayoutLine[] }).lines);
  }, [base, q, beginRead]);
  useDeferredLoad(true, load);

  const router = useRouter();
  const P = W.window.payouts;
  if (failed) return <LoadFailed title={P.error} onRetry={() => void load()} />;
  if (!lines) return <LoadingState label={W.loading} />;
  if (!lines.length) return <p className={s.say}>{P.none}</p>;
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${s.windowTable}`}>
        <thead>
          <tr>
            <th scope="col">{P.col.sent}</th>
            <th scope="col">{P.col.arrives}</th>
            <th scope="col">{P.col.what}</th>
            <th scope="col" className={repKit.num}>{P.col.amount}</th>
            <th scope="col" className={repKit.go}><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {lines.map(l => (
            <tr key={l.lineId} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; onLeave(); router.push(payoutHref(orgSlug, l)); }}>
              <td>{formatStoredDate(l.sent)}</td>
              <td>{l.payoutStatus === 'failed' ? '—' : formatStoredDate(l.arrives)}</td>
              <td>{l.kind === 'payment' ? P.payment : l.kind === 'refund' ? P.refund : l.what}</td>
              <td className={repKit.num}>{signed(l.amount)}</td>
              <td className={repKit.go}>
                {/* The payout opens on this same page (the Payouts view): the window steps aside for it. */}
                <Link href={payoutHref(orgSlug, l)} onClick={e => { e.stopPropagation(); onLeave(); }} className={s.goLink} aria-label={`Open the payout of ${money(Math.abs(l.amount))}`}>
                  <ChevronRight size={16} aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "In the books": each line the payment wrote, a door to the Ledger at that line; or why there is none. */
function Books({ read }: { read: WindowRead }) {
  const router = useRouter();
  const B = W.window.books;
  if (!read.books.lines.length) return <p className={s.say}>{W.window.books[read.books.empty ?? 'noLines']}</p>;
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${s.windowTable}`}>
        <thead>
          <tr>
            <th scope="col">{B.col.date}</th>
            <th scope="col">{B.col.line}</th>
            <th scope="col">{B.col.book}</th>
            <th scope="col" className={repKit.num}>{B.col.out}</th>
            <th scope="col" className={repKit.num}>{B.col.in}</th>
            <th scope="col" className={repKit.go}><span className="sr-only">Open</span></th>
          </tr>
        </thead>
        <tbody>
          {read.books.lines.map(l => (
            <tr key={l.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(l.href); }}>
              <td>{formatStoredDate(l.date)}</td>
              <td>{l.line}</td>
              <td>{l.bookName}</td>
              <td className={repKit.num}>{l.moneyOut != null ? money(l.moneyOut) : ''}</td>
              <td className={repKit.num}>{l.moneyIn != null ? money(l.moneyIn) : ''}</td>
              <td className={repKit.go}>
                <Link href={l.href} onClick={e => e.stopPropagation()} className={s.goLink} aria-label={`${l.line}, ${formatStoredDate(l.date)}`}>
                  <ChevronRight size={16} aria-hidden />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
