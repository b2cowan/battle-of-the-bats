'use client';
import { useState, useEffect, useCallback, use } from 'react';
import Link from 'next/link';
import { useOrg } from '@/lib/org-context';
import { hasDecidedGames, rosterCountOf, seasonRecordOf } from '@/lib/team-season-figures';
import { SCRIMMAGE_LABEL } from '@/lib/coach-schedule-vocab';
import { resolveCoachCapabilities, staffKindWord, type AssistantCapabilityGrants } from '@/lib/coach-capabilities';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import styles from '../../../../rep-teams.module.css';
import type { RepTeam, RepProgramYear, RepRosterPlayer, RepTeamEvent } from '@/lib/types';
import LoadingState from '@/components/shared/LoadingState';
import { openRowLink, repKit } from '@/components/admin/kit/club/RepKit';
import { familiesChildHref } from '@/lib/admin-kit-nav';
import { CHILD_PAGE_WORDS as CW } from '@/lib/child-page-words';
import dynamic from 'next/dynamic';
import { SEASON_NAME_WORDS as SNW } from '@/lib/team-rename-words';
import { seasonTeamName } from '@/lib/season-team-name';
import { useClubTeamAccess } from '@/lib/use-club-team-access';

const SeasonTeamNameWindow = dynamic(() => import('@/components/admin/kit/club/SeasonTeamNameWindow'));

interface EnrichedCoach {
  id: string;
  userId: string;
  coachRole: string;
  /** The season's stored grants (the route spreads the whole row) — what makes "Team manager" read as one. */
  capabilities?: AssistantCapabilityGrants | null;
  displayName: string | null;
  email: string;
}

type Tab = 'roster' | 'schedule' | 'coaches' | 'documents';

const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft', active: 'Active', completed: 'Completed', archived: 'Archived',
};
const STATUS_CSS: Record<string, string> = {
  draft: styles.badgeDraft, active: styles.badgeActive,
  completed: styles.badgeCompleted, archived: styles.badgeArchived,
};

const EVENT_TYPE_LABEL: Record<string, string> = {
  practice: 'Practice', league_game: 'Game', tournament_game: 'Game (Tournament)',
  external_tournament: 'Tournament', team_event: 'Team event', other: 'Other',
};
/** A scrimmage is a Game with the box ticked (mig 306) — the word comes from the box, not the kind. */
function eventTypeLabel(e: { eventType: string; isScrimmage: boolean }): string {
  return e.isScrimmage ? SCRIMMAGE_LABEL : (EVENT_TYPE_LABEL[e.eventType] ?? e.eventType);
}

