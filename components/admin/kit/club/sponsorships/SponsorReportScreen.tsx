'use client';
/**
 * THE SPONSOR'S ONE PAGE (Club Website Enhancements Stage 5, Session 5C; drawing tab 7; S12 A, S18 A). A record page
 * under the Report tab ("← Report │ business", `sponsorshipsReportSponsorId`): the Year pill, one note that nothing here
 * is sent anywhere, "Print or save as PDF", and the page itself as its own preview.
 *
 *   · The page carries the club's name, the business's name, that sponsor's own totals per page with a Total, what the
 *     numbers are, and the byline from the club's own contact (never the person who pressed Print). Never another
 *     sponsor, a roster, a family or child, a time of day or anything about a visitor. No "What the club delivered" (S18 A).
 *   · The product sends nothing (S12 A): no email, no private link, nothing on the sponsor's deal page. Print opens the
 *     browser's print layout; the printed page is always US Letter, in the shipped printed-page frame (`PrintedPage`,
 *     the tournament Summary's and the bank check's), so no admin chrome prints around it.
 *   · ⚖ One page at every width (said out loud, 5C): the drawing's phone preview was a shorter page with other words;
 *     since what prints is always the letter page, the phone previews that same page, scaled to the screen.
 *   · Print is off when there is nothing to report (a paying sponsor is never handed an empty page).
 */
import { Printer } from 'lucide-react';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import { usePageTitle } from '@/lib/usePageTitle';
import PrintedPage, { PaperSheet } from '@/components/admin/tournament/PrintedPage';
import pp from '@/components/admin/tournament/PrintedPage.module.css';
import { CoachListToolbar } from '@/components/coaches/kit';
import YearPill, { useClubYear } from '../money/YearPill';
import LoadingState from '@/components/shared/LoadingState';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { useOrg } from '@/lib/org-context';
import { formatStoredDate } from '@/lib/timezone';
import { SPONSORSHIPS_WORDS as W } from '@/lib/club-sponsorships-words';
import { useSponsorReport, type SponsorPageRead } from './report-api';
import { countSaid as count } from '@/lib/club-sponsor-report';
import SponsorshipsCallout from './SponsorshipsCallout';
import css from './Sponsorships.module.css';

const P = W.sponsorPage;
const day = (d: string) => formatStoredDate(d, { withYear: true });

/** A count on paper: never a bare zero (S6) — a page that named the sponsor but drew no click reads a dash. */
const said = (n: number) => (n > 0 ? count(n) : '—');

/** What sits between the frame's title and its foot: the pages, then what the numbers are. */
function PaperBody({ data }: { data: SponsorPageRead }) {
  const { page } = data;
  return (
    <>
      <table className={pp.table}>
        <thead><tr><th>{P.colPages}</th><th className={pp.num}>{P.colOpens}</th><th className={pp.num}>{P.colClicked}</th></tr></thead>
        <tbody>
          {page.lines.map(l => (
            <tr key={l.key}><td>{l.label}</td><td className={pp.num}>{said(l.opens)}</td><td className={pp.num}>{said(l.clicks)}</td></tr>
          ))}
          <tr className={pp.total}><td>{P.total}</td><td className={pp.num}>{said(page.total.opens)}</td><td className={pp.num}>{said(page.total.clicks)}</td></tr>
        </tbody>
      </table>
      <h2 className={pp.heading}>{P.notesTitle}</h2>
      {/* /legal 5C MUST 1: the CLUB's start day — a page with numbers always has one (a count made it). */}
      <ul className={pp.notes}>
        {P.notes(day(data.beganOn ?? data.today)).map(n => <li key={n}>{n}</li>)}
      </ul>
    </>
  );
}

export default function SponsorReportScreen({ sponsorId }: { sponsorId: string }) {
  const isPhone = useIsPhone();
  const { currentOrg } = useOrg();
  const [picked, pick] = useClubYear(currentOrg?.slug ?? '');
  const { data, error } = useSponsorReport(sponsorId, picked);
  useHandNamedPlace(data ? { title: data.sponsor.name } : null);
  // dot-join-ok: the browser tab's title, two items (the business, the place), as the deal page's
  usePageTitle(data ? `${data.sponsor.name} · ${W.place}` : null);
  if (error) return <p className={css.error} role="alert">{error}</p>;
  if (!data) return <LoadingState label={W.loading} />;

  const { page, club } = data;
  const eyebrow = club.name;
  // dot-join-ok: the paper's quiet line under the title, two items (the year, the days counted)
  const subtitle = [P.subtitle(data.year.name), page.from ? P.range(day(page.from), day(page.to)) : null].filter(Boolean).join(' · ');
  const foot = <span>{P.byline(club.name, day(data.today), club.contact)}</span>;
  const print = (
    <button type="button" className={`btn btn-outline ${css.printButton}`} disabled={page.empty} onClick={() => window.print()}>
      <Printer size={14} aria-hidden /> {P.print}
    </button>
  );

  return (
    <>
      <CoachListToolbar actions={isPhone ? undefined : print}>
        <YearPill year={data.year.key} years={data.years} onChange={pick} />
      </CoachListToolbar>
      {page.empty
        ? <SponsorshipsCallout title={P.nothingYet} sub={data.since ? P.nothingYetSub(data.sponsor.name, day(data.since)) : P.nothingInYear(data.sponsor.name)} />
        : <SponsorshipsCallout className={css.paperCallout} title={P.sentNowhere} sub={isPhone ? P.sentNowhereSubPhone : P.sentNowhereSub} />}
      {isPhone && <div className={css.printRow}>{print}</div>}
      {!page.empty && (
        <>
          {/* The preview: the printed page's own frame (one frame, so it never drifts from what prints). */}
          <PaperSheet preview eyebrow={eyebrow} title={data.sponsor.name} dates={subtitle} foot={foot}>
            <PaperBody data={data} />
          </PaperSheet>
          <PrintedPage name="sponsor-report" eyebrow={eyebrow} title={data.sponsor.name} dates={subtitle} foot={foot}>
            <PaperBody data={data} />
          </PrintedPage>
        </>
      )}
    </>
  );
}
