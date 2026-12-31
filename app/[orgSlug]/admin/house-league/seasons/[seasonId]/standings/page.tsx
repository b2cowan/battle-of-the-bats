'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useOrg } from '@/lib/org-context';
import { useHouseLeagueAccess } from '@/components/admin/kit/useHouseLeagueSeasons';
import {
  downloadXLSX, generateCSV, downloadCSVBlob,
  buildFilename, serializeRows, serializeHeaders, type ExportColumnDef,
} from '@/lib/export';
import ExportMenu from '@/components/admin/ExportMenu';
import SingleSelectDropdown from '@/components/coaches/SingleSelectDropdown';
import { CoachListToolbar } from '@/components/coaches/kit';
import { EmptyCard, LoadFailed, PageLoading, repKit } from '@/components/admin/kit/club/RepKit';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import styles from '../../../house-league.module.css';
import css from './standings.module.css';
import type { LeagueDivision } from '@/lib/types';
import { STANDINGS_WORDS as W, diffWords, type LeagueStandings, type LeagueStandingsRow, type StandingsLabels } from '@/lib/league-standings';
import LoadingState from '@/components/shared/LoadingState';
import { NotYours } from '@/components/admin/kit/club/NotYours';

// ── Export definition ─────────────────────────────────────────────────────────

/** The export's columns follow the season's sport (RF / RA / RD for ball, 9e·2); a shared place reads "T-3", as on screen. */
function standingsExportCols(l: StandingsLabels): ExportColumnDef[] {
  return [
    { label: 'Rank', key: 'rank',           format: 'text'   },
    { label: 'Team', key: 'teamName',       format: 'text'   },
    { label: 'GP',   key: 'gamesPlayed',    format: 'number' },
    { label: 'W',    key: 'wins',           format: 'number' },
    { label: 'L',    key: 'losses',         format: 'number' },
    { label: 'T',    key: 'ties',           format: 'number' },
    { label: 'Pts',  key: 'points',         format: 'number' },
    { label: l.forAbbr,     key: 'runsFor',         format: 'number' },
    { label: l.againstAbbr, key: 'runsAgainst',     format: 'number' },
    { label: l.diffAbbr,    key: 'runDifferential', format: 'number' },
    { label: W.admin.levelCol, key: 'levelWith', format: 'text' },
  ];
}

interface SeasonInfo { id: string; name: string; }
/** What families can see of the division (the route's answer). */
interface DivisionState { name: string; published: boolean; showStandings: boolean }

