'use client';
/**
 * A CAMP SIGN-UP'S MONEY, IN ITS WINDOW (Board Ready Stage 7 Session 4; not drawn: the shipped sign-up window's rows). The request to
 * withdraw first; what is owed and received; every payment and refund, each with its one press (Undo, Mark refunded); each child's
 * receipt; the refund policy the family read; the bank's dispute. Mark received and Refund are the window's foot. Nothing for a sign-up
 * that never had a price.
 */
import { AlertTriangle } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { CAMP_MONEY_WORDS as MW, campHow } from '@/lib/club-camp-money-words';
import { refundFailureWords } from '@/lib/club-event-refund-words';
import { money } from '@/lib/club-event-price';
import { campStillIn, type CampClubMoney, type CampClubPayment, type CampClubRefundPart } from '@/lib/club-camp-money';
import { isCampEnded } from '@/lib/club-camp-signup';
import DisputeBlock, { disputeShows } from '../DisputeBlock';
import ck from '../ClubKit.module.css';
import { Callout, LoadFailed, PageLoading, RowAction, repKit } from '../RepKit';
import { campReceiptHref, type CampMoneyRead } from './campApi';
import css from './CampSignups.module.css';

const R = MW.record;

function paymentWords(p: CampClubPayment): { what: string; subs: string[] } {
  const subs = [
    ...(p.reference ? [`${MW.receive.reference} ${p.reference}`] : []),
    ...(p.by ? [R.by(p.by)] : []),
    ...(p.feeCents > 0 && p.feePayer ? [R.fee(p.feeCents, p.feePayer)] : []),
    ...(p.state === 'undone' && p.undoneBy ? [R.undone(p.undoneBy)] : []),
    ...(p.state === 'returned' ? [R.returned] : p.state === 'reversed' ? [R.reversed] : []),
  ];
  return { what: p.state === 'clearing' ? R.onItsWay : p.state === 'open' || !p.on ? campHow(p.method) : R.payment(p.on, p.method), subs };
}

function partWords(t: CampClubRefundPart): { what: string; subs: string[] } {
  switch (t.status) {
    case 'succeeded': return { what: t.on ? `${R.refund(t.on)}, ${campHow(t.method)}` : R.refundGoing, subs: [] };
    case 'waiting': return { what: t.disputed ? R.refundWaitsDispute : R.refundWaiting, subs: [] };
    case 'by_hand': return { what: R.refundByHand, subs: t.online ? [R.didntGo(refundFailureWords(t.failure))] : [] };
    default: return { what: t.disputed ? R.refundWaitsDispute : R.refundGoing, subs: [] };
  }
}

export default function CampMoneyBlock({ slug, eventId, read, failed, onRetry, onAnswer, onUndo, onMark }: {
  slug: string; eventId: string; read: CampMoneyRead | null; failed: boolean; onRetry: () => void;
  onAnswer: () => void; onUndo: (p: CampClubPayment) => void; onMark: (t: CampClubRefundPart) => void;
}) {
  const isPhone = useIsPhone();
  if (failed && !read) return <LoadFailed title={R.loadFailed} onRetry={onRetry} />;
  if (!read) return <PageLoading label={R.loading} />;
  const m: CampClubMoney | null = read.money;
  if (!m) return null;
  const words = (id: string) => { const l = m.lines.find(x => x.id === id); return l ? `${l.child} from ${l.session}` : ''; };
  const toGiveBack = m.lines.filter(l => l.giveBackCents > 0);
  // A child who left, one put back in line (Nothing back isn't offered), and one still in whose session now costs less than was paid.
  const giveBacks = [
    { key: 'left', words: R.giveBack, lines: toGiveBack.filter(l => isCampEnded(l.state)) },
    { key: 'waiting', words: R.giveBackWaiting, lines: toGiveBack.filter(l => !isCampEnded(l.state) && !campStillIn(l.state)) },
    { key: 'over', words: R.giveBackOver, lines: toGiveBack.filter(l => campStillIn(l.state)) },
  ].filter(g => g.lines.length > 0);
  const shown = m.payments.filter(p => p.state !== 'open');
  const parts = m.refunds.flatMap(f => f.parts.map((t, i) => ({ t, note: i === 0 ? f.note : null })));
  return (
    <>
      {m.request && (
        <div className={css.notice}><Callout tone="warn" role="status" icon={<AlertTriangle size={16} aria-hidden />}
          action={<button type="button" className="btn btn-outline" onClick={onAnswer}>{R.answer}</button>}>
          <b>{R.askHead(m.request.lines.map(words).filter(Boolean), m.request.askedOn)}</b>
          <span className={repKit.calloutSub}>{R.askBody}</span>
        </Callout></div>
      )}
      {giveBacks.map(g => (
        <div key={g.key} className={css.notice}><Callout tone="warn" role="status" icon={<AlertTriangle size={16} aria-hidden />}>
          {g.words([...new Set(g.lines.map(l => l.child))], g.lines.reduce((n, l) => n + l.giveBackCents, 0))}
        </Callout></div>
      ))}
      <h3 className={css.formSection}>{R.title}</h3>
      <dl className={css.facts}>
        <dt>{R.fees}</dt><dd>{money(m.feesCents)}</dd>
        <dt>{R.received}</dt><dd>{money(m.receivedCents)}</dd>
        {m.clearingCents > 0 && <><dt>{R.onItsWay}</dt><dd>{money(m.clearingCents)}</dd></>}
        <dt>{R.owed}</dt><dd>{money(m.owedCents)}</dd>
      </dl>
      {m.paying && <p className={ck.hint} role="status">{R.paying}</p>}
      {shown.length > 0 && (
        <>
          <h3 className={`${css.formSection} ${css.childSection}`}>{R.payments}</h3>
          <ul className={css.moneyRows}>
            {shown.map(p => {
              const w = paymentWords(p);
              return (
                <li key={p.id}>
                  <span><span className={css.moneyWhat}>{w.what}</span>{w.subs.map(s => <span key={s} className={css.tickSub}>{s}</span>)}</span>
                  <span className={css.moneyFigure}>{money(p.cents)}</span>
                  {p.canUndo && <RowAction quiet onClick={() => onUndo(p)}>{R.undo}</RowAction>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {parts.length > 0 && (
        <>
          <h3 className={`${css.formSection} ${css.childSection}`}>{R.refunds}</h3>
          <ul className={css.moneyRows}>
            {parts.map(({ t, note }) => {
              const w = partWords(t);
              return (
                <li key={t.id}>
                  <span><span className={css.moneyWhat}>{w.what}</span>{[...w.subs, ...(note ? [R.note(note)] : [])].map(s => <span key={s} className={css.tickSub}>{s}</span>)}</span>
                  <span className={css.moneyFigure}>{money(t.cents)}</span>
                  {t.status === 'by_hand' && <RowAction onClick={() => onMark(t)}>{R.markRefunded}</RowAction>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {m.receipts.length > 0 && (
        <>
          <h3 className={`${css.formSection} ${css.childSection}`}>{R.receipts}</h3>
          <ul className={css.answers}>
            {m.receipts.map(r => (
              <li key={r.childKey}><a className={ck.link} href={campReceiptHref(slug, eventId, m.signupId, r.childKey)} target="_blank" rel="noopener">{R.receipt(r.child, r.version)}</a></li>
            ))}
          </ul>
        </>
      )}
      {disputeShows(read.dispute) && <DisputeBlock d={read.dispute} orgSlug={slug} team={false} isPhone={isPhone} />}
    </>
  );
}
