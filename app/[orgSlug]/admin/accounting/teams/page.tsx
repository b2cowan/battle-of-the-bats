'use client';
/**
 * Accounting › TEAMS (⚖ Club Accounting · Teams, Ask 1 — ruled 2026-10-16, hub M3iNQq4N8cRWeZCdN6G8Ps screen 2).
 *
 * The list a treasurer sweeps: every team and its money for the fiscal year on the Year pill, the Overview's teams table
 * moved here WHOLE (its columns, level bands, the amber request count, the red overdue caption, the locked "held by the
 * team" column, its closing row and its band). Second in Accounting's row, only for a club that runs rep teams.
 *   toolbar — the Year pill (lead — the year the other money tabs share), the quiet Level pill (Team Structure Stage 3b:
 *             the same pill as Rep teams, absent when there is nothing to narrow; remembered per club, person and screen on
 *             this device, ruling aj, which replaced "never remembered"), Export pinned right.
 *   order   — the one order (ruling ag), as the server returns it; the export follows the screen (ruling al).
 *   table   — `TeamsTable`, used only here. A team still owing on a CLOSED year gets one line under its Outstanding naming
 *             what that year still owes, red while any of it is late (Ask 8, correction C2) — the row keeps the year's
 *             figure, so Allocated − Collected = Outstanding still holds.
 * No band: Allocations and Payment requests open on their list too; the totals are the table's closing row.
 * A row opens the team's account inside this tab (`teams/{teamId}`).
 *
 * ⚖ ONE READ, ONE DEFINITION: the Overview's own read (`/api/admin/accounting/summary`) — `summary.teams` (each row with
 * its earlier years' lines) and `summary.teamsCash` — so the two screens can never disagree about a team's figure.
 */
