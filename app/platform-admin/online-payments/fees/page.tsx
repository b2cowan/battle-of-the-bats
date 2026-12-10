import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminPageHeader from '@/components/admin/AdminPageHeader';
import { requirePlatformAreaView } from '@/lib/platform-auth';
import { hasPlatformPower } from '@/lib/platform-areas';
import { FEE_HAND, FEE_WORDS as W, centsText, exportBlockedBy, summariseFeeRecords, torontoYearOf } from '@/lib/our-fee-record';
import { compareWithStripe, readFeeYear, readLateRefundsWithoutCredit, readMissingFeeRecords } from '@/lib/our-fee-record-server';
import { formatStoredDate } from '@/lib/timezone';
import kit from '../../console.module.css';
import RecordFeeReturnDoor from './RecordFeeReturnDoor';

export const metadata: Metadata = { title: 'Our fee record — Support console' };
export const dynamic = 'force-dynamic';

/**
 * OUR FEE RECORD (Club Stage 12 ruling 12; plan OUR_FEE_RECORD_PLAN.md; /accounting M4, M5). Read only. The fee FieldLogicHQ kept on
 * every online payment, the GST/HST inside it, and the fees given back, by month and province — the figures the return is made
 * from. Three things stand above the figures because they must read empty: payments that took a fee with no record, fees that need
 * review (they close the export), and credits the club has not been told about (no line 107 for them). "Compare with Stripe" is a
 * button, never automatic: it reads Stripe's whole application-fee list for the year. The one write is the door on a late refund whose
 * fee return was never recorded: Super admin only (`fee_record`), it records what Stripe shows returned and nothing else.
 * ⚖ READING it is the owner's alone too, for now (owner 2026-12-09, as Bookkeeping): `fee_record` is asked before anything is
 * read, and the export route asks the same. Everyone else who opens Online payments is sent back to it, with no link here.
 */