const RESULT_COLOR: Record<string, string> = {
  win: 'var(--success-light)', loss: 'var(--danger-light)', tie: 'var(--white-50)',
};

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('en-CA', {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

// The faint inks this page repeats — the tertiary ink (the dark ramp's 40% missed AA on the kit's ground).
const statLabel = { fontSize: '0.75rem', color: 'var(--text-tertiary)' };
const faintCell = { color: 'var(--text-tertiary)', fontSize: '0.78rem' };
const numberCell = { color: 'var(--text-tertiary)', width: '2.5rem' };

export default function PastYearDetailPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string; yearId: string }>;
}) {
  const params = use(paramsPromise);
  const { currentOrg, loading, canOpen } = useOrg();
  // A name opens the child's page (Club Tier Stage 14 S5) for someone who can open Families; plain words for the rest.
  const childDoor = canOpen('module_families') && !!currentOrg?.slug;
  const orgQuery = currentOrg?.slug ? `?orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';
  const orgParam = currentOrg?.slug ? `&orgSlug=${encodeURIComponent(currentOrg.slug)}` : '';
  const base = `/${currentOrg?.slug ?? ''}/admin`;

  const [tab, setTab] = useState<Tab>('roster');
  const [team, setTeam] = useState<RepTeam | null>(null);
  const [programYear, setProgramYear] = useState<RepProgramYear | null>(null);
  const [roster, setRoster] = useState<RepRosterPlayer[]>([]);
  const [events, setEvents] = useState<RepTeamEvent[]>([]);
  const [coaches, setCoaches] = useState<EnrichedCoach[]>([]);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState('');
  const [nameWindow, setNameWindow] = useState(false);
  const { mayChange } = useClubTeamAccess();

  const load = useCallback(async () => {
    setFetching(true);
    setError('');
    try {
      const [pyRes, rosterRes, eventsRes, coachesRes] = await Promise.all([
        fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}${orgQuery}`),
        fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}/roster${orgQuery}`),
        fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}/events${orgQuery}`),
        fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}/coaches${orgQuery}`),
      ]);

      const pyData = await pyRes.json();
      if (!pyRes.ok) throw new Error(pyData.error ?? 'Failed to load program year');

      const [rosterData, eventsData, coachesData] = await Promise.all([
        rosterRes.json(),
        eventsRes.json(),
        coachesRes.json(),
      ]);
      // A coaches read that failed says so, never "no coaches" (leftover call 9: the route now answers 503 rather than blanks).
      if (!coachesRes.ok) throw new Error(coachesData.error ?? 'We couldn’t read this season’s coaches just now. Try again.');

      setTeam(pyData.team);
      setProgramYear(pyData.programYear);
      setRoster(rosterData.players ?? []);
      setEvents(eventsData.events ?? []);
      setCoaches(coachesData.coaches ?? []);
    } catch (e: any) {
      setError(e.message ?? 'Failed to load.');
    } finally {
      setFetching(false);
    }
  }, [params.teamId, params.yearId, orgQuery]);

  useEffect(() => { if (currentOrg) load(); }, [currentOrg, load]);

  // The status chip, and the year where the season's name does not already carry it (F3).
  const yearChips = programYear ? <>
    <span className={`${styles.badge} ${STATUS_CSS[programYear.status] ?? ''}`}>
      {STATUS_LABEL[programYear.status] ?? programYear.status}
    </span>
    {!programYear.name.includes(String(programYear.year)) && (
      <span className={`${styles.badge} ${styles.badgeDraft}`}>{programYear.year}</span>
    )}
  </> : null;
  // ⚖ Admin header Phase 3 (A8, round 5 Q4): "← History │ 2025 Season  14U AA  Completed" — the team as quiet words beside
  // the name on desktop, on the small line on a phone (the eyebrow's path used to say it). The address said "Season".
  useHandNamedPlace(team && programYear ? { title: programYear.name, facts: [], detail: team.name, chip: yearChips } : null);

  if (loading || fetching) return <LoadingState label="Loading the season…" />;

  if (!team || !programYear) return <p className={styles.muted}>Program year not found.</p>;

  const isReadOnly = programYear.status === 'completed' || programYear.status === 'archived';
  if (!isReadOnly) {
    return (
      <p className={styles.muted}>
        This season is still live.{' '}
        <Link href={`${base}/rep-teams/teams/${params.teamId}`}>
          Open the team →
        </Link>
      </p>
    );
  }

  // THE RECORD RULE (lib/team-season-figures.ts, Club Tier B08) — the same function the history
  // list, the board and the schedule read. This page used `countsTowardRecord` alone, so a CANCELLED
  // game that still carried a score counted here and not one click away on the list.
  const { w: wins, l: losses, t: ties } = seasonRecordOf(events);
  const hasRecord = hasDecidedGames({ w: wins, l: losses, t: ties });

  // C3 (Club Website Stage 8 follow-ups, Session 5): the name the team played under, with Change. Quiet: one line under the header.
  const playedUnder = seasonTeamName(programYear, team);
  async function saveSeasonName(name: string | null): Promise<string | null> {
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}${orgQuery}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamName: name }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return typeof data.error === 'string' ? data.error : SNW.failed;
      if (data.programYear) setProgramYear(data.programYear);
      setNameWindow(false);
      return null;
    } catch {
      return SNW.failed;
    }
  }

  const readOnlyNote = (
        <span style={{ fontSize: '0.8rem', color: 'var(--text-tertiary)', alignSelf: 'center' }}>
          Read-only archive
        </span>
  );

  return (
    <div className={styles.page}>
      {/* Header — the way up is the team's History; the eyebrow names the team, the status is a chip
          beside the title, and the year is a chip only where the season's name does not already carry it
          (F3). "Read-only archive" stays at the header's end — the page's top right once the header names the page
          (Phase 3, A8), where only it remains. */}
      <TabPageHeader
        crumbs={[{ href: `${base}/rep-teams`, label: 'Rep teams' }, { href: `${base}/rep-teams/teams/${params.teamId}`, label: team.name }]}
        title={programYear.name}
        titleChips={yearChips}
        backTo={{ href: `${base}/rep-teams/teams/${params.teamId}/history`, label: 'History' }}
        actions={readOnlyNote}
      />

      {error && <p style={{ color: 'var(--danger-light)', marginBottom: '1rem' }}>{error}</p>}

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.1rem' }}>
        <span style={statLabel}>{SNW.label}</span>
        <b>{playedUnder}</b>
        {mayChange(team.groupId) && (
          <button type="button" className="btn btn-ghost" style={{ fontSize: '0.78rem', padding: '0.3rem 0.65rem' }} onClick={() => setNameWindow(true)}>
            {SNW.change}
          </button>
        )}
      </div>
      {nameWindow && (
        <SeasonTeamNameWindow
          season={programYear.name} shown={playedUnder} today={team.name}
          onClose={() => setNameWindow(false)} save={saveSeasonName}
        />
      )}

      {/* Quick stats */}
      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{rosterCountOf(roster)}</div>
          <div style={statLabel}>Players</div>
        </div>
        <div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>{coaches.length}</div>
          <div style={statLabel}>Coaches</div>
        </div>
        {hasRecord && (
          <div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700 }}>
              {wins}W – {losses}L – {ties}T
            </div>
            <div style={statLabel}>Record</div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className={styles.tabs}>
        {(['roster', 'schedule', 'coaches', 'documents'] as Tab[]).map(t => (
          <button
            key={t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'roster' ? 'Roster' : t === 'schedule' ? 'Schedule & results' : t === 'coaches' ? 'Coaches' : 'Documents'}
          </button>
        ))}
      </div>

      {/* Roster tab */}
      {tab === 'roster' && (
        roster.length === 0 ? (
          <div className={styles.emptyState}><p>No roster players recorded for this season.</p></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>#</th>
                  <th className={styles.th}>Player</th>
                  <th className={styles.th}>Guardian</th>
                  <th className={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {roster.map(p => {
                  const opens = childDoor && p.childId && p.status !== 'callup';
                  return (
                  // This table is not the kit's, so the pointer is set here; a row that opens nothing does not tint (F-03).
                  <tr key={p.id} className={opens ? styles.tr : `${styles.tr} ${styles.trStill}`}
                    style={opens ? { cursor: 'pointer' } : undefined} onClick={opens ? openRowLink : undefined}>
                    <td className={styles.td} style={numberCell}>
                      {p.playerNumber ?? '—'}
                    </td>
                    <td className={styles.td}>
                      {opens && p.childId
                        ? <Link className={repKit.nameLink} href={familiesChildHref(`/${currentOrg!.slug}/admin`, p.childId)} aria-label={CW.openChild(`${p.playerFirstName} ${p.playerLastName}`.trim())}>{p.playerFirstName} {p.playerLastName}</Link>
                        : <>{p.playerFirstName} {p.playerLastName}</>}
                    </td>
                    <td className={styles.td} style={{ color: 'var(--white-50)' }}>
                      {p.guardianFirstName || p.guardianLastName
                        ? `${p.guardianFirstName ?? ''} ${p.guardianLastName ?? ''}`.trim()
                        : '—'}
                    </td>
                    <td className={styles.td}>
                      <span className={`${styles.badge} ${p.status === 'active' ? styles.badgeActive : styles.badgeArchived}`}>
                        {p.status}
                      </span>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Schedule & Results tab */}
      {tab === 'schedule' && (
        events.length === 0 ? (
          <div className={styles.emptyState}><p>No events recorded for this season.</p></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Date</th>
                  <th className={styles.th}>Type</th>
                  <th className={styles.th}>Name</th>
                  <th className={styles.th}>Opponent</th>
                  <th className={styles.th}>Result</th>
                </tr>
              </thead>
              <tbody>
                {events
                  .slice()
                  .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
                  .map(e => (
                    <tr key={e.id} className={styles.tr}>
                      <td className={styles.td} style={{ color: 'var(--white-50)', whiteSpace: 'nowrap' }}>
                        {fmtDate(e.startsAt)}
                      </td>
                      <td className={styles.td} style={faintCell}>
                        {eventTypeLabel(e)}
                      </td>
                      <td className={styles.td}>{e.name}</td>
                      <td className={styles.td} style={{ color: 'var(--white-50)' }}>
                        {e.opponent ?? '—'}
                      </td>
                      <td className={styles.td}>
                        {e.result ? (
                          <span style={{ color: RESULT_COLOR[e.result] ?? 'inherit', fontWeight: 600, textTransform: 'capitalize' }}>
                            {e.result}
                            {e.teamScore != null && e.opponentScore != null && ` (${e.teamScore}–${e.opponentScore})`}
                          </span>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Coaches tab */}
      {tab === 'coaches' && (
        coaches.length === 0 ? (
          <div className={styles.emptyState}><p>No coaches recorded for this season.</p></div>
        ) : (
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.th}>Name</th>
                  <th className={styles.th}>Role</th>
                  <th className={styles.th}>Email</th>
                </tr>
              </thead>
              <tbody>
                {coaches.map(c => (
                  <tr key={c.id} className={styles.tr}>
                    <td className={styles.td}>{c.displayName ?? c.email}</td>
                    <td className={styles.td} style={{ color: 'var(--white-50)', fontSize: '0.78rem' }}>
                      {staffKindWord(resolveCoachCapabilities(c.coachRole === 'head_coach' ? 'head_coach' : 'assistant_coach', c.capabilities))}
                    </td>
                    <td className={styles.td} style={faintCell}>
                      {c.email}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Documents tab */}
      {tab === 'documents' && (
        <div className={styles.emptyState} style={{ textAlign: 'left' }}>
          <p style={{ marginBottom: '0.75rem', color: 'var(--white-60)' }}>
            Player documents are stored per-player and accessible from the roster page.
          </p>
          <p>
            <Link
              href={`${base}/rep-teams/documents`}
              style={{ color: 'var(--home-olive)', fontSize: '0.85rem' }}
            >
              View document templates →
            </Link>
          </p>
        </div>
      )}
    </div>
  );
}
