'use client';
/**
 * ONE PAST SEASON OF A REP TEAM (Club seats Stage 5, Session 5B, ask 10, owner 2026-12-30): a band of facts, the name the team
 * played under, and three folds — Roster, Schedule and results, Coaches. It was a second row of tabs whose fourth, Documents,
 * held no documents, only a link to Document templates (a tab of its own).
 *
 * ⚖ A read that failed says so, whichever of the four it was: a roster or a schedule that didn't load used to read as empty.
 */
import { useCallback, useState, use, type ReactNode } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useOrg } from '@/lib/org-context';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { hasDecidedGames, rosterCountOf, seasonRecordOf } from '@/lib/team-season-figures';
import { formatRecord } from '@/lib/coach-season-record';
import { SCRIMMAGE_LABEL } from '@/lib/coach-schedule-vocab';
import { resolveCoachCapabilities, staffKindWord, type AssistantCapabilityGrants } from '@/lib/coach-capabilities';
import { playerName as nameOf } from '@/lib/coach-roster-name';
import { formatStoredDate } from '@/lib/timezone';
import { TabPageHeader } from '@/components/admin/kit/club/PlaceFrame';
import { useHandNamedPlace } from '@/components/admin/AdminBarPlace';
import type { RepTeam, RepProgramYear, RepRosterPlayer, RepTeamEvent } from '@/lib/types';
import { Callout, ClubRow, ClubRowList, LoadFailed, PageLoading, RepChip, openRowLink, repKit, useDeferredLoad, useLatestRead } from '@/components/admin/kit/club/RepKit';
import { ClosedChip } from '@/components/admin/kit/club/PastSeasons';
import ck from '@/components/admin/kit/club/ClubKit.module.css';
import css from '@/components/admin/kit/club/PastSeasons.module.css';
import { familiesChildHref } from '@/lib/admin-kit-nav';
import { CHILD_PAGE_WORDS as CW } from '@/lib/child-page-words';
import { PAST_SEASON_WORDS as W } from '@/lib/past-season-words';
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
type SeasonRead = { team: RepTeam; programYear: RepProgramYear; roster: RepRosterPlayer[]; events: RepTeamEvent[]; coaches: EnrichedCoach[] };

const EVENT_TYPE_LABEL: Record<string, string> = {
  practice: 'Practice', league_game: 'Game', tournament_game: 'Game (Tournament)',
  external_tournament: 'Tournament', team_event: 'Team event', other: 'Other',
};
/** A scrimmage is a Game with the box ticked (mig 306) — the word comes from the box, not the kind. */
function eventTypeLabel(e: { eventType: string; isScrimmage: boolean }): string {
  return e.isScrimmage ? SCRIMMAGE_LABEL : (EVENT_TYPE_LABEL[e.eventType] ?? e.eventType);
}
const resultOf = (e: RepTeamEvent) => (!e.result ? null
  : `${W.result[e.result] ?? e.result}${e.teamScore != null && e.opponentScore != null ? ` ${e.teamScore}–${e.opponentScore}` : ''}`);
const guardianOf = (p: RepRosterPlayer) => `${p.guardianFirstName ?? ''} ${p.guardianLastName ?? ''}`.trim() || null;
const roleOf = (c: EnrichedCoach) => staffKindWord(resolveCoachCapabilities(c.coachRole === 'head_coach' ? 'head_coach' : 'assistant_coach', c.capabilities));

/** One of the page's three folds: its name, how many, and its list. */
function Fold({ title, count, empty, open = false, children }: { title: string; count: string; empty: string | null; open?: boolean; children: ReactNode }) {
  return (
    <details className={ck.collapse} open={open}>
      <summary className={ck.collapseHead}>
        <span>{title}</span>
        <span className={css.foldCount}>{count}</span>
        <ChevronRight size={16} className={ck.collapseChevron} aria-hidden />
      </summary>
      <div className={`${ck.collapseBody} ${css.fold}`}>{empty ? <p className={css.foldNote}>{empty}</p> : children}</div>
    </details>
  );
}

