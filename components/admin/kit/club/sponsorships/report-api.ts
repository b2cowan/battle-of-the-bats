'use client';
/**
 * SPONSORSHIPS › REPORT — the screens' reads (Club Website Enhancements Stage 5, Session 5C). One read for the Report tab
 * (`useReport`, a fiscal year at a time, as Deals reads it) and one for a sponsor's one page (`useSponsorReport`). Reads
 * only: nothing on either screen writes, on any year.
 */
import type { FiscalYearOption } from '@/lib/club-fiscal-year';
import type { SponsorPage, SponsorReport } from '@/lib/club-sponsor-report';
import { sponsorshipsApi, useRead, withYear } from './api';

export interface ReportRead {
  year: { key: string; name: string; current: boolean };
  years: FiscalYearOption[];
  report: SponsorReport;
  today: string;
}

export interface SponsorPageRead {
  year: { key: string; name: string; current: boolean };
  years: FiscalYearOption[];
  sponsor: { id: string; name: string };
  /** This sponsor's "Counting since" (S7), or null when nothing could be counted for it this year. */
  since: string | null;
  /** The day counting began for the whole club: the paper's "nothing earlier was counted" (/legal 5C MUST 1). */
  beganOn: string | null;
  page: SponsorPage;
  /** The club's own: its name and the contact a sponsor writes to — never the person who pressed Print. */
  club: { name: string; contact: string | null };
  today: string;
}

/** The Report tab, for one fiscal year (its key; null = the year today falls in). */
export function useReport(year: string | null) {
  return useRead<ReportRead>(slug => withYear(sponsorshipsApi(slug, '/report'), year));
}

/** One sponsor's page, for one fiscal year. */
export function useSponsorReport(sponsorId: string, year: string | null) {
  return useRead<SponsorPageRead>(slug => withYear(sponsorshipsApi(slug, `/report/${encodeURIComponent(sponsorId)}`), year));
}