export default async function OurFeeRecordPage({ searchParams }: { searchParams: Promise<{ year?: string; mode?: string; compare?: string }> }) {
  const auth = await requirePlatformAreaView('online_payments');
  if (!hasPlatformPower(auth.role, 'fee_record')) redirect('/platform-admin/online-payments');
  const canRecord = hasPlatformPower(auth.role, 'fee_record');
  const q = await searchParams;
  const thisYear = torontoYearOf(new Date().toISOString());
  const parsed = Number(q.year);
  const year = Number.isInteger(parsed) && parsed >= 2026 && parsed <= thisYear + 1 ? parsed : thisYear;
  const livemode = q.mode !== 'test';
  const base = (over: Record<string, string>) => {
    const p = new URLSearchParams({ year: String(year), ...(livemode ? {} : { mode: 'test' }), ...over });
    return `/platform-admin/online-payments/fees?${p.toString()}`;
  };

  const [data, missing, lateGaps] = await Promise.all([
    readFeeYear(year).catch(() => null), readMissingFeeRecords().catch(() => null), readLateRefundsWithoutCredit().catch(() => null),
  ]);
  if (!data) {
    return (<><AdminPageHeader title={W.title} /><section className={kit.section}><p className={kit.caption} role="alert">{W.readFailed}</p></section></>);
  }
  const summary = summariseFeeRecords(data.records, data.credits, year, livemode);
  // Closed while a fee needs review, a live paid fee has no record at all (/accounting F2), or a late refund returned our fee with no credit.
  const blocked = exportBlockedBy(summary);
  // A check that could not be read counts as failed, never as empty.
  const unread = livemode && (missing === null || lateGaps === null);
  const exportClosed = blocked > 0 || unread || (livemode && ((missing?.length ?? 0) > 0 || (lateGaps?.length ?? 0) > 0));
  const compare = q.compare === '1' ? await compareWithStripe(year, data.records, data.credits).catch(() => null) : null;

  return (
    <>
      <AdminPageHeader title={W.title} />
      <section className={kit.section}>
        <p className={kit.caption}>{W.intro}</p>
        <p className={kit.caption}>
          {W.year}: {Array.from({ length: thisYear - 2026 + 1 }, (_, i) => 2026 + i).map(y => (
            <span key={y}>{y === year ? <strong>{y}</strong> : <Link href={base({ year: String(y) })}>{y}</Link>}{' '}</span>
          ))}
          {/* dot-join-ok: the year links, then Live and Test: two switches of one view, not facts (the owner's own console) */}
          · {livemode ? <><strong>{W.live}</strong> · <Link href={base({ mode: 'test' })}>{W.test}</Link></> : <><Link href={base({ mode: 'live' })}>{W.live}</Link> · <strong>{W.test}</strong></>}
        </p>
      </section>

      <section className={kit.section}>
        <div className={kit.card}>
          <h2 className={kit.sectionTitle}>{W.missing}</h2>
          <p className={kit.caption}>{W.missingWhy}</p>
          {missing === null ? <p className={kit.caption} role="alert">{W.readFailed}</p>
            : missing.length === 0 ? <p className={kit.caption}>{W.missingNone}</p>
            : (
              <div className={kit.tableWrap}>
                <table className={kit.comfortable}>
                  <thead><tr><th>Payment</th><th>Kind</th><th>Day</th></tr></thead>
                  <tbody>{missing.map(m => (
                    <tr key={m.online_payment_id}><td>{m.online_payment_id}</td><td>{m.flow}</td><td>{formatStoredDate(m.paid_at)}</td></tr>
                  ))}</tbody>
                </table>
              </div>
            )}
        </div>
      </section>

      {blocked > 0 && (
        <section className={kit.section}>
          <div className={kit.card}>
            <h2 className={kit.sectionTitle}>{W.needsReview} ({blocked})</h2>
            <p className={kit.caption}>{W.needsReviewWhy}</p>
            <div className={kit.tableWrap}>
              <table className={kit.comfortable}>
                <thead><tr><th>Day</th><th>Kind</th><th>Fee kept</th><th>Why</th></tr></thead>
                <tbody>{summary.unresolved.map(r => (
                  <tr key={r.id}><td>{formatStoredDate(r.charge_day)}</td><td>{r.source}</td><td className={kit.num}>{centsText(r.fee_cents)}</td><td>{r.review_reason}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {lateGaps && lateGaps.length > 0 && (
        <section className={kit.section}>
          <div className={kit.card}>
            <h2 className={kit.sectionTitle}>{W.creditsNoRecord} ({lateGaps.length})</h2>
            <p className={kit.caption}>{W.creditsNoRecordWhy}</p>
            <div className={kit.tableWrap}>
              <table className={kit.comfortable}>
                <thead><tr><th>Payment</th><th>Refunded</th><th>Note</th>{canRecord && <th><span className="sr-only">Action</span></th>}</tr></thead>
                <tbody>{lateGaps.map(g => (
                  <tr key={g.id}>
                    <td>{g.online_payment_id}</td><td>{g.refunded_on ? formatStoredDate(g.refunded_on) : ''}</td><td>{g.fee_return_error ?? ''}</td>
                    {/* Nothing recorded yet: the door. A return already recorded with no credit is a fault the door cannot mend. */}
                    {canRecord && <td>{g.fee_returned_cents == null
                      ? <RecordFeeReturnDoor refundId={g.id} paymentId={g.online_payment_id} refundedOn={g.refunded_on} note={g.fee_return_error} />
                      : FEE_HAND.needsDeveloper}</td>}
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className={kit.section}>
        <div className={kit.card}>
          {/* dot-join-ok: a heading and the year it shows, one title */}
          <h2 className={kit.sectionTitle}>{W.fees} · {year}</h2>
          {summary.fees.length === 0 ? <p className={kit.caption}>{W.empty}</p> : (
            <div className={kit.tableWrap}>
              <table className={kit.comfortable}>
                <thead><tr><th>{W.month}</th><th>{W.place}</th><th className={kit.num}>{W.count}</th><th className={kit.num}>{W.kept}</th><th className={kit.num}>{W.less}</th><th className={kit.num}>{W.taxInside}</th></tr></thead>
                <tbody>
                  {summary.fees.map(l => (
                    <tr key={`${l.month}|${l.place}`}>
                      <td>{l.month}</td><td>{l.place}</td><td className={kit.num}>{l.count}</td>
                      <td className={kit.num}>{centsText(l.feeCents)}</td><td className={kit.num}>{centsText(l.netCents)}</td><td className={kit.num}>{centsText(l.taxCents)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td><strong>{W.totals}</strong></td><td />
                    <td className={kit.num}><strong>{summary.totals.count}</strong></td>
                    <td className={kit.num}><strong>{centsText(summary.totals.feeCents)}</strong></td>
                    <td className={kit.num}><strong>{centsText(summary.totals.netCents)}</strong></td>
                    <td className={kit.num}><strong>{centsText(summary.totals.taxCents)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <section className={kit.section}>
        <div className={kit.card}>
          {/* dot-join-ok: a heading and the year it shows, one title */}
          <h2 className={kit.sectionTitle}>{W.credits} · {year}</h2>
          {summary.credits.length === 0 ? <p className={kit.caption}>{W.empty}</p> : (
            <div className={kit.tableWrap}>
              <table className={kit.comfortable}>
                <thead><tr><th>{W.month}</th><th>{W.place}</th><th className={kit.num}>{W.count}</th><th className={kit.num}>{W.givenBack}</th><th className={kit.num}>{W.creditTax}</th><th className={kit.num}>{W.creditClaimable}</th></tr></thead>
                <tbody>
                  {summary.credits.map(l => (
                    <tr key={`${l.month}|${l.place}`}>
                      <td>{l.month}</td><td>{l.place}</td><td className={kit.num}>{l.count}</td>
                      <td className={kit.num}>{centsText(-l.feeCents)}</td><td className={kit.num}>{centsText(-l.taxCents)}</td>
                      <td className={kit.num}>{centsText(-l.toldTaxCents)}</td>
                    </tr>
                  ))}
                  <tr>
                    <td><strong>{W.totals}</strong></td><td /><td className={kit.num}><strong>{summary.credits.reduce((n, l) => n + l.count, 0)}</strong></td>
                    <td className={kit.num}><strong>{centsText(-summary.totals.creditFeeCents)}</strong></td>
                    <td className={kit.num}><strong>{centsText(-summary.totals.creditTaxCents)}</strong></td>
                    <td className={kit.num}><strong>{centsText(-summary.totals.creditToldTaxCents)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {summary.totals.creditUntoldCount > 0 && <p className={kit.caption} role="status">{W.creditUntold(summary.totals.creditUntoldCount)}</p>}
        </div>
      </section>

      {summary.straddles.length > 0 && (
        <section className={kit.section}>
          <div className={kit.card}>
            <h2 className={kit.sectionTitle}>{W.straddle} ({summary.straddles.length})</h2>
            <p className={kit.caption}>{W.straddleWhy}</p>
            <div className={kit.tableWrap}>
              <table className={kit.comfortable}>
                <thead><tr><th>Day cleared</th><th>Kind</th><th className={kit.num}>{W.kept}</th></tr></thead>
                <tbody>{summary.straddles.map(r => (
                  <tr key={r.id}><td>{formatStoredDate(r.charge_day)}</td><td>{r.source}</td><td className={kit.num}>{centsText(r.fee_cents)}</td></tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      <section className={kit.section}>
        <div className={kit.card}>
          <h2 className={kit.sectionTitle}>{W.compare}</h2>
          <p className={kit.caption}>{W.compareNote}</p>
          {compare ? (
            <>
              <p className={kit.caption}>
                Stripe ({compare.mode}): {compare.checked} fees read{compare.capped ? ' (stopped at the limit)' : ''}; {compare.returnedPairs} returned whole with no row of ours (a debit that failed).
                {compare.differences.length === 0 ? ' No differences.' : ` ${compare.differences.length} difference${compare.differences.length === 1 ? '' : 's'}:`}
              </p>
              {compare.differences.length > 0 && (
                <div className={kit.tableWrap}>
                  <table className={kit.comfortable}>
                    <thead><tr><th>What</th><th>Stripe charge</th><th className={kit.num}>Ours</th><th className={kit.num}>Stripe</th></tr></thead>
                    <tbody>{compare.differences.map(d => (
                      <tr key={`${d.kind}:${d.chargeId}`}>
                        <td>{{ not_in_our_record: 'At Stripe, not in our record', not_at_stripe: 'In our record, not at Stripe', amount_differs: 'Fee amount differs', return_differs: 'Amount returned differs' }[d.kind]}</td>
                        <td>{d.chargeId}</td>
                        <td className={kit.num}>{d.ours == null ? '' : centsText(d.ours)}</td>
                        <td className={kit.num}>{d.stripe == null ? '' : centsText(d.stripe)}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <p className={kit.caption}>{q.compare === '1' ? W.readFailed : <Link href={base({ compare: '1' })}>{W.compare}</Link>}</p>
          )}
        </div>
      </section>

      <section className={kit.section}>
        <p className={kit.caption}>
          {exportClosed
            ? (blocked > 0 ? W.exportClosed : unread ? W.exportClosedUnread : W.exportClosedMissing)
            : <a href={`/api/platform-admin/online-payments/fees/export?year=${year}${livemode ? '' : '&mode=test'}`}>{W.export}</a>}
          {/* dot-join-ok: two links in the page's foot, the export and the way back */}
          {' · '}<Link href="/platform-admin/online-payments">Online payments</Link>
        </p>
      </section>
    </>
  );
}
