'use client';
/**
 * SPONSORSHIPS › REPORT (Club Website Enhancements Stage 5, Session 5C; drawing tab 6, states tab 9; S6, S9, S10, S11).
 * One fiscal year through the Year pill (the money tabs' pill, its choice remembered across them, as Deals). It only
 * READS — there is nothing to write on any year, so a locked year offers nothing either.
 *
 *   · A joined band of two at a desk (Clicked · Sponsors counted), figure ROWS on a phone (owner ruling). There is NO
 *     page-open total anywhere: opens belong to the page (mig 591's fan-out), so adding them across sponsors would count
 *     each open several times; one line says so, and a row whose opens are shared says so under its figure.
 *   · Then ONE table at a desk (Business · Shows on · Page opens · Clicked · Counting since), grouped Counted and Not
 *     counted; on a phone each sponsor is one row (logo, name, where it shows, its figures at the right).
 *   · Never a bare zero and never a rate (S6): a dash carries its reason. An ended placement stays for the year, dimmed,
 *     with its last day. The footnote says what the numbers are and are not, on every report page.
 *   · A row opens the sponsor's one page (`SponsorReportScreen`), which the club prints and sends itself (S12).
 */
import { Fragment } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ClubRow, ClubRowBand, ClubRowFrame, ClubRowList, repKit } from '../RepKit';
import { CoachListToolbar } from '@/components/coaches/kit';
import YearPill, { useClubYear } from '../money/YearPill';
import MoneySummaryBand from '@/components/coaches/MoneySummaryBand';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { formatStoredDate } from '@/lib/timezone';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { countSaid as count, type ReportRow, type RowReason, type SponsorReport } from '@/lib/club-sponsor-report';
import { useReport } from './report-api';
import SponsorThumb from './SponsorThumb';
import Callout from './SponsorshipsCallout';
import css from './Sponsorships.module.css';

const R = W.report;
const day = (d: string) => formatStoredDate(d, { withYear: true });

const REASON: Record<RowReason, string> = {
  no_opens_yet: R.noOpensYet,
  no_opens: R.noOpens,
  ended_before_counting: R.endedBefore,
  not_showing: W.sponsors.shownNowhere,
};

/** A dash in Clicked carries its reason: nothing to click, nothing clicked yet, or (ended, or a finished year) none. */
const noClicks = (r: ReportRow, current: boolean) => (!r.hasLink ? R.noLinkToClick : current && !r.ended ? R.noClicksYet : R.noClicks);

/** The phone row's small line under its figure: clicks, or the dash's reason. */
const trailSub = (r: ReportRow, current: boolean): string | null => (r.opens > 0
  ? (r.clicks > 0 ? R.clicked(count(r.clicks)) : noClicks(r, current))
  : r.clicks > 0 ? R.clicked(count(r.clicks))
  : r.reason ? REASON[r.reason] : null);

/** The phone row's grey line: its last day when ended, its "Counting since" when new, else where it shows. */
function phoneSub(r: ReportRow): string {
  if (r.ended && r.lastDay) return W.sponsors.lastDayWas(day(r.lastDay));
  if (r.reason === 'no_opens_yet' && r.since) return R.countingSince(day(r.since));
  return r.showsOn;
}

export default function ReportScreen() {
  const isPhone = useIsPhone();
  const router = useRouter();
  const { currentOrg } = useOrg();
  // The Year pill remembers one choice per visit across the club's money tabs; Report shares it with Deals (S10).
  const [picked, pick] = useClubYear(currentOrg?.slug ?? '');
  const { slug, data, error } = useReport(picked);
  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const base = `/${slug}/admin/sponsorships`;
  // The sponsor's page reads the year the Year pill remembers (the same choice as here), so the link carries none.
  const reportHref = (id: string) => `${base}/report/${id}`;
  const r = data.report;

  return (
    <>
      <CoachListToolbar>
        <YearPill year={data.year.key} years={data.years} onChange={pick} />
      </CoachListToolbar>
      {r.state === 'not_started' && <Callout title={R.notStarted} sub={W.sponsors.countingStarts} />}
      {r.state === 'nothing_counted' && r.beganOn && <Callout title={R.nothingCounted} sub={R.nothingCountedSub(day(r.beganOn))} />}
      {r.state === 'no_sponsors' && <Callout title={R.noSponsors} sub={R.noSponsorsSub} door={{ href: `${base}/sponsors`, label: R.goToSponsors }} />}
      {r.state === 'report' && r.beganOn && (
        <Report r={r} current={data.year.current} yearName={data.year.name} beganOn={r.beganOn} isPhone={isPhone} href={reportHref} open={id => router.push(reportHref(id))} />
      )}
    </>
  );
}

