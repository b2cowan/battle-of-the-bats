'use client';
/**
 * THE PAYMENTS LIST (Online payments, one standard, Stage 4 Session B, B3; drawing tab 2, ruled 2026-12-14). Every online
 * payment the club took, all four programs, on one list: a joined band (Received · Refunded · Processing fees · Net to the
 * club) that follows the Date and Program pills only — a band that shrank as you typed would be no total — then the toolbar
 * (the view pill; Search payments…, Program, Status, the Ledger's date pill opening on This month; Export) and the table
 * (Paid on · Payer · For · Amount · Refunded · Fee · Status · Receipt). The whole row opens the payment window. Phone: the band
 * two-up, the pills behind one Filter button, rows with what and when in the caption and the amount and chip at the end.
 * Read only. Our own records, never Stripe — except the export's payout dates, read from Stripe when it is pressed.
 */
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { CoachListToolbar } from '@/components/coaches/kit';
import MoneySummaryBand from '@/components/coaches/MoneySummaryBand';
import FilterGroup from '@/components/coaches/FilterGroup';
import MultiSelectDropdown from '@/components/coaches/MultiSelectDropdown';
import DateRangeDropdown from '@/components/coaches/DateRangeDropdown';
import SearchField from '@/components/shared/SearchField';
import ExportMenu from '@/components/admin/ExportMenu';
import LoadingState from '@/components/shared/LoadingState';
import { LoadFailed, RepChip, repKit, useDeferredLoad, useLatestRead } from '../RepKit';
import { day, money } from './MoneyKit';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { addCalendarDays, formatStoredDate, tournamentToday } from '@/lib/timezone';
import { resolveDateRangePreset, type DateRangeSelection } from '@/lib/coach-date-range';
import { buildFilename, downloadCSVBlob, downloadXLSX, generateCSV } from '@/lib/export';
import { formulaSafe } from '@/lib/export/formula-safe';
import { ONLINE_PAYMENTS_WORDS as W } from '@/lib/online-payment-words';
import {
  PROGRAMS, STATUS_ORDER, STATUS_TONE, bandOf, paymentMatches, type Band, type OnlinePaymentRow,
} from '@/lib/online-payments-list-shape';
import ck from '../ClubKit.module.css';
import tb from '@/components/admin/tournament/AdminToolbar.module.css';
import s from './OnlinePayments.module.css';
import ps from './PayoutsList.module.css';

type Range = { selection: DateRangeSelection; from: string; to: string };
const DATE_LABELS = { season: 'All time' } as const;
const PAGE = 50;

/** A record's day carries its year (drawing tab 2: "Dec 12, 2026"). */

