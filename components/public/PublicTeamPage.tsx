'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Star } from 'lucide-react';
import { TEAM_SCHEDULE_WITHHELD, type WithheldTeamProfile } from '@/lib/public-teams';
import { teamProfileNextChange, teamProfileView, type PreviewTeamProfile } from '@/lib/public-team-profile';
import { isTournamentInProgress, useFollowedTeam, useAccountFollowedTeamIds, unfollowTeamEverywhere } from '@/lib/follow';
import { useOrgNav } from '@/components/OrgNavContext';
import { usePublicTournamentLive } from '@/lib/hooks/usePublicTournamentLive';
import { isStandalonePWA } from '@/lib/device';
import { useOrgHref } from '@/lib/use-public-pathname';
import { downloadTeamScheduleICS } from '@/lib/team-calendar';
import { teamInitials } from '@/lib/team-color';
import { formatPoolName, splitTeamQualifier } from '@/lib/utils';
import type { Division, Game, PublicTeam } from '@/lib/types';
import PublicTournamentState from './PublicTournamentState';
import { ScheduleMatchup } from './PublicGameRow';
import PublicDoorRow, { PublicLinkList } from './PublicDoorRow';
import PublicSectionHead from './PublicSectionHead';
import UnfollowConfirmSheet from './UnfollowConfirmSheet';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import PublicPage from './PublicPage';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import styles from './PublicTeamPage.module.css';

type Profile = PreviewTeamProfile | WithheldTeamProfile;
const withheld = (data: Profile): data is WithheldTeamProfile => 'scheduleWithheld' in data && data.scheduleWithheld === true;