export default function PastYearDetailPage({
  params: paramsPromise,
}: {
  params: Promise<{ orgSlug: string; teamId: string; yearId: string }>;
}) {
  const params = use(paramsPromise);
  const { currentOrg, canOpen } = useOrg();
  const isPhone = useIsPhone();
  // A name opens the child's page (Club Tier Stage 14 S5) for someone who can open Families; plain words for the rest.
  const childDoor = canOpen('module_families') && !!currentOrg?.slug;
  const slug = currentOrg?.slug ?? '';
  const orgQuery = slug ? `?orgSlug=${encodeURIComponent(slug)}` : '';
  const base = `/${slug}/admin`;

  const [data, setData] = useState<SeasonRead | null>(null);
  const [failed, setFailed] = useState(false);
  const [nameWindow, setNameWindow] = useState(false);
  const { mayChange } = useClubTeamAccess();
  const beginRead = useLatestRead();

  const load = useCallback(async () => {
    const newest = beginRead();
    const season = `/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}`;
    try {
      const [pyRes, rosterRes, eventsRes, coachesRes] = await Promise.all([
        fetch(`${season}${orgQuery}`), fetch(`${season}/roster${orgQuery}`), fetch(`${season}/events${orgQuery}`), fetch(`${season}/coaches${orgQuery}`),
      ]);
      if (!pyRes.ok || !rosterRes.ok || !eventsRes.ok) throw new Error();
      // A coaches read that failed says so, never "no coaches" (leftover call 9: the route now answers 503 rather than blanks).
      if (!coachesRes.ok) throw new Error();
      const [py, roster, events, coaches] = await Promise.all([pyRes.json(), rosterRes.json(), eventsRes.json(), coachesRes.json()]);
      if (!newest()) return;
      if (!py.team || !py.programYear) throw new Error();
      setData({ team: py.team, programYear: py.programYear, roster: roster.players ?? [], events: events.events ?? [], coaches: coaches.coaches ?? [] });
    } catch {
      if (newest()) setFailed(true);
    }
  }, [beginRead, params.teamId, params.yearId, orgQuery]);
  useDeferredLoad(!!slug, load);

  const closed = data?.programYear.status === 'completed' || data?.programYear.status === 'archived';
  // The status chip, and the year where the season's name does not already carry it (F3).
  const yearChips = data ? <>
    {closed && <ClosedChip />}
    {!data.programYear.name.includes(String(data.programYear.year)) && <RepChip>{data.programYear.year}</RepChip>}
  </> : null;
  // ⚖ Admin header Phase 3 (A8, round 5 Q4): "← History │ 2025 Season  14U AA  Closed" — the team as quiet words beside
  // the name on desktop, on the small line on a phone (the eyebrow's path used to say it). The address said "Season".
  useHandNamedPlace(data ? { title: data.programYear.name, facts: [], detail: data.team.name, chip: yearChips } : null);

  if (!data) return failed ? <LoadFailed title={W.seasonFailed} onRetry={() => { setFailed(false); void load(); }} /> : <PageLoading label={W.seasonLoading} />;
  const { team, programYear, roster, coaches } = data;

  if (!closed) {
    return (
      <Callout>
        This season is still live.{' '}
        <Link href={`${base}/rep-teams/teams/${params.teamId}`} className={ck.link}>Open the team</Link>
      </Callout>
    );
  }

  const events = data.events.slice().sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  // THE RECORD RULE (lib/team-season-figures.ts, Club Tier B08) — the same function the history
  // list, the board and the schedule read. This page used `countsTowardRecord` alone, so a CANCELLED
  // game that still carried a score counted here and not one click away on the list.
  const record = seasonRecordOf(events);
  const players = rosterCountOf(roster);

  // C3 (Club Website Stage 8 follow-ups, Session 5): the name the team played under, with Change.
  const playedUnder = seasonTeamName(programYear, team);
  async function saveSeasonName(name: string | null): Promise<string | null> {
    try {
      const res = await fetch(`/api/admin/rep-teams/teams/${params.teamId}/program-years/${params.yearId}${orgQuery}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ teamName: name }),
      });
      const saved = await res.json().catch(() => ({}));
      if (!res.ok) return typeof saved.error === 'string' ? saved.error : SNW.failed;
      if (saved.programYear) setData(d => (d ? { ...d, programYear: saved.programYear } : d));
      setNameWindow(false);
      return null;
    } catch {
      return SNW.failed;
    }
  }


  const childHref = (p: RepRosterPlayer) => {
    const opens = childDoor && p.childId && p.status !== 'callup';
    return opens && p.childId ? familiesChildHref(base, p.childId) : null;
  };
  const stateChip = (p: RepRosterPlayer) => { const said = W.playerState(p.status); return said && <> <RepChip>{said}</RepChip></>; };

  const facts = [
    { label: W.players, value: players },
    ...(hasDecidedGames(record) ? [{ label: W.record, value: formatRecord(record) }] : []),
    { label: W.coaches, value: coaches.length },
  ];

  return (
    <div className={repKit.page}>
      {/* The paper heading, only where the header does not name the page (Phase 3, A8). */}
      <TabPageHeader
        crumbs={[{ href: `${base}/rep-teams`, label: 'Rep teams' }, { href: `${base}/rep-teams/teams/${params.teamId}`, label: team.name }]}
        title={programYear.name}
        titleChips={yearChips}
        backTo={{ href: `${base}/rep-teams/teams/${params.teamId}/history`, label: 'History' }}
      />

      <dl className={css.band}>
        {facts.map(f => <div key={f.label} className={css.fact}><dt>{f.label}</dt><dd>{f.value}</dd></div>)}
      </dl>

      <div className={css.nameRow}>
        <div><span className={css.nameLabel}>{SNW.label}</span><b>{playedUnder}</b></div>
        {mayChange(team.groupId) && (
          <button type="button" className="btn btn-outline" aria-haspopup="dialog" aria-label={`${SNW.change} ${SNW.label.toLowerCase()}`} onClick={() => setNameWindow(true)}>{SNW.change}</button>
        )}
      </div>
      {nameWindow && (
        <SeasonTeamNameWindow
          season={programYear.name} shown={playedUnder} today={team.name}
          onClose={() => setNameWindow(false)} save={saveSeasonName}
        />
      )}

      <Fold title={W.roster} count={W.rosterCount(players)} empty={roster.length === 0 ? W.noRoster : null} open>
        {isPhone ? (
          <ClubRowList inset label={W.roster}>
            {roster.map(p => {
              const href = childHref(p);
              const row = { title: <>{nameOf(p)}{stateChip(p)}</>, caption: guardianOf(p), trail: p.playerNumber ? `#${p.playerNumber}` : undefined };
              return href
                ? <ClubRow key={p.id} as="link" href={href} aria-label={CW.openChild(nameOf(p))} chevron {...row} />
                : <ClubRow key={p.id} {...row} />;
            })}
          </ClubRowList>
        ) : (
          <table className={repKit.table}>
            <thead>
              <tr><th scope="col" className={`${repKit.num} ${css.number}`}>#</th><th scope="col">Player</th><th scope="col">Guardian</th></tr>
            </thead>
            <tbody>
              {roster.map(p => {
                const href = childHref(p);
                return (
                  // A row that opens nothing takes no pointer and no tint (F-03).
                  <tr key={p.id} className={href ? repKit.rowOpens : undefined} onClick={href ? openRowLink : undefined}>
                    <td className={repKit.num}>{p.playerNumber ?? '—'}</td>
                    <td>
                      {href ? <Link className={repKit.nameLink} href={href} aria-label={CW.openChild(nameOf(p))}>{nameOf(p)}</Link> : nameOf(p)}
                      {stateChip(p)}
                    </td>
                    <td>{guardianOf(p) ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Fold>

      <Fold title={W.schedule} count={W.scheduleCount(events.length)} empty={events.length === 0 ? W.noSchedule : null}>
        {isPhone ? (
          <ClubRowList inset label={W.schedule}>
            {events.map(e => (
              <ClubRow key={e.id} title={e.name} trail={resultOf(e) ?? undefined}
                caption={<>
                  {/* dot-join-ok: the day and what it was (two items) */}
                  {[formatStoredDate(e.startsAt), eventTypeLabel(e)].join(' · ')}
                  {/* "vs Ridgeview" already says it */}
                  {e.opponent && !e.name.toLowerCase().includes(e.opponent.toLowerCase()) && <span className={css.line}>against {e.opponent}</span>}
                </>} />
            ))}
          </ClubRowList>
        ) : (
          <table className={repKit.table}>
            <thead>
              <tr><th scope="col">Date</th><th scope="col">Type</th><th scope="col">Name</th><th scope="col">Opponent</th><th scope="col">Result</th></tr>
            </thead>
            <tbody>
              {events.map(e => (
                <tr key={e.id}>
                  <td>{formatStoredDate(e.startsAt)}</td>
                  <td>{eventTypeLabel(e)}</td>
                  <td>{e.name}</td>
                  <td>{e.opponent ?? '—'}</td>
                  <td>{resultOf(e) ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Fold>

      <Fold title={W.coaches} count={W.coachCount(coaches.length)} empty={coaches.length === 0 ? W.noCoaches : null}>
        {isPhone ? (
          <ClubRowList inset label={W.coaches}>
            {coaches.map(c => <ClubRow key={c.id} title={c.displayName ?? c.email} caption={<>{roleOf(c)}<span className={css.line}>{c.email}</span></>} />)}
          </ClubRowList>
        ) : (
          <table className={repKit.table}>
            <thead><tr><th scope="col">Name</th><th scope="col">Role</th><th scope="col">Email</th></tr></thead>
            <tbody>
              {coaches.map(c => (
                <tr key={c.id}><td>{c.displayName ?? c.email}</td><td>{roleOf(c)}</td><td>{c.email}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </Fold>
    </div>
  );
}
