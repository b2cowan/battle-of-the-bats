'use client';
/**
 * THE HEAD COACH'S SEND QUESTION, PRICED (Board Ready Stage 5 Part 5 Session 3 part 2a; asks 70 and 71, ruled 2026-12-11;
 * drawing BOARD_READY_STAGE5_P5_S3P2_DRAWINGS.html tab 3). Before Send bills the team, the coach reads what a family reads on
 * its check step: the counts, the total and the tax inside it, when and how to pay, and the refund policy with its fixed line.
 * One sentence about changes that is true before part 3 (a billed list stays as it is). The amber line says what moved while
 * the question was open (the send was refused, nothing was billed).
 */
import { money, ratePct } from '@/lib/club-event-price';
import { TEAM_BILL_WORDS } from '@/lib/club-event-team-bill-words';
import type { TeamSendBill } from '@/lib/club-event-team-list-server';
import css from './TeamSendBillAsk.module.css';

const S = TEAM_BILL_WORDS.send;

export default function TeamSendBillAsk({ bill, price, figures, adults, kids, club, changed }: {
  bill: TeamSendBill;
  price: { adultCents: number; childCents: number; one: boolean };
  /** What the list comes to and the tax inside it (lib/club-event-price.ts listTotal, worked once by the window). */
  figures: { total: number; tax: number };
  adults: number; kids: number; club: string;
  changed: string | null;
}) {
  const { total, tax } = figures;
  // One price reads as people (the drawing's "26 people × $30.00"); Adult and child prices read as two lines.
  const lines = price.one
    ? [{ key: 'p', label: S.people(adults + kids), each: price.adultCents, amount: total }]
    : [
      { key: 'a', label: S.adults(adults), each: price.adultCents, amount: adults * price.adultCents },
      { key: 'c', label: S.children(kids), each: price.childCents, amount: kids * price.childCents },
    ].filter(l => l.amount > 0 || l.key === 'a');
  return (
    <div className={css.body}>
      {changed && <p className={css.warn} role="alert">{changed}</p>}
      <table className={css.lines}>
        <tbody>
          {lines.map(l => (
            <tr key={l.key}>
              <td>{l.label}<span className={css.eachInline}> {S.times(money(l.each))}</span></td>
              <td className={css.each}>{S.times(money(l.each))}</td>
              <td>{money(l.amount)}</td>
            </tr>
          ))}
          <tr className={css.total}><td>{S.total}</td><td className={css.each} /><td>{money(total)}</td></tr>
          {bill.tax && tax > 0 && (
            <tr className={css.tax}><td>{S.includes(bill.tax.name, ratePct(bill.tax.bp))}</td><td className={css.each} /><td>{money(tax)}</td></tr>
          )}
        </tbody>
      </table>
      <p className={css.small}>{S.due(bill.dueDay, club, bill.howToPay)}</p>
      {bill.policy && (
        <div className={css.policy}>
          <b>{S.policy}</b>
          <p>{bill.policy}</p>
          <p>{bill.fixedLine}</p>
        </div>
      )}
      <p className={css.small}>{S.stays(club)}</p>
    </div>
  );
}
