'use client';
/**
 * Accounting › OWED TO THE CLUB (⚖ Club seats Stage 4, rulings 8 and 9; drawing tab "Who owes the club"; rules and words in
 * lib/club-owed-list.ts). One level down from Accounting ("← Accounting" in the bar, no tab row). The "Owed to the club" tile
 * opens it, the owner's and the treasurer's alike.
 *
 * It answers one question, who owes the club, and sits over the three lists that hold the detail: a team row opens the
 * team's account, a season row its Money page on Still owing, the Overdue figure Allocations › Coming due. No Year pill: the
 * figure is today's on every year, as the tile's is.
 */
import { useCallback, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { usePageTitle } from '@/lib/usePageTitle';
import { asIs, useFreshOnReturn, type QuietRead } from '@/lib/hooks/useFreshOnReturn';
import { CoachListToolbar } from '@/components/coaches/kit';
import MoneySummaryBand, { type MoneyTile } from '@/components/coaches/MoneySummaryBand';
import ExportMenu from '@/components/admin/ExportMenu';
import { ClubRow, ClubRowList, EmptyCard, LoadFailed, repKit, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import { money, moneyFetch, moneyKit } from '@/components/admin/kit/club/money/MoneyKit';
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import { OWED_LIST_WORDS as W, owedListExport, owedRowHref, type OwedList, type OwedRow } from '@/lib/club-owed-list';
import { OWED_TO_THE_CLUB_WORDS } from '@/lib/club-money-words';
import { buildFilename, downloadCSVBlob, downloadXLSX, generateCSV } from '@/lib/export';
import LoadingState from '@/components/shared/LoadingState';

export default function OwedToTheClubPage() {
  const { currentOrg, loading: orgLoading } = useOrg();
  const isPhone = useIsPhone();
  const slug = currentOrg?.slug ?? '';
  const base = `/${slug}/admin`;
  const [list, setList] = useState<OwedList | null>(null);
  const [failed, setFailed] = useState(false);
  // dot-join-ok: the browser tab's title (page, then place), as every admin page's
  usePageTitle(`${W.title} · Accounting`);

  const beginRead = useLatestRead();
  const load = useCallback(async (quiet?: QuietRead) => {
    if (!slug) return;
    const current = quiet ? () => true : beginRead();
    const r = await (quiet ?? asIs)(moneyFetch<{ list: OwedList }>(`/api/admin/accounting/owed?orgSlug=${encodeURIComponent(slug)}`)).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { if (!quiet) setFailed(true); return; }
    setFailed(false);
    setList(r.data.list);
  }, [slug, beginRead]);
  useDeferredLoad(!orgLoading && !!slug, load);
  useFreshOnReturn(quiet => { void load(quiet); }, { enabled: !!list && !failed });

  if (failed) return <LoadFailed title={W.failed} onRetry={() => void load()} />;
  if (!list) return <LoadingState label={W.loading} />;

  const { teams, league } = list;
  const tiles: MoneyTile[] = [
    // On a phone the total is a figure like the others; at a desk it is the sentence over the band (the drawing).
    { key: 'total', label: W.title, figure: money(list.total), hidden: !isPhone },
    ...(teams ? [{ key: 'teams', label: W.teams, figure: money(teams.amount), caption: W.teamsCaption(teams.count) }] : []),
    ...(league ? [{ key: 'league', label: isPhone ? W.leagueShort : W.league, figure: money(league.amount), caption: W.leagueCaption(league.players, league.seasons) }] : []),
    ...(teams ? [{
      key: 'overdue', label: W.overdue, figure: money(teams.overdue), tone: teams.overdue > 0 ? 'warn' as const : 'plain' as const,
      caption: W.overdueDoor, href: `${base}/accounting/allocations?view=coming-due`,
    }] : []),
  ];

  return (
    <>
      <CoachListToolbar actions={<OwedExport list={list} orgSlug={slug} />}>
        {!isPhone && <p className={repKit.lead}><b>{money(list.total)}</b> {W.sentence}</p>}
      </CoachListToolbar>
      <div className={cr.report}><MoneySummaryBand ariaLabel={W.band} tiles={tiles} /></div>
      {list.leagueFailed && <p className={repKit.notes} role="status">{OWED_TO_THE_CLUB_WORDS.leagueDidntLoad}</p>}
      {list.rows.length === 0 ? (
        !list.leagueFailed && <EmptyCard title={W.empty.title}>{W.empty.body}</EmptyCard>
      ) : (
        <>
          {isPhone ? (
            <ClubRowList label={W.title}>
              {list.rows.map(r => (
                <ClubRow key={`${r.kind}:${r.id}`} as="link" href={owedRowHref(base, r)} title={r.name} trail={money(r.owed)} chevron
                  caption={[W.program(r.kind), W.detail(r)].filter(Boolean).join(', ')} />
              ))}
            </ClubRowList>
          ) : <OwedTable rows={list.rows} base={base} total={list.total} />}
          <p className={repKit.notes}>{W.foot}</p>
        </>
      )}
    </>
  );
}

function OwedTable({ rows, base, total }: { rows: OwedRow[]; base: string; total: number }) {
  const router = useRouter();
  return (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{W.col.who}</th>
            <th scope="col">{W.col.program}</th>
            <th scope="col">{W.col.detail}</th>
            <th scope="col" className={repKit.num}>{W.col.owed}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>{W.col.open}</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => {
            const href = owedRowHref(base, r);
            return (
              <tr key={`${r.kind}:${r.id}`} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(href); }}>
                <td><Link href={href} className={repKit.nameLink} onClick={e => e.stopPropagation()}>{r.name}</Link></td>
                <td>{W.program(r.kind)}</td>
                <td className={r.overdue > 0.005 ? cr.negative : undefined}>{W.detail(r)}</td>
                <td className={repKit.num}>{money(r.owed)}</td>
                <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
              </tr>
            );
          })}
          <tr className={moneyKit.closeRow}>
            <td colSpan={3}>{W.total}</td>
            <td className={repKit.num}>{money(total)}</td>
            <td />
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function OwedExport({ list, orgSlug }: { list: OwedList; orgSlug: string }) {
  const name = (ext: 'xlsx' | 'csv') => buildFilename({ org: orgSlug, dataset: 'owed-to-the-club' }, ext);
  const file = () => owedListExport(list);
  return (
    <ExportMenu
      formats={['xlsx', 'csv']}
      // Never a file whose total is short: while house league didn't load, the page says so and the file waits.
      disabled={list.rows.length === 0 || list.leagueFailed}
      onExportXLSX={() => { const f = file(); return downloadXLSX(name('xlsx'), f.headers, f.rows, W.title); }}
      onExportCSV={() => { const f = file(); downloadCSVBlob(name('csv'), generateCSV(f.headers, f.rows)); }}
    />
  );
}