import { useCallback, useMemo, useState } from 'react';
import { Lock } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import { NOT_YOURS_WORDS } from '@/lib/not-yours-words';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { CoachListToolbar } from '@/components/coaches/kit';
import ExportMenu from '@/components/admin/ExportMenu';
import LevelPill, { useLevelFilter } from '@/components/admin/kit/club/LevelPill';
import type { PlaceLevel } from '@/lib/team-order';
import { LoadFailed, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import { moneyFetch, moneyKit } from '@/components/admin/kit/club/money/MoneyKit';
import YearPill, { useClubYear } from '@/components/admin/kit/club/money/YearPill';
import TeamsTable from '@/components/admin/kit/club/money/TeamsTable';
import cr from '@/components/admin/kit/club/money/ClubReport.module.css';
import { boardTeamsExportColumns, boardTeamsExportRows, summaryPlaceOf, teamsCashOf, type BoardSummary } from '@/lib/club-budget-report';
import { SUMMARY_WORDS, TEAMS_WORDS } from '@/lib/club-money-words';
import type { FiscalYearOption } from '@/lib/club-fiscal-year';
import { buildFilename, downloadCSVBlob, downloadXLSX, generateCSV } from '@/lib/export';
import LoadingState from '@/components/shared/LoadingState';

/** What this tab reads of the Overview's read. */
interface Read {
  years: FiscalYearOption[];
  summary: BoardSummary;
}

/** No Archived choice here: an archived team still holding money is one of the year's teams (it is listed, not set apart). */
const notArchived = () => false;
/** Stable empties while the read loads (a fresh [] each render would recompute the pill every render). */
const NO_TEAMS: BoardSummary['teams'] = [];
const NO_LEVELS: readonly PlaceLevel[] = [];

export default function AccountingTeamsTab() {
  const { currentOrg, user, loading: orgLoading, canOpen } = useOrg();
  const isPhone = useIsPhone();
  const slug = currentOrg?.slug ?? '';
  const q = `orgSlug=${encodeURIComponent(slug)}`;
  const base = `/${slug}/admin/accounting`;

  const [year, setYear] = useClubYear(slug);
  const [read, setRead] = useState<Read | null>(null);
  const [failed, setFailed] = useState(false);

  const beginRead = useLatestRead();
  const load = useCallback(async () => {
    if (!slug) return;
    const current = beginRead();
    const r = await moneyFetch<Read>(`/api/admin/accounting/summary?${q}${year ? `&year=${year}` : ''}`).catch(() => null);
    if (!current()) return;
    if (!r?.ok) { setFailed(true); return; }
    setFailed(false);
    setRead(r.data);
  }, [slug, q, year, beginRead]);
  useDeferredLoad(!orgLoading && !!slug, load);

  const summary = read?.summary ?? null;
  // ⚖ The Level pill (Team Structure Stage 3b, tab 4 note 1): the same pill as Rep teams, remembered on this screen. An
  // archived team still holding money stays in the list as before (Accounting has no Archived choice: it is not a way back).
  const levels = summary?.levels ?? NO_LEVELS;
  const { choices, value: level, change: setLevel, shown, counts, allCount } = useLevelFilter('accounting-teams', currentOrg?.id, user?.id, {
    rows: summary?.teams ?? NO_TEAMS, placeOf: summaryPlaceOf, isArchived: notArchived, levels, ready: !!summary,
  });
  const held = useMemo(() => teamsCashOf(shown), [shown]);

  if (failed) return <LoadFailed title="We couldn’t load the teams." onRetry={() => void load()} />;
  if (!read || !summary) return <LoadingState label="Loading the teams…" />;

  return (
    <>
      {/* Year picks which book (left); Level narrows it, so it sits right of the gap, before Export (Toolbar Rules, Rule 2). */}
      <CoachListToolbar
        actions={<TeamsExport summary={summary} teams={shown} held={held} orgSlug={slug} />}
        filters={<LevelPill choices={choices} value={level} onChange={setLevel} counts={counts} allCount={allCount} />}
      >
        <YearPill year={summary.year.key} years={read.years} onChange={setYear} />
      </CoachListToolbar>

      {summary.teams.length === 0 ? (
        // ⚖ A6 (Club Tier Stage 13a, F-T1-5): someone who cannot open Rep teams (the treasurer) is told who adds a team, not
        // sent to a page they cannot open.
        <p className={moneyKit.lead1}>{canOpen('module_rep_teams') ? NOT_YOURS_WORDS.teamsEmpty : NOT_YOURS_WORDS.teamsEmptyNoRepTeams}</p>
      ) : (
        <>
          <TeamsTable teams={shown} hrefOf={id => `${base}/teams/${id}`} isPhone={isPhone}
            ordered={summary.ordered === true} clubHasLevels={levels.length > 0} />
          <p className={cr.heldBand}>
            <Lock size={12} aria-hidden /> {isPhone ? SUMMARY_WORDS.teamsCashBandShort(held.total) : TEAMS_WORDS.heldBand(held.total, held.teamCount)}
          </p>
        </>
      )}
    </>
  );
}

/** The table as a file — the board report's own teams rows (`boardTeamsExportRows`), the teams on screen in the screen's
 *  order, with Level and Age group (Team Structure Stage 3b, ruling al): Excel first, then CSV, one button (the export ruling). */
function TeamsExport({ summary, teams, held, orgSlug }: {
  summary: BoardSummary; teams: BoardSummary['teams']; held: BoardSummary['teamsCash']; orgSlug: string;
}) {
  const columns = boardTeamsExportColumns(summary);
  const headers = columns.map(c => c.label);
  const body = () => boardTeamsExportRows({ teams, teamsCash: held, ordered: summary.ordered, levels: summary.levels })
    .map(r => columns.map(c => r[c.key] ?? ''));
  const name = (ext: 'xlsx' | 'csv') => buildFilename({ org: orgSlug, dataset: 'teams', scope: summary.year.name }, ext);
  return (
    <ExportMenu
      formats={['xlsx', 'csv']}
      disabled={teams.length === 0}
      onExportXLSX={() => downloadXLSX(name('xlsx'), headers, body(), 'Teams')}
      onExportCSV={() => downloadCSVBlob(name('csv'), generateCSV(headers, body()))}
    />
  );
}