/** The rendered page shares its moment/place rule with Teams; the network owner below is its only poll. */
export function PublicTeamBody({ data, now, orgSlug, tournamentSlug }: {
  data: PreviewTeamProfile; now: Date; orgSlug: string; tournamentSlug: string;
}) {
  const zone = useOrgTimeZone(); // the club's own clock, as the server drew the page
  const orgHref = useOrgHref(orgSlug);
  const { followedTeamId, follow } = useFollowedTeam(orgSlug, tournamentSlug);
  const accountIds = useAccountFollowedTeamIds(orgSlug, tournamentSlug);
  const [confirm, setConfirm] = useState(false);
  const { team, standings, preview } = data;
  const view = useMemo(() => teamProfileView(data, now, zone), [data, now, zone]);
  const live = view.moment.kind === 'live';
  const name = splitTeamQualifier(team.name);
  const followed = followedTeamId === team.id || accountIds.has(team.id);
  const base = orgHref(`/${tournamentSlug}`);
  const hasGames = data.games.length > 0;
  const showRecord = hasGames && preview.standingsShown;
  // The host club's own team: one link row to its club page (club round C6) — under the record, or alone in the side
  // column when no record shows, or under "No games scheduled yet". Its address is the club's own (`useOrgHref`).
  const club = data.clubTeam;
  const clubRow = club && <PublicLinkList><PublicDoorRow href={orgHref(club.path)} label={`${club.name} at ${club.clubName}`}
    sub="The team’s page at the club" /></PublicLinkList>;
  // The left column opens with a section heading (Live now / Next games / Results) unless a champion banner leads.
  const mainLeadsWithHeading = view.moment.kind !== 'champion' && Boolean(view.focus || view.next.length || view.results.length);
  function toggleFollow() {
    if (!isStandalonePWA()) return;
    if (followed) setConfirm(true);
    else follow(team);
  }
  function calendar() {
    if (!isStandalonePWA() || !hasGames) return;
    const teams = Object.entries(data.teamNames).map(([id, name]) => ({ id, name })) as PublicTeam[];
    void downloadTeamScheduleICS({ team, games: data.games as Game[], teams,
      divisions: data.preview.divisions as Division[],
      tournamentName: data.tournamentName, orgSlug, tournamentSlug, timeZone: zone, eventMinutes: data.gameDurationMinutes });
  }
  // Every game on the stacked game card (Public page layout standard A13, R6): the day leading the time on the head line
  // ("Thu, Nov 5 · 6:00 p.m."), "{division} · {round or pool}" after it, this team first and bold (ruled 2026-10-30).
  // A game in play wears the green edge and no pill (its "Live now" heading says it, R9) and keeps a gold stakes line.
  type Item = NonNullable<typeof view.focus>;
  const gameList = (items: Item[], live = false) => <ul className={`${kit.list} ${parts.gameList}`}>{items.map(item => {
    const opponentId = item.game.homeTeamId === team.id ? item.game.awayTeamId : item.game.homeTeamId;
    return <li key={item.game.id} data-public-team-game={item.game.id}>
      <ScheduleMatchup form="stacked" pill={false} state={live ? 'live' : 'upcoming'} time={item.time} division={item.division}
        pool={item.pool} round={item.round} href={`${base}/schedule/${item.game.id}`} noScore={live ? item.view.noScore : null}
        foot={live && item.stakes?.gold ? item.stakes.text : null}
        sides={item.view.sides.map((side, i) => ({ name: side.name, score: live ? side.score : null, result: null,
          own: i === 0, placeholder: i === 1 && !opponentId }))} />
    </li>;
  })}</ul>;
  return <PublicPage data-public-team={view.moment.kind} data-public-team-ready>
    <div>
      <div className={styles.identity}>
        <div className={styles.initials} aria-hidden="true">{teamInitials(team.name)}</div>
        <div className={styles.nameBlock}><div className={styles.titleLine}>
          <h2>{name.base}</h2>{view.chip && <span className={styles.chip}>{view.chip}</span>}
        </div><p className={styles.subtitle}>{data.divisionName}{data.poolName && ` · ${formatPoolName(data.poolName)}`}
          {name.qualifier && ` · ${name.qualifier}`}{team.coach && ` · coach ${team.coach}`}</p></div>
      </div>
      <div className={styles.actions}>
        <span className={parts.appOnly}><button type="button" className={styles.symbol} aria-label={`Follow ${team.name}`} aria-pressed={followed}
          onClick={toggleFollow}><Star size={22} aria-hidden="true" /></button></span>
        {hasGames && <span className={parts.appOnly}><button type="button" className={styles.symbol} aria-label="Add to calendar"
          onClick={calendar}><CalendarPlus size={22} aria-hidden="true" /></button></span>}
      </div>
    </div>
    {view.noMoreGames && <p className={styles.quiet}>No more games</p>}
    {!hasGames ? <PublicTournamentState title={preview.finished ? 'No games to show' : 'No games scheduled yet'}
      description={preview.finished ? 'This tournament is finished.' : 'Check back when the organizer publishes the games.'} /> : <div className={parts.cols}>
      <div className={parts.colMain}>
        {view.moment.kind === 'champion' && <div className={styles.champion}>Champion · {data.divisionName}</div>}
        {view.focus && <section className={parts.section} aria-labelledby="team-focus">
          <PublicSectionHead id="team-focus" title={live ? 'Live now' : 'Up next'} />{gameList([view.focus], live)}
        </section>}
        {view.next.length > 0 && <section className={parts.section} aria-labelledby="team-next">
          <PublicSectionHead id="team-next" title="Next games" />{gameList(view.next)}
        </section>}
        {view.results.length > 0 && <section className={parts.section} aria-labelledby="team-results">
          <PublicSectionHead id="team-results" title="Results" count={view.results.length} />
          <div className={styles.results}>{view.results.map(result => <Link key={result.id} className={styles.result}
            href={`${base}/schedule/${result.id}`}><span>{result.date}</span><span>vs {result.opponent}
              <small>{result.round}{result.unofficial && ' · Unofficial'}</small></span><b>{result.score}</b></Link>)}</div>
        </section>}
      </div>
      {(showRecord || clubRow) && <div className={`${parts.colSide} ${mainLeadsWithHeading ? styles.sideBelowHeading : ''}`}>
        {showRecord && <><dl className={styles.record}>
          <div><dt>Record</dt><dd>{standings.w}-{standings.l}-{standings.t}</dd></div>
          {preview.place && <div><dt>{preview.place.label}</dt><dd>{preview.place.value}</dd></div>}
          <div><dt>Points</dt><dd>{standings.pts}</dd></div>
          <div><dt>Run difference</dt><dd>{standings.rd >= 0 ? '+' : ''}{standings.rd}</dd></div>
        </dl>
        <PublicLinkList><PublicDoorRow href={`${base}/standings`} label={view.standingsLabel}
          sub={preview.place ? `${name.base} is ${preview.place.value}` : undefined} /></PublicLinkList></>}
        {clubRow}
      </div>}
    </div>}
    {!hasGames && clubRow}
    <UnfollowConfirmSheet open={confirm} teamName={team.name} onCancel={() => setConfirm(false)}
      onConfirm={() => { if (isStandalonePWA()) unfollowTeamEverywhere(orgSlug, tournamentSlug, team.id); setConfirm(false); }} />
  </PublicPage>;
}

