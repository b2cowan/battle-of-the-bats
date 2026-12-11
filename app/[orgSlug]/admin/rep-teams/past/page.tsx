'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Archive } from 'lucide-react';
import { useOrg } from '@/lib/org-context';
import styles from '../rep-teams.module.css';
import type { RepPastProgramYear } from '@/lib/types';
import LoadingState from '@/components/shared/LoadingState';
import { ageOrDivision } from '@/lib/team-order';

// Row-invariant inks: a team's division and a season's facts faint, the way into its history in the accent.
const divisionInk = { fontSize: '0.75rem', color: 'var(--text-tertiary)' };
const historyLink = { marginLeft: 'auto', fontSize: '0.78rem', color: 'var(--home-olive)', textDecoration: 'none' };
const seasonMeta = { fontSize: '0.78rem', color: 'var(--text-tertiary)' };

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
                <div className={styles.yearList}>
                  {teamYears.map(y => (
                    <div key={y.id} className={styles.yearCard}>
                      <div className={styles.yearCardLeft}>
                        <span className={styles.yearCardName}>{y.name}</span>
                        {y.playedAs && <span style={seasonMeta}>Played as <b>{y.playedAs}</b></span>}
                        <div className={styles.yearCardMeta}>
                          <span className={`${styles.badge} ${y.status === 'archived' ? styles.badgeArchived : styles.badgeCompleted}`}>
                            {y.status === 'archived' ? 'Archived' : 'Completed'}
                          </span>
                          <span style={seasonMeta}>
                            {y.year}{ageGroups?.[y.id] ? ` · ${ageGroups[y.id]}` : ''} · {y.rosterCount} player{y.rosterCount !== 1 ? 's' : ''}
                          </span>
                        </div>
                      </div>
                      <div className={styles.yearCardRight}>
                        <Link
                          href={`${base}/rep-teams/teams/${teamId}/history/${y.id}`}
                          className="btn btn-ghost"
                          style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }}
                        >
                          View →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