export default function StandingsPage() {
  const { seasonId } = useParams<{ seasonId: string }>();
  const { currentOrg, user } = useOrg();
  const isPhone = useIsPhone();
  // J3-012: every /api/admin fetch must carry the org slug so the server resolves the URL's org.
  const orgQuery = currentOrg?.slug ? `?orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';

  // Who may read (the one house-league gate, Stage 9a): everyone who opens house league.
  const canView = !!useHouseLeagueAccess()?.read;

  const [season, setSeason]         = useState<SeasonInfo | null>(null);
  const [divisions, setDivisions]   = useState<LeagueDivision[]>([]);
  const [selectedDiv, setSelectedDiv] = useState<string>('');
  const [standings, setStandings]   = useState<LeagueStandings | null>(null);
  const [divState, setDivState]     = useState<DivisionState | null>(null);
  const [loading, setLoading]       = useState(true);
  const [standingsLoading, setStandingsLoading] = useState(false);
  // A read that failed says so, with a retry: it used to say "No scores yet", which is a fact about the season.
  const [loadFailed, setLoadFailed] = useState(false);
  const [seasonFailed, setSeasonFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Only the newest request may write: a slower answer for the division just left is dropped.
  const latestLoad = useRef(0);

  // Load season + divisions
  useEffect(() => {
    if (!canView) return;
    let stale = false;
    fetch(`/api/admin/house-league/seasons/${seasonId}${orgQuery}`)
      .then(r => (r.ok ? r.json() : Promise.reject(new Error())))
      .then(d => {
        if (stale) return;
        if (d.season) setSeason({ id: d.season.id, name: d.season.name });
        if (d.divisions?.length) {
          setDivisions(d.divisions);
          setSelectedDiv(d.divisions[0].id);
        }
      })
      .catch(() => { if (!stale) setSeasonFailed(true); })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [seasonId, canView, orgQuery, attempt]);

  // Load standings when division changes
  const loadStandings = useCallback(async (divId: string) => {
    if (!divId) return;
    const mine = ++latestLoad.current;
    setStandingsLoading(true);
    setLoadFailed(false);
    setStandings(null);
    setDivState(null);
    try {
      const orgParam = orgQuery ? orgQuery.replace('?', '&') : '';
      const r = await fetch(
        `/api/admin/house-league/seasons/${seasonId}/standings?divisionId=${divId}${orgParam}`,
      );
      const d = await r.json().catch(() => ({}));
      if (mine !== latestLoad.current) return;
      setStandings(d.standings ?? null);
      setDivState(d.division ?? null);
      setLoadFailed(!r.ok || !d.standings);
    } catch {
      if (mine === latestLoad.current) setLoadFailed(true);
    } finally {
      if (mine === latestLoad.current) setStandingsLoading(false);
    }
  }, [seasonId, orgQuery]);

  useEffect(() => {
    if (selectedDiv) loadStandings(selectedDiv);
  }, [selectedDiv, loadStandings]);

  // ── Export ──────────────────────────────────────────────────────────────────

  const selectedDivName = divisions.find(d => d.id === selectedDiv)?.name;

  const rows = standings?.rows ?? [];
  const scored = !!standings?.scored;

  function buildStandingsExportRows() {
    return rows.map(row => ({
      rank:            row.place == null ? '' : W.place(row.place, row.tied),
      teamName:        row.team.name,
      gamesPlayed:     row.gamesPlayed,
      wins:            row.wins,
      losses:          row.losses,
      ties:            row.ties,
      points:          row.points,
      runsFor:         row.runsFor,
      runsAgainst:     row.runsAgainst,
      runDifferential: row.runDifferential,
      levelWith:       W.admin.levelCell(row.levelWith.map(t => t.name)),
    }));
  }

  function buildExport(ext: 'xlsx' | 'csv') {
    const exportCols = standingsExportCols(standings!.labels);
    return {
      headers: serializeHeaders(exportCols),
      data: serializeRows(buildStandingsExportRows(), exportCols),
      filename: buildFilename(
        { org: currentOrg?.slug, dataset: 'standings', scope: season?.name ?? selectedDivName },
        ext,
      ),
    };
  }

  function handleExportXLSX() {
    const { headers, data, filename } = buildExport('xlsx');
    downloadXLSX(filename, headers, data, 'Standings');
  }

  function handleExportCSV() {
    const { headers, data, filename } = buildExport('csv');
    downloadCSVBlob(filename, generateCSV(headers, data));
  }

  if (!user) return null;
  if (!canView) return <NotYours page="houseLeague" />;
  if (loading) return <PageLoading label="Loading standings…" />;
  if (seasonFailed) {
    return <div className={repKit.page}><LoadFailed title={W.admin.loadFailed} onRetry={() => { setSeasonFailed(false); setLoading(true); setAttempt(n => n + 1); }} /></div>;
  }

  const l = standings?.labels;
  type Col = { key: string; head: string; tip: string; cell: (r: LeagueStandingsRow) => React.ReactNode; strong?: boolean };
  const col = (key: string, head: string, tip: string, cell: Col['cell'], strong = false): Col => ({ key, head, tip, cell, strong });
  const gp = col('gp', W.col.gp, W.tip.gp, r => r.gamesPlayed);
  const record = [col('w', W.col.w, W.tip.w, r => r.wins), col('l', W.col.l, W.tip.l, r => r.losses), col('t', W.col.t, W.tip.t, r => r.ties),
    col('pts', W.col.pts, W.tip.pts, r => r.points, true)];
  const runs = l ? [col('rf', l.forAbbr, l.forName, r => r.runsFor), col('ra', l.againstAbbr, l.againstName, r => r.runsAgainst)] : [];
  const diff = l ? [col('rd', l.diffAbbr, W.tip.diff(l), r => diffWords(r.runDifferential))] : [];
  // ⚖ On a phone the figures that decide the table come first; the rest slide in from the right (ask 9).
  const cols = isPhone ? [...record, ...diff, gp, ...runs] : [gp, ...record, ...runs, ...diff];

  return (
    <div className={repKit.page}>
      {/* No header of its own: the season's frame names the page (Club Tier Stage 13i, A4). */}
      <CoachListToolbar actions={(
        <ExportMenu formats={['xlsx', 'csv']} onExportXLSX={handleExportXLSX} onExportCSV={handleExportCSV} disabled={!scored} />
      )}>
        {divisions.length > 1 && (
          <SingleSelectDropdown label={W.admin.division} options={divisions.map(d => ({ id: d.id, label: d.name }))} value={selectedDiv} onChange={setSelectedDiv} lead />
        )}
      </CoachListToolbar>

      {/* What families can't see (9e·4, 9e·5): said above the table, which the club always sees. */}
      {divState && !standingsLoading && (!divState.showStandings ? (
        <p className={styles.standNote} role="note">{W.admin.noteOff(divState.name)}</p>
      ) : !divState.published ? (
        <p className={styles.standNote} role="note">{W.admin.noteUnpub(divState.name)}</p>
      ) : null)}

      {/* Standings table */}
      {loadFailed ? (
        <LoadFailed title={W.admin.loadFailed} onRetry={() => void loadStandings(selectedDiv)} />
      ) : standingsLoading || (!!selectedDiv && !standings) ? (
        <LoadingState label="Loading standings…" />
      ) : !scored || !l ? (
        <EmptyCard title={W.admin.emptyTitle}>{W.admin.emptyText}</EmptyCard>
      ) : (
        <>
          <div className={repKit.tableFrame} role="region" aria-label={W.title} tabIndex={0}>
            <table className={`${repKit.table} ${css.table}`}>
              <thead>
                <tr>
                  <th scope="col" className={css.place}>{W.col.rank}</th>
                  <th scope="col" className={css.name}>{W.col.team}</th>
                  {cols.map(c => <th key={c.key} scope="col" className={repKit.num} title={c.tip}>{c.head}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={row.team.id}>
                    <td className={css.place} title={row.tied ? W.placeTip(row.place!) : undefined}>{W.place(row.place!, row.tied)}</td>
                    <td className={css.name}>
                      <span className={css.team}>
                        {row.team.color && <span className={css.dot} style={{ background: row.team.color }} aria-hidden />}
                        {row.team.name}
                      </span>
                      {/* Who shares the place, under the name (it was an eleventh column). */}
                      {row.tied && <span className={repKit.cellSub} title={W.admin.levelTip(l)}>{W.admin.levelUnder(row.levelWith.map(t => t.name))}</span>}
                    </td>
                    {cols.map(c => (
                      // A team with no counted game reads dashes, not zeros (copy §1.1).
                      <td key={c.key} className={`${repKit.num}${c.strong ? ` ${css.points}` : ''}`}>
                        {row.counted ? c.cell(row) : <span className={styles.standDash} title={W.tip.dash}>{W.dash}</span>}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`${repKit.notes} ${css.slide}`}>{W.admin.slide(l)}</p>
        </>
      )}

      {/* "How the table is ranked" (9e·2): the rules the public page shows, built from what the table sorts by. */}
      {standings && scored && !standingsLoading && (
        <div className={styles.rankBox}>
          <b>{W.rank.title}</b>
          <p>{W.rank.points(standings.rules.pointsPerWin, standings.rules.pointsPerDraw)}</p>
          <ol>{standings.rules.steps.map(step => <li key={step}>{W.rank.step(step, standings.labels)}</li>)}</ol>
          <p>{W.rank.shared}</p>
          <p className={styles.rankBoxHint}>{W.admin.rules(standings.labels.sport)}</p>
        </div>
      )}
    </div>
  );
}
