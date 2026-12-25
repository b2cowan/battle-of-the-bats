'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Archive, ChevronRight } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import styles from '../rep-teams.module.css';
import type { RepPastProgramYear } from '@/lib/types';
import LoadingState from '@/components/shared/LoadingState';
import { ageOrDivision } from '@/lib/team-order';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { pluralize } from '@/lib/utils';
import { ClubRow, ClubRowList, openRowLink, repKit } from '@/components/admin/kit/club/RepKit';

// Row-invariant inks: a team's division faint, the way into its history in the accent.
const divisionInk = { fontSize: '0.75rem', color: 'var(--text-tertiary)' };
const historyLink = { marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--home-olive)', textDecoration: 'none' };

type AgeGroups = Record<string, string | null> | null;
interface SeasonsProps { teamName: string; years: RepPastProgramYear[]; ageGroups: AgeGroups; hrefOf: (id: string) => string }

function StatusChip({ status }: { status: RepPastProgramYear['status'] }) {
  const archived = status === 'archived';
  return <span className={`${styles.badge} ${archived ? styles.badgeArchived : styles.badgeCompleted}`}>{archived ? 'Archived' : 'Completed'}</span>;
}

/** One team's past seasons at a desk (owner 2026-12-25): a column for each fact, the name the link, the whole row its shortcut.
 *  The widths are fixed so every team's columns line up down the page. No Age group column until the club has checked its list. */
function SeasonsTable({ teamName, years, ageGroups, hrefOf }: SeasonsProps) {
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${styles.pastTable}`} aria-label={`${teamName}, past seasons`}>
        <colgroup>
          <col />
          <col className={styles.pastYear} />
          {ageGroups && <col className={styles.pastAge} />}
          <col className={styles.pastPlayers} />
          <col className={styles.pastStatus} />
          <col className={styles.pastGo} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Season</th>
            <th scope="col">Year</th>
            {ageGroups && <th scope="col">Age group</th>}
            <th scope="col" className={repKit.num}>Players</th>
            <th scope="col">Status</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {years.map(y => (
            <tr key={y.id} className={repKit.rowOpens} onClick={openRowLink}>
              <td>
                <Link href={hrefOf(y.id)} className={repKit.nameLink}>{y.name}</Link>
                {y.playedAs && <span className={repKit.cellSub}>Played as {y.playedAs}</span>}
              </td>
              <td>{y.year}</td>
              {ageGroups && <td>{ageGroups[y.id] ?? '—'}</td>}
              <td className={repKit.num}>{y.rosterCount}</td>
              <td><StatusChip status={y.status} /></td>
              <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The same seasons on a phone: a row each. The year shows only when the season's name doesn't already say it. */
function SeasonsRows({ teamName, years, ageGroups, hrefOf }: SeasonsProps) {
  return (
    <ClubRowList label={`${teamName}, past seasons`}>
      {years.map(y => (
        <ClubRow key={y.id} as="link" href={hrefOf(y.id)} chevron
          title={<>{y.name}{!y.name.includes(String(y.year)) && <span className={styles.pastQuietYear}>{y.year}</span>}</>}
          caption={<>
            {y.playedAs && <span className={styles.pastPlayedAs}>Played as {y.playedAs}</span>}
            {/* dot-join-ok: the age group and the players (two items; owner 2026-12-25) */}
            {[ageGroups?.[y.id], pluralize(y.rosterCount, 'player')].filter(Boolean).join(' · ')}
          </>}
          trail={<StatusChip status={y.status} />} />
      ))}
    </ClubRowList>
  );
}

function groupByTeam(years: RepPastProgramYear[]): Map<string, RepPastProgramYear[]> {
  const map = new Map<string, RepPastProgramYear[]>();
  for (const y of years) {
    const list = map.get(y.teamId) ?? [];
    list.push(y);
    map.set(y.teamId, list);
  }
  return map;
}

export default function PastProgramYearsPage() {
  const { currentOrg, loading } = useOrg();
  const orgQuery = currentOrg?.slug ? `?orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';
  const base = `/${currentOrg?.slug ?? ''}/admin`;
  const isPhone = useIsPhone();

  const [years, setYears] = useState<RepPastProgramYear[]>([]);
  // Team Structure Stage 1: once the club has checked its age list the server reads each season's OWN age group (the
  // team's current one would be wrong for an old year); until then a team's typed division shows as it always did.
  const [ageGroups, setAgeGroups] = useState<Record<string, string | null> | null>(null);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const res = await fetch(`/api/admin/rep-teams/past${orgQuery}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Failed to load');
      setYears(data.years ?? []);
      setAgeGroups(data.ageGroupsChecked === true ? (data.ageGroups ?? {}) : null);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load past program years.');
    } finally {
      setFetching(false);
    }
  }, [orgQuery]);

  useEffect(() => { if (currentOrg) load(); }, [currentOrg, load]);

  if (loading) return <LoadingState label="Loading past seasons…" />;

  const grouped = groupByTeam(years);

  return (
    <div className={styles.page}>
      {/* Header — "Rep Teams" is the eyebrow (a link) beside the organization's name. The old subtitle
          "completed and archived program years" described the page and was not re-homed — each season's
          chip says which it is (F3). */}
      {/* ⚖ No title of its own: Rep teams' frame names the place and lights this tab (Club Tier Stage 13i, A2). */}

      {error && <p style={{ color: 'var(--danger-light)', marginBottom: '1rem' }}>{error}</p>}

      {fetching ? (
        <LoadingState label="Loading past seasons…" />
      ) : years.length === 0 ? (
        <div className={styles.emptyState}>
          <Archive size={28} style={{ opacity: 0.3, margin: '0 auto 0.75rem', display: 'block' }} />
          <p>No completed or archived seasons yet.</p>
        </div>
      ) : (
        <div>
          {[...grouped.entries()].map(([teamId, teamYears]) => {
            const first = teamYears[0];
            // The one decision (Team Structure Stage 3b, ruling an): before the club checks, the team's Division beside its
            // name; once checked, each season's own age group on its row (read from that season's birth years, below).
            const shown = ageOrDivision(!!ageGroups, undefined, first.teamDivision);
            const Seasons = isPhone ? SeasonsRows : SeasonsTable;
            return (
              <div key={teamId} style={{ marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                  {first.teamColor && (
                    <span style={{ width: 12, height: 12, borderRadius: '50%', background: first.teamColor, flexShrink: 0 }} />
                  )}
                  <h2 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{first.teamName}</h2>
                  {shown.kind === 'division' && (
                    <span style={divisionInk}>{shown.text}</span>
                  )}
                  <Link
                    href={`${base}/rep-teams/teams/${teamId}/history`}
                    style={historyLink}
                  >
                    Full history →
                  </Link>
                </div>
                <Seasons teamName={first.teamName} years={teamYears} ageGroups={ageGroups}
                  hrefOf={id => `${base}/rep-teams/teams/${teamId}/history/${id}`} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
