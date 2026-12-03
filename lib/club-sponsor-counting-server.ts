import 'server-only';
import { supabaseAdmin } from './supabase-admin';
import { captureError } from './observability';
import { fetchAll } from './supabase-paging';
import { tournamentToday } from './timezone';
import { readPlaceNames, readSponsors } from './club-sponsorships-server';
import type { PlaceTargets, SponsorPlaceKind } from './club-sponsorships';
import type { FiscalYear } from './club-fiscal-year';
import type { CountingLine, SponsorCountSurface } from './club-sponsor-counting';
import { buildSponsorReport, type CountTotal, type ReportSponsor, type ReportYear, type SponsorReport } from './club-sponsor-report';

/**
 * SPONSOR COUNTING — WHAT THE CLUB READS (Club Website Enhancements Stage 5; plan §7 "Stage 5 asks S1–S18, RULED
 * 2026-12-03"). The Sponsors tab's one quiet line (5B) and the Report tab with the sponsor's one page (5C), all from the
 * database's ONE sum (`club_sponsor_count_totals`, mig 593 — carried from 5B's /review: paging every row of a busy year
 * took dozens of reads and could read a row twice while notes arrived). The rules are `lib/club-sponsor-report.ts`.
 *
 * Nothing about a visitor exists to read: the tally is a count per sponsor, page, Toronto day and kind (mig 591).
 */

type Span = Pick<FiscalYear, 'firstDay' | 'lastDay'>;
type TotalRow = { sponsor_id: string; surface: SponsorCountSurface; target_id: string | null; opens: number | string; clicks: number | string; first_day: string; last_day: string; shared: boolean };

/** The one sum: each sponsor's opens and clicks per page between two days (inclusive), and whether a page's opens were shared. */
async function readCountTotals(orgId: string, span: Span): Promise<CountTotal[]> {
  // Paged: the database answers at most 1,000 rows a read and cuts the rest silently (/review 5C); ordered on the row's
  // own key (sponsor, page) so a page boundary never repeats or skips one.
  const rows = await fetchAll<TotalRow>((from, to) => supabaseAdmin
    .rpc('club_sponsor_count_totals', { p_org: orgId, p_first: span.firstDay, p_last: span.lastDay })
    .order('sponsor_id').order('surface').order('target_id', { nullsFirst: true })
    .range(from, to));
  return rows.map(r => ({
    sponsorId: r.sponsor_id, surface: r.surface, targetId: r.target_id, opens: Number(r.opens), clicks: Number(r.clicks),
    firstDay: r.first_day, lastDay: r.last_day, shared: !!r.shared,
  }));
}

/** The Toronto day the club's first note was counted, or null before then. */
async function readCountingBegan(orgId: string): Promise<string | null> {
  const { data, error } = await supabaseAdmin.from('club_sponsor_counting').select('began_on').eq('org_id', orgId).maybeSingle();
  if (error) throw error;
  return (data?.began_on as string | undefined) ?? null;
}

/** The line, or null when it could not be read — a quiet line never costs the Sponsors tab its read (/review 5B). */
export async function readCountingLine(orgId: string, year: Span): Promise<CountingLine | null> {
  try {
    const [beganOn, totals] = await Promise.all([readCountingBegan(orgId), readCountTotals(orgId, year)]);
    return { beganOn, clicks: totals.reduce((n, t) => n + t.clicks, 0), beganBeforeYear: !!beganOn && beganOn < year.firstDay };
  } catch (err) {
    // org-slug-ok: the error report's route label, not a call
    await captureError(err, { route: '/api/admin/sponsorships', method: 'GET', severity: 'warning', source: 'server' });
    return null;
  }
}

/** Every sponsor with its places and the Toronto day each was made (S7: "Counting since"): the Sponsors tab's own read. */
async function readReportSponsors(orgId: string): Promise<ReportSponsor[]> {
  return (await readSponsors(orgId)).map(s => ({
    id: s.id, name: s.name, logoUrl: s.logoUrl, position: s.position, hasLink: !!s.link,
    places: s.places.map(p => ({ kind: p.kind, targetId: p.targetId, endsOn: p.endsOn, madeOn: tournamentToday(new Date(p.createdAt!)) })),
  }));
}

export interface SponsorReportRead {
  report: SponsorReport;
  sponsors: ReportSponsor[];
  totals: CountTotal[];
  targets: PlaceTargets;
}

/** The Report tab's read for one fiscal year (S10): the club's start, its sponsors, the year's one sum and the pages' names. */
export async function readSponsorReport(orgId: string, year: ReportYear, today: string, tournamentsShow: boolean): Promise<SponsorReportRead> {
  const [beganOn, sponsors, totals] = await Promise.all([readCountingBegan(orgId), readReportSponsors(orgId), readCountTotals(orgId, year)]);
  // Names for every place and every counted page — a counted page whose place has gone still reads by name while its
  // division or tournament stands (one whose division or tournament was deleted reads as removed).
  const named = [
    ...sponsors.flatMap(s => s.places),
    ...totals.filter(t => t.targetId).map(t => ({ kind: t.surface as SponsorPlaceKind, targetId: t.targetId })),
  ];
  const targets = await readPlaceNames(orgId, named);
  return { report: buildSponsorReport({ year, today, beganOn, sponsors, totals, targets, tournamentsShow }), sponsors, totals, targets };
}