export default function PaymentsList({ orgSlug, lead, onOpen }: {
  orgSlug: string;
  /** The view pill, leading the toolbar. */
  lead: ReactNode;
  onOpen: (paymentId: string) => void;
}) {
  const isPhone = useIsPhone();
  const today = tournamentToday();
  // As the Ledger: from the first year the product kept money to tomorrow; All time is the season preset.
  const bounds = useMemo(() => ({ from: '2020-01-01', to: addCalendarDays(today, 1) }), [today]);
  const [range, setRange] = useState<Range>(() => {
    const r = resolveDateRangePreset('thisMonth', today, bounds);
    return { selection: 'thisMonth', from: r.from, to: r.to };
  });
  const [rows, setRows] = useState<OnlinePaymentRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState('');
  const [programs, setPrograms] = useState<Set<string>>(() => new Set());
  const [statuses, setStatuses] = useState<Set<string>>(() => new Set());
  const [shownCount, setShownCount] = useState(PAGE);
  const [exporting, setExporting] = useState(false);
  const [exportFailed, setExportFailed] = useState<string | null>(null);

  const q = `orgSlug=${encodeURIComponent(orgSlug)}&from=${range.from}&to=${range.to}`;
  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    const current = beginRead();
    setFailed(false);
    setRows(null);
    const res = await fetch(`/api/admin/accounting/online-payments?${q}`, { credentials: 'same-origin' }).catch(() => null);
    const data = res?.ok ? await res.json().catch(() => null) : null;
    if (!current()) return;
    if (!data) { setFailed(true); return; }
    setRows((data as { rows: OnlinePaymentRow[] }).rows);
    setShownCount(PAGE);
  }, [q, beginRead]);
  useDeferredLoad(!!orgSlug, load);

  /* ⚖ THE BAND FOLLOWS THE DATES AND THE PROGRAM, NEVER SEARCH OR STATUS (drawing marker 2). */
  const inProgram = useMemo(() => (rows ?? []).filter(r => !programs.size || programs.has(r.program)), [rows, programs]);
  const band = useMemo(() => bandOf(inProgram), [inProgram]);
  const shown = useMemo(() => inProgram.filter(r => (!statuses.size || statuses.has(r.status)) && paymentMatches(r, query)), [inProgram, statuses, query]);

  /* The pills list what is in the dates on screen (the Ledger's rule), and always a ticked word. */
  const programOptions = useMemo(() => PROGRAMS.filter(p => programs.has(p) || (rows ?? []).some(r => r.program === p))
    .map(p => ({ id: p, label: W.program[p], count: (rows ?? []).filter(r => r.program === p).length })), [rows, programs]);
  const statusOptions = useMemo(() => STATUS_ORDER.filter(k => statuses.has(k) || inProgram.some(r => r.status === k))
    .map(k => ({ id: k, label: W.status[k], count: inProgram.filter(r => r.status === k).length })), [inProgram, statuses]);

  async function exportAs(ext: 'xlsx' | 'csv') {
    if (!rows) return;
    setExportFailed(null);
    setExporting(true);
    try {
      const res = await fetch(`/api/admin/accounting/online-payments?${q}&payouts=1`, { credentials: 'same-origin' }).catch(() => null);
      if (!res?.ok) { setExportFailed(res?.status === 502 ? W.export.stripeFailed : W.export.failed); return; }
      const data = await res.json() as { payouts: Record<string, { sent: string; arrives: string | null }> };
      const out = exportRows(shown, data.payouts ?? {}, band);
      const name = buildFilename({ org: orgSlug, dataset: 'online-payments', scope: `${range.from}-to-${range.to}` }, ext);
      if (ext === 'xlsx') await downloadXLSX(name, [...W.export.cols], out, W.tab);
      else downloadCSVBlob(name, generateCSV([...W.export.cols], out));
    } catch {
      setExportFailed(W.export.failed);
    } finally {
      setExporting(false);
    }
  }

  const toolbar = (
    <>
      <CoachListToolbar
        actions={<ExportMenu formats={['xlsx', 'csv']} disabled={!rows || shown.length === 0 || exporting}
          onExportXLSX={() => void exportAs('xlsx')} onExportCSV={() => void exportAs('csv')} />}
        filters={(
          <>
            <div className={tb.deskFilters}><SearchField value={query} onChange={v => { setQuery(v); setShownCount(PAGE); }} label={W.search} /></div>
            <FilterGroup>
              {programOptions.length > 0 && (
                <MultiSelectDropdown restQuiet label={W.program.label} options={programOptions} selected={programs} onChange={v => { setPrograms(v); setShownCount(PAGE); }} allLabel={W.programAll} />
              )}
              {statusOptions.length > 0 && (
                <MultiSelectDropdown restQuiet label={W.statusLabel} options={statusOptions} selected={statuses} onChange={v => { setStatuses(v); setShownCount(PAGE); }} allLabel={W.statusAll} />
              )}
              <DateRangeDropdown
                restQuiet restSelectionId="thisMonth"
                selection={range.selection}
                from={range.from} to={range.to}
                todayKey={today}
                seasonBounds={bounds}
                labels={DATE_LABELS}
                onChange={next => {
                  if (next.selection === 'custom') setRange(next);
                  else { const r = resolveDateRangePreset(next.selection, today, bounds); setRange({ selection: next.selection, from: r.from, to: r.to }); }
                }}
              />
            </FilterGroup>
          </>
        )}
      >
        {lead}
      </CoachListToolbar>
      <div className={tb.phoneSearchRow}><SearchField value={query} onChange={v => { setQuery(v); setShownCount(PAGE); }} label={W.search} layout="fill" /></div>
    </>
  );

  const bandEl = rows && (
    <div className={s.band}>
      <MoneySummaryBand
        ariaLabel={W.band.label}
        tiles={[
          { key: 'received', label: W.band.received, figure: money(band.received), caption: W.band.payments(band.payments) },
          { key: 'refunded', label: W.band.refunded, figure: money(band.refunded), caption: W.band.refunds(band.refunds) },
          {
            key: 'fees', label: W.band.fees, figure: money(band.clubFees),
            caption: W.band.feesCaption(band.payerFees > 0.005 ? money(band.payerFees) : null), captionShort: W.band.feesPhone,
          },
          { key: 'net', label: W.band.net, figure: money(band.net), caption: W.band.netCaption, captionShort: W.band.netPhone },
        ]}
      />
    </div>
  );

  // The toolbar keeps its place (second) in every state, so a reload never rebuilds an open pill or a typed range.
  if (failed) return <>{null}{toolbar}<LoadFailed title={W.error} onRetry={() => void load()} /></>;
  if (!rows) return <>{null}{toolbar}<LoadingState label={W.loading} /></>;

  const page = shown.slice(0, shownCount);
  return (
    <>
      {bandEl}
      {toolbar}
      {exportFailed && <p className={`${ck.notice} ${ck.noticeBad}`} role="alert">{exportFailed}</p>}
      {rows.length === 0 ? (
        <p className={ck.hint}>{range.selection === 'season' ? W.empty : W.emptyDates}</p>
      ) : shown.length === 0 ? (
        <p className={ck.hint}>{W.emptyMatch}</p>
      ) : isPhone ? (
        <ul className={ps.phoneList}>
          {page.map(r => (
            <li key={r.id}>
              <button type="button" className={s.phoneRow} onClick={() => onOpen(r.id)} aria-label={`${W.openPayment}: ${r.forName}, ${day(r.day)}`}>
                <span className={s.phoneWhat}>
                  <span className={s.payer}>{r.payer}</span>
                  {/* dot-join-ok: the phone row's quiet caption, two items (who it was for, the day) */}
                  <span className={s.cap}>{r.forName} · {day(r.day)}</span>
                </span>
                <span className={s.phoneEnd}>
                  {money(r.amount)}
                  <RepChip tone={STATUS_TONE[r.status]}>{W.status[r.status]}</RepChip>
                </span>
                <ChevronRight size={16} aria-hidden className={s.phoneGo} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={repKit.tableFrame}>
          <table className={repKit.table}>
            <thead>
              <tr>
                <th scope="col">{W.col.paidOn}</th>
                <th scope="col">{W.col.payer}</th>
                <th scope="col">{W.col.for}</th>
                <th scope="col" className={repKit.num}>{W.col.amount}</th>
                <th scope="col" className={repKit.num}>{W.col.refunded}</th>
                <th scope="col" className={repKit.num}>{W.col.fee}</th>
                <th scope="col">{W.col.status}</th>
                <th scope="col">{W.col.receipt}</th>
                <th scope="col" className={repKit.go}><span className="sr-only">{W.openPayment}</span></th>
              </tr>
            </thead>
            <tbody>
              {page.map(r => (
                <tr key={r.id} className={repKit.rowOpens} onClick={() => onOpen(r.id)}>
                  <td className={s.dim}>{formatStoredDate(r.day)}</td>
                  <td className={s.payer}>{r.payer}</td>
                  <td>{r.forName}<span className={s.cap}>{W.program[r.program]}</span></td>
                  <td className={repKit.num}>{money(r.amount)}</td>
                  {/* The empty side of a money pair is blank (drawing note). */}
                  <td className={repKit.num}>{r.refunded > 0 ? money(r.refunded) : ''}</td>
                  <td className={repKit.num}>{r.fee > 0 ? money(r.fee) : ''}</td>
                  <td><RepChip tone={STATUS_TONE[r.status]}>{W.status[r.status]}</RepChip></td>
                  <td className={s.dim}>{r.receiptNo ?? ''}</td>
                  <td className={repKit.go}>
                    <button type="button" className={ps.opener} aria-label={W.openPayment} onClick={e => { e.stopPropagation(); onOpen(r.id); }}>
                      <ChevronRight size={16} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {shown.length > page.length && (
        <p className={s.pager}>
          <span>{W.pager(page.length, shown.length)}</span>
          <button type="button" className="btn btn-outline" onClick={() => setShownCount(n => n + PAGE)}>{W.more}</button>
        </p>
      )}
    </>
  );
}

/** One row per payment the pills let through, its two payout dates beside it, the band's four totals under (drawing tab 2). */
export function exportRows(
  rows: readonly OnlinePaymentRow[],
  payouts: Readonly<Record<string, { sent: string; arrives: string | null }>>,
  band: Band,
): (string | number | null)[][] {
  const out: (string | number | null)[][] = rows.map(r => {
    const p = payouts[r.id];
    return [
      // A team, sponsor or event name is typed by someone outside the club: never a live spreadsheet formula.
      formatStoredDate(r.day), formulaSafe(r.payer), W.program[r.program], formulaSafe(r.forName), W.how[r.rail],
      r.feePayer === 'club' ? W.export.feeBy.club : W.export.feeBy.payer,
      r.amount, r.refunded, r.fee, W.status[r.status], r.receiptNo ?? '',
      p ? formatStoredDate(p.sent) : W.export.notPaidOut,
      p ? (p.arrives ? formatStoredDate(p.arrives) : '') : W.export.notPaidOut,
    ];
  });
  const blank = (label: string, n: number | null) => [label, '', '', '', '', '', n, null, null, '', '', '', ''];
  out.push([], [W.export.totals, '', '', '', '', '', null, null, null, '', '', '', ''],
    blank(W.band.received, band.received), blank(W.band.refunded, band.refunded),
    blank(W.band.fees, band.clubFees), blank(W.band.net, band.net));
  return out;
}