function Report({ r, current, yearName, beganOn, isPhone, href, open }: {
  r: SponsorReport; current: boolean; yearName: string; beganOn: string; isPhone: boolean; href: (id: string) => string; open: (id: string) => void;
}) {
  const f = r.figures;
  const clicked = f.clicks > 0 ? count(f.clicks) : '—';
  const countedFig = f.counted > 0 ? count(f.counted) : '—';
  const groups = [
    { key: 'counted', label: R.counted, rows: r.counted },
    { key: 'not', label: R.notCounted, rows: r.notCounted },
  ].filter(g => g.rows.length);

  const figuresDesk = (
    <MoneySummaryBand ariaLabel={yearName} tiles={[
      { key: 'clicked', label: R.figClicked, figure: clicked, caption: f.clicks > 0 ? R.figClickedCaption : current ? R.noClicksYet : R.noClicks },
      { key: 'counted', label: R.figCounted, figure: countedFig, caption: f.showing != null ? R.ofShowing(f.showing) : undefined },
    ]} />
  );
  // Phone figures are ROWS (owner ruling), in their own white frame, as Deals draws them.
  const figuresPhone = (
    <div className={css.figureRows}>
      <ClubRowList label={yearName}>
        <ClubRow title={R.figClicked} caption={f.clicks > 0 ? R.figClickedCaptionPhone : current ? R.noClicksYet : R.noClicks} trail={<span className={css.money}>{clicked}</span>} />
        <ClubRow title={R.figCounted} caption={f.showing != null ? R.ofShowing(f.showing) : undefined} trail={<span className={css.money}>{countedFig}</span>} />
      </ClubRowList>
    </div>
  );

  const opensCell = (row: ReportRow) => (row.opens > 0
    ? <>{count(row.opens)}{row.shared && <span className={repKit.cellSub}>{R.shared}</span>}</>
    : <>—{row.reason && <span className={repKit.cellSub}>{REASON[row.reason]}</span>}</>);
  const clickedCell = (row: ReportRow) => (row.clicks > 0 ? count(row.clicks)
    : row.opens > 0 ? <>—<span className={repKit.cellSub}>{noClicks(row, current)}</span></> : '—');

  const desk = (
    <div className={repKit.tableFrame}>
      <table className={repKit.table}>
        <thead>
          <tr>
            <th scope="col">{R.colBusiness}</th>
            <th scope="col">{R.colShowsOn}</th>
            <th scope="col" className={repKit.num}>{R.colOpens}</th>
            <th scope="col" className={repKit.num}>{R.colClicked}</th>
            <th scope="col">{R.colSince}</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {groups.map(g => (
            <Fragment key={g.key}>
              <tr className={repKit.band}><td colSpan={6}>{g.label}<span className={css.foldCount}> {g.rows.length}</span></td></tr>
              {g.rows.map(row => (
                <tr key={row.sponsorId} className={`${repKit.rowOpens}${row.ended ? ` ${css.rowDim}` : ''}`}
                  onClick={() => { if (window.getSelection()?.toString()) return; open(row.sponsorId); }}>
                  <td>
                    <Link href={href(row.sponsorId)} className={repKit.nameLink} aria-label={R.open(row.name)} onClick={e => e.stopPropagation()}>{row.name}</Link>
                    {row.ended && row.lastDay && <span className={repKit.cellSub}>{W.sponsors.lastDayWas(day(row.lastDay))}</span>}
                  </td>
                  <td className={css.oneLine}>{row.showsOn}</td>
                  <td className={repKit.num}>{opensCell(row)}</td>
                  <td className={repKit.num}>{clickedCell(row)}</td>
                  <td className={css.oneLine}>{row.since ? day(row.since) : '—'}</td>
                  <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );

  const phone = (
    <ClubRowFrame>
      {groups.map(g => (
        <ClubRowList key={g.key} inset label={g.label}>
          <ClubRowBand count={g.rows.length}>{g.label}</ClubRowBand>
          {g.rows.map(row => (
            <ClubRow key={row.sponsorId} as="link" href={href(row.sponsorId)} chevron muted={row.ended}
              mark={<SponsorThumb logoUrl={row.logoUrl} />} markWide title={row.name} caption={phoneSub(row)}
              trail={(
                <span className={css.reportFigure}>
                  {row.opens > 0 ? R.pageOpens(count(row.opens), row.opens === 1) : '—'}
                  <small>{trailSub(row, current)}</small>
                </span>
              )} />
          ))}
        </ClubRowList>
      ))}
    </ClubRowFrame>
  );

  return (
    <>
      {isPhone ? figuresPhone : figuresDesk}
      <p className={css.reportLine}>{isPhone ? R.beganPhone(day(beganOn)) : R.began(day(beganOn))}</p>
      {isPhone ? phone : desk}
      <p className={css.note}>{R.footnote(day(beganOn))}</p>
    </>
  );
}