/**
 * The profile, read once on open and then again only when the tab's one schedule check finds the tournament changed
 * (Club Website Stage 6C: the page no longer keeps its own 30-second timer) — the team's games, or its division's games or
 * teams. The check is the one the dock and the results strip share, on the rhythm in lib/public-score-check.ts, only while
 * the event is on (it used to read all year); a hidden tab makes no request and coming back checks once. The first answer
 * always re-reads the profile once, so nothing that landed between the page's read and the first check is missed. No
 * overlapping requests.
 */
export default function PublicTeamPage({ orgSlug, tournamentSlug, teamId }: {
  orgSlug: string; tournamentSlug: string; teamId: string;
}) {
  const router = useRouter();
  const zone = useOrgTimeZone(); // the club's own clock, as the server drew the page
  const key = `${orgSlug}/${tournamentSlug}/${teamId}`;
  const [entry, setEntry] = useState<{ key: string; data: Profile | null; error: 'missing' | 'failed' | null; now: Date } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const previous = useRef<string | null>(null);
  const reload = useRef<(() => void) | null>(null);
  const division = useRef<string | null>(null);
  const lastCheck = useRef<string | null>(null);
  const { tournamentStartDate, tournamentEndDate, tournamentStatus } = useOrgNav();
  const eventOn = isTournamentInProgress({ startDate: tournamentStartDate, endDate: tournamentEndDate, status: tournamentStatus }, zone);
  usePublicTournamentLive({
    orgSlug,
    tournamentSlug,
    section: 'schedule-preview',
    enabled: eventOn,
    // Only what this page can show re-reads the profile: everything about the team's own games and its division's (its
    // standings) — scores, times, places, slots — the teams in them (a crossover opponent too), the divisions' publish
    // state and the event's own settings (the crown, a page switched off). Another division's score, or an answer that
    // merely came back whole, costs nothing. The page's own clock moves live and final by time.
    onData: data => {
      const mine = (g: Game) => g.homeTeamId === teamId || g.awayTeamId === teamId || g.divisionId === division.current;
      const games = (data.games ?? []).filter(mine);
      const named = new Set([teamId, ...games.flatMap(g => [g.homeTeamId, g.awayTeamId])]);
      const signature = JSON.stringify([games, (data.teams ?? []).filter(t => named.has(t.id) || t.divisionId === division.current),
        data.divisions, data.tournament, data.organization?.requireScoreFinalization]);
      const seen = lastCheck.current;
      lastCheck.current = signature;
      if (signature !== seen) reload.current?.();
    },
  });
  useEffect(() => {
    let cancelled = false;
    let inFlight = false;
    // A change reported while a read is out is read again once it lands (Stage 6C /review): never lost.
    let again = false;
    let received = false;
    async function load() {
      if (inFlight) { again = true; return; }
      inFlight = true;
      try {
        const query = new URLSearchParams({ orgSlug, tournamentSlug, teamId });
        // A read that never answers gives up, so it cannot hold every later one.
        const response = await fetch(`/api/public/team-profile?${query}`, { signal: AbortSignal.timeout(15_000) });
        if (cancelled) return;
        if (response.status === 404) { received = true; setEntry({ key, data: null, error: 'missing', now: new Date() }); return; }
        if (!response.ok) throw new Error('Profile read failed');
        const next: Profile = await response.json();
        if (next.team?.id !== teamId || (!withheld(next) && !next.preview)) throw new Error('Incomplete profile');
        if (!cancelled) {
          received = true;
          division.current = (next.team as Partial<PublicTeam> | undefined)?.divisionId ?? null;
          const signature = withheld(next) ? `withheld:${!!next.finished}`
            : `${next.preview.champion}:${next.preview.crownStamp}:${next.preview.standingsShown}:${next.preview.finished}`;
          if (previous.current !== null && previous.current !== signature) router.refresh();
          previous.current = signature;
          setEntry({ key, data: next, error: null, now: new Date() });
        }
      } catch {
        if (!cancelled && !received) setEntry({ key, data: null, error: 'failed', now: new Date() });
      }
      finally {
        inFlight = false;
        if (again && !cancelled) { again = false; void load(); }
      }
    }
    void load();
    reload.current = () => { void load(); };
    return () => { cancelled = true; reload.current = null; };
  }, [orgSlug, tournamentSlug, teamId, key, router, attempt]);
  const current = entry?.key === key ? entry : null;
  useEffect(() => {
    if (!current?.data || withheld(current.data)) return;
    const tick = () => setEntry(previous => previous?.key === key ? { ...previous, now: new Date() } : previous);
    const change = teamProfileNextChange(current.data, new Date(), zone);
    // If a render straddled kickoff, catch up immediately; otherwise wake at the next game boundary.
    const previousChange = teamProfileNextChange(current.data, current.now, zone);
    const due = previousChange !== null && previousChange <= Date.now();
    const timer = change !== null || due ? setTimeout(tick, due ? 0 : Math.min(change! - Date.now() + 10, 2_147_483_647)) : null;
    const visible = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', visible);
    return () => { if (timer !== null) clearTimeout(timer); document.removeEventListener('visibilitychange', visible); };
  }, [current, key, zone]);
  if (current?.data && !withheld(current.data)) return <PublicTeamBody key={key} data={current.data} now={current.now}
    orgSlug={orgSlug} tournamentSlug={tournamentSlug} />;
  if (current?.data && withheld(current.data)) return <PublicPage data-public-team="withheld" data-public-team-ready>
    <div className={styles.nameBlock}><h2>{current.data.team.name}</h2><p className={styles.subtitle}>{current.data.divisionName}</p></div>
    <p className={styles.message}>{current.data.finished
        ? 'This tournament is finished. The organizer did not post this division’s schedule.' : TEAM_SCHEDULE_WITHHELD}</p>
  </PublicPage>;
  // No back link in any state (A14: the menu's Teams goes there). The states are the shared empty card, Try again its
  // outlined button (R11).
  return <PublicPage data-public-team={current?.error ?? 'loading'}>
    {!current?.error ? <p className={styles.loading}>Loading team…</p>
      : <PublicTournamentState title={current.error === 'missing' ? 'Team not found' : "Couldn't load this team"}
        description={current.error === 'missing' ? "This team isn't in this tournament." : 'Check your connection and try again.'}>
        {current.error === 'failed' ? <button type="button" className={styles.retry} onClick={() => { setEntry(null); setAttempt(n => n + 1); }}>Try again</button> : null}
      </PublicTournamentState>}
  </PublicPage>;
}
