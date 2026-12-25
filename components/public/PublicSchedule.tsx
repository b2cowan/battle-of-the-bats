'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CalendarPlus, Search, Star, X } from 'lucide-react';
import type { Game } from '@/lib/types';
import type { PublicTournamentPageData } from '@/lib/public-tournament-data';
import { fetchPublicTournamentData } from '@/lib/public-tournament-client';
import { usePublicTournamentLive, type CheckStatus } from '@/lib/hooks/usePublicTournamentLive';
import { freshnessView } from '@/lib/public-freshness';
import { isTournamentInProgress, readFollowedTeamId, useFollowedTeam } from '@/lib/follow';
import { getDivisionPref, setDivisionPref } from '@/lib/division-cookie';
import { tournamentToday, formatShortWeekdayDate, formatStoredDate } from '@/lib/timezone';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import { gameStartMs, publicGameState } from '@/lib/game-status';
import { computePlacementStandings } from '@/lib/playoff-standings';
import { hasPlayoffs, hasRoundRobin } from '@/lib/tournament-phase';
import { isPublicPageEnabled } from '@/lib/public-pages';
import { hasPublicPlayoffBracket, playoffDoorSub } from '@/lib/public-playoffs';
import { getRegistrationState } from '@/lib/registration-state';
import { fanPlaceholder, gameRowView, gameSideNames, liveCardView } from '@/lib/public-game-row';
import { getPlayoffStakes, publicGameRound } from '@/lib/public-game-detail';
import { usePublicMarks } from '@/lib/hooks/usePublicMarks';
import { changedScheduleGameIds, divisionPools, groupPoolPlayoffs, justEndedGameIds, scheduleGames, scheduleInitialSelection, scheduleLandingDay, SCHEDULE_BRACKET_DOOR, visibleScheduleGames, type ScheduleStage } from '@/lib/public-schedule';
import { downloadTeamScheduleICS } from '@/lib/team-calendar';
import { useOrgHref } from '@/lib/use-public-pathname';
import { teamSearchWords } from '@/lib/public-teams';
import { tournamentFinished } from '@/lib/club-site-home';
import { formatTime } from '@/lib/utils';
import { isStandalonePWA, useStandalonePWA } from '@/lib/device';
import PublicDoorRow, { PublicLinkList } from './PublicDoorRow';
import { PublicGameRow } from './PublicGameRow';
import PublicLiveCard from './PublicLiveCard';
import PublicSectionHead from './PublicSectionHead';
import { PublicFreshnessLine, PublicFreshnessSay } from './PublicFreshness';
import PublicPage from './PublicPage';
import DivisionPill from './DivisionPill';
import parts from './PublicParts.module.css';
import styles from './PublicSchedule.module.css';

/** The Schedule's only body — the public page's and the admin preview's (Stage 8 Part 3b deleted the old one). */
export default function PublicSchedule({ orgSlug, tournamentSlug, isPreview = false, initialData }: {
  orgSlug: string; tournamentSlug: string; isPreview?: boolean; initialData?: PublicTournamentPageData;
}) {
  const orgHref = useOrgHref(orgSlug);
  // The club's own clock: the server drew this page in the same zone (the layout's one provider), so a day and a start agree.
  const zone = useOrgTimeZone();
  const [data, setData] = useState(initialData ?? null);
  const [failed, setFailed] = useState(false);
  const [division, setDivision] = useState('');
  const [stage, setStage] = useState<ScheduleStage>('pool');
  // A pool pick belongs to the division it was made in, so changing division drops it without anything resetting it.
  const [poolPick, setPoolPick] = useState({ division: '', id: '' });
  const [day, setDay] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [myGames, setMyGames] = useState(false);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const [highlight, setHighlight] = useState<string | null>(null);
  // A changed game rings (1.6 s; a steady 3 s under reduced motion). A game that has just ended keeps its card for as long as
  // the ring lasts so the Final settles in place, then joins the day's list (Club Website Stage 6, S5).
  const { marked: flipped, mark: markFlipped } = usePublicMarks();
  const { marked: settling, mark: markSettling } = usePublicMarks();
  const [clock, setClock] = useState<Date | null>(null);
  // The freshness line (loose ends ask 7): the shared check's last good answer and failures in a row. Until the check first
  // answers, the time is when the page's own data arrived (set with the first clock), so the line never starts empty.
  const [checkStatus, setCheckStatus] = useState<CheckStatus>({ lastGoodAt: null, failures: 0 });
  const previous = useRef(initialData);
  const initialized = useRef(false);
  const pendingHighlight = useRef<string | null | undefined>(undefined);
  const highlightOwnsSelection = useRef(false);
  const appliedFollow = useRef<string | null>(null);
  const rail = useRef<HTMLDivElement>(null);
  const installed = useStandalonePWA();
  const { followedTeamId } = useFollowedTeam(orgSlug, tournamentSlug, !isPreview && installed);

  useEffect(() => {
    // Strict Mode replays mount effects after the URL has already been cleaned. Capture only once.
    if (pendingHighlight.current === undefined) {
      const params = new URLSearchParams(window.location.search);
      pendingHighlight.current = isPreview ? null : params.get('highlightGameId');
      if (params.has('highlightGameId') && !isPreview) {
        params.delete('highlightGameId');
        const rest = params.toString();
        window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}${window.location.hash}`);
      }
    }
  }, [isPreview]);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    fetchPublicTournamentData(orgSlug, tournamentSlug, 'schedule-preview').then(next => {
      if (cancelled) return;
      if (!next) { setFailed(true); return; }
      previous.current = next;
      setData(next);
    }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [orgSlug, tournamentSlug, initialData]);

  // The page checks only on the event's dates, never in the admin preview; the freshness line shows only while it does.
  const checking = !isPreview && isTournamentInProgress(data?.tournament ?? null, zone);
  usePublicTournamentLive({ orgSlug, tournamentSlug, section: 'schedule-preview',
    enabled: checking,
    // A check with failures before any good answer keeps the page's own arrival time.
    onStatus: status => setCheckStatus(shown => ({ lastGoodAt: status.lastGoodAt ?? shown.lastGoodAt, failures: status.failures })),
    onData: next => {
      const before = previous.current?.games ?? [];
      const changed = changedScheduleGameIds(before, next.games);
      const now = new Date();
      const ended = justEndedGameIds(before, next.games, next.organization.requireScoreFinalization ?? true, clock ?? now, now, zone);
      previous.current = next;
      markSettling(ended); // before the new data lands, so the ended game never drops out of its card for a frame
      setData(next); // whole authoritative payload: removed games disappear, new ids appear exactly once
      setClock(now);
      // A game that ends only because its time window closed has no score change, so it rings by being held too.
      markFlipped([...changed, ...ended]);
    },
  });

  // Hydrate device preferences after paint; none enter the HTML cached by the service worker.
  useEffect(() => {
    if (!data || initialized.current) return;
    initialized.current = true;
    const followId = !isPreview && isStandalonePWA() ? readFollowedTeamId(orgSlug, tournamentSlug) : null;
    const now = new Date();
    const pick = scheduleInitialSelection({ ...data, preference: isPreview ? null : getDivisionPref(orgSlug),
      followedTeamId: followId, highlightId: pendingHighlight.current ?? null, today: tournamentToday(undefined, zone), now, timeZone: zone });
    highlightOwnsSelection.current = Boolean(pick.highlight);
    appliedFollow.current = followId;
    setDivision(pick.division);
    setStage(pick.stage);
    setDay(pick.day);
    setHighlight(pick.highlight);
    setClock(now);
    setCheckStatus(shown => (shown.lastGoodAt === null ? { ...shown, lastGoodAt: now.getTime() } : shown));
    if (!isPreview && pick.division && (pick.highlight || followId)) {
      setDivisionPref(orgSlug, data.divisions.find(d => d.id === pick.division)?.name ?? '');
    }
  }, [data, isPreview, orgSlug, tournamentSlug, zone]);

  useEffect(() => {
    if (isPreview || !installed || !data || !followedTeamId || followedTeamId === appliedFollow.current || highlightOwnsSelection.current) return;
    const team = data.teams.find(t => t.id === followedTeamId);
    if (!team) return;
    appliedFollow.current = followedTeamId;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- same-tab and cross-tab follow synchronization
    setDivision(team.divisionId);
    setDivisionPref(orgSlug, data.divisions.find(d => d.id === team.divisionId)?.name ?? '');
  }, [followedTeamId, data, isPreview, installed, orgSlug]);

  useEffect(() => {
    if (!highlight) return;
    const scroll = window.setTimeout(() => {
      document.getElementById(`public-game-${highlight}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
    const clear = window.setTimeout(() => setHighlight(null), 2600);
    return () => { clearTimeout(scroll); clearTimeout(clear); };
  }, [highlight]);

  const today = tournamentToday(undefined, zone);
  const games = useMemo(() => visibleScheduleGames(data?.games ?? [], data?.divisions ?? []), [data]);
  const followed = !isPreview && installed ? data?.teams.find(t => t.id === followedTeamId) : undefined;
  const effectiveStage = !hasRoundRobin(data?.tournament) ? 'playoff' : !hasPlayoffs(data?.tournament) ? 'pool' : stage;
  // The Pool control exists only for one division with two or more pools, in pool play, while "My games" is off.
  const stageSwitch = hasRoundRobin(data?.tournament) && hasPlayoffs(data?.tournament);
  const pools = effectiveStage === 'pool' && !myGames ? divisionPools(data?.divisions ?? [], division) : [];
  const pool = poolPick.division === division && pools.some(p => p.id === poolPick.id) ? poolPick.id : '';
  const selection = useMemo(() => scheduleGames({ games, teams: data?.teams ?? [], divisions: data?.divisions ?? [],
    division, stage: effectiveStage, pool, query, myTeamId: myGames ? followed?.id : null }), [games, data, division, effectiveStage, pool, query, myGames, followed?.id]);
  const effectiveDay = scheduleLandingDay(selection.dates, today, day, Boolean(query.trim() || myGames));
  const datesVisible = selection.dates.length > 1 && !query.trim() && !myGames;
  // The rail only exists once the page has left "Loading", so that moment is a dependency too.
  const ready = Boolean(data && clock);
  useEffect(() => {
    if (ready && datesVisible && selection.dates.length > 5) rail.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [ready, datesVisible, selection.dates.length, effectiveDay]);

  if (failed) return <PublicPage className={styles.schedule}><div className={styles.state} role="alert">The schedule could not be loaded. Please refresh to try again.</div></PublicPage>;
  if (!data || !clock) return <PublicPage className={styles.schedule} role="status">Loading schedule…</PublicPage>;
  const { tournament, divisions, teams } = data;
  if (!tournament || !data.pageEnabled) return <PublicPage className={styles.schedule}><div className={styles.state}>The schedule is not available.</div></PublicPage>;
  // The data layer already lays the tournament's own rule over the organization's.
  const requireFinalization = data.organization.requireScoreFinalization ?? true;
  const allWithheld = divisions.length > 0 && divisions.every(d => d.scheduleVisibility !== 'published');
  const divisionWithheld = Boolean(division && divisions.find(d => d.id === division)?.scheduleVisibility !== 'published');
  const canRegister = isPublicPageEnabled(tournament, 'register') && Boolean(getRegistrationState(tournament, divisions, [], zone).cta);
  const basePath = `/${tournamentSlug}`;
  const gameHref = (id: string) => isPreview ? undefined : orgHref(`${basePath}/schedule/${id}`);
  const names = (g: Game) => gameSideNames(g, id => teams.find(t => t.id === id)?.name ?? 'TBD', fanPlaceholder);
  const divisionName = (g: Game) => divisions.find(d => d.id === g.divisionId)?.name ?? '';
  const round = (g: Game) => g.isPlayoff ? publicGameRound(g) : null;
  // A game the visitor just watched end stays drawn as its card while it rings, so the pill, the bold winner and the fading
  // green edge all happen on one piece that never unmounts; the next moment it joins the list (Stage 6, S5). Never on a first look.
  const heldAsCard = (g: Game, state: ReturnType<typeof publicGameState>): 'final' | 'unofficial' | false =>
    settling.has(g.id) && (state === 'final' || state === 'unofficial') && state;
  const row = (g: Game) => {
    const state = publicGameState(g, requireFinalization, clock, zone);
    const ended = heldAsCard(g, state);
    if (state === 'live' || ended) {
      const when = g.time ? formatTime(g.time) : 'TBD';
      const stakes = getPlayoffStakes(g, games);
      return <PublicLiveCard view={liveCardView(g, names(g), divisionName(g), null, null)} href={gameHref(g.id)} settled={ended || undefined}
        schedule={{ time: when, division: divisionName(g), pool: selection.poolTags.get(g.id), round: round(g) }} foot={stakes?.gold ? stakes.text : undefined} />;
    }
    return <ul className={parts.rows}><PublicGameRow view={gameRowView(g, names(g), divisionName(g), today,
      { state, round: round(g), poolTag: selection.poolTags.get(g.id), schedule: true })}
      href={gameHref(g.id)} /></ul>;
  };
  const gameBlock = (g: Game) => <div key={g.id} id={`public-game-${g.id}`} data-game-id={g.id} data-highlighted={highlight === g.id || undefined}
    data-flipped={flipped.has(g.id) || undefined} className={styles.gameBlock}>{row(g)}</div>;
  // Adjacent rows share one card; headings and live cards break it at their actual time slot.
  // "Up next" names the slot after Live now on game day: only today, and only for a game that has not started (an
  // unscored game whose time has passed is not "next", and a later day already has its date heading).
  const renderGames = (input: Game[], slotHeads = true, upNextToday = false) => {
    const list = slotHeads && effectiveStage === 'playoff' ? groupPoolPlayoffs(input, selection.poolTags) : input;
    const blocks: ReactNode[] = [];
    let rows: Game[] = [];
    let upNextShown = false;
    const flush = () => {
      if (!rows.length) return;
      blocks.push(<div key={`rows-${rows[0].id}`} className={styles.rowGroup}>{rows.map(gameBlock)}</div>);
      rows = [];
    };
    list.forEach((g, index) => {
      const pool = selection.poolTags.get(g.id);
      const prev = list[index - 1];
      const poolHead = slotHeads && effectiveStage === 'playoff' && pool && (pool !== selection.poolTags.get(prev?.id ?? '') || prev?.divisionId !== g.divisionId);
      const state = publicGameState(g, requireFinalization, clock, zone);
      const nextHead = slotHeads && upNextToday && !upNextShown && state === 'upcoming' && (gameStartMs(g, zone) ?? 0) > clock.getTime();
      const card = state === 'live' || Boolean(heldAsCard(g, state));
      if (poolHead || nextHead || card) flush();
      if (poolHead) blocks.push(<PublicSectionHead key={`pool-${g.id}`} title={`${!division ? `${divisionName(g)} · ` : ''}${pool} Playoffs`} />);
      if (nextHead) { upNextShown = true; blocks.push(<PublicSectionHead key={`next-${g.id}`} title="Up next" />); }
      if (card) blocks.push(gameBlock(g));
      else rows.push(g);
    });
    flush();
    return blocks;
  };
  const dayGames = selection.games.filter(g => effectiveDay === 'all' || g.date === effectiveDay || !g.date);
  const dateKeys = [...new Set(dayGames.map(g => g.date || ''))].sort((a, b) => (a || '9999').localeCompare(b || '9999'));
  const activeDivisions = divisions.filter(d => (!division || d.id === division) && d.scheduleVisibility === 'published');
  // The door's sub-line is one division's: the picked one, or the only one; "All divisions" with several says nothing.
  const doorDivision = division || (activeDivisions.length === 1 ? activeDivisions[0].id : '');
  // The band's own "Finished" rule (lib/club-site-home.ts): a finished event never promises games still to come.
  const finished = tournamentFinished(tournament, today, zone);
  const notices = isTournamentInProgress(tournament, zone) ? (data.announcements ?? []).filter(a => a.pinned && !dismissed.has(a.id)) : [];
  const fresh = checking ? freshnessView({ today, failures: checkStatus.failures, timeZone: zone,
    lastGoodAt: checkStatus.lastGoodAt === null ? null : new Date(checkStatus.lastGoodAt).toISOString() }) : null;
  const heldBackDoors = !isPreview && (isPublicPageEnabled(tournament, 'teams') || canRegister) && <PublicLinkList>
    {isPublicPageEnabled(tournament, 'teams') && <PublicDoorRow href={orgHref(`${basePath}/teams`)} label="Teams" />}
    {canRegister && <PublicDoorRow href={orgHref(`${basePath}/register`)} label="Register" />}
  </PublicLinkList>;

  return <PublicPage className={styles.schedule} data-public-schedule-ready>
    {notices.map(a => <aside key={a.id} className={styles.notice} aria-label="Tournament notice"><div><strong>{a.title}</strong><p>{a.body}</p></div>
      <button type="button" className={styles.symbol} aria-label={`Dismiss announcement: ${a.title}`} onClick={() => setDismissed(new Set([...dismissed, a.id]))}><X size={22} aria-hidden /></button></aside>)}
    {allWithheld ? <><div className={styles.state}><h2>{finished ? 'No schedule posted' : 'Schedule coming soon'}</h2><p>{finished ? 'This tournament is finished. The organizer did not post a schedule.' : 'The organizer has not posted the schedule yet.'}</p></div>{heldBackDoors}</> : <>
      <div className={`${parts.tools} ${styles.toolsGrid}`}><div className={styles.controls}>
        <div className={styles.controlRow}>
          <div className={styles.picks}>
            <DivisionPill all="All divisions" options={divisions} value={division} onChange={id => {
              setDivision(id); setQuery(''); setMyGames(false);
              if (!isPreview) setDivisionPref(orgSlug, divisions.find(d => d.id === id)?.name ?? '');
            }} />
            <DivisionPill all="All pools" label="Pool" options={pools} value={pool} onChange={id => setPoolPick({ division, id })} />
          </div>
          <button type="button" className={`${styles.symbol} ${styles.searchToggle}`} aria-label={searchOpen ? 'Close search' : 'Search teams'} aria-expanded={searchOpen} aria-controls="public-schedule-search" onClick={() => { setSearchOpen(!searchOpen); setQuery(''); }}><Search size={22} aria-hidden /></button>
        </div>
        {(stageSwitch || followed) && <div className={styles.controlRow}>
          {stageSwitch && <div className={styles.track} role="group" aria-label="Schedule stage">
            {(['pool', 'playoff'] as const).map(s => <button key={s} type="button" aria-pressed={effectiveStage === s} onClick={() => setStage(s)}>{s === 'pool' ? 'Pool play' : 'Playoffs'}</button>)}
          </div>}
          {followed && <span className={`${parts.appOnly} ${styles.myGamesSlot}`}><button type="button" className={`${styles.symbol} ${styles.myGames}`} aria-label="My games" aria-pressed={myGames} onClick={() => {
            setMyGames(!myGames); setQuery(''); setDivision(followed.divisionId);
            setDivisionPref(orgSlug, divisions.find(d => d.id === followed.divisionId)?.name ?? '');
          }}><Star size={22} aria-hidden /><span className={styles.desktopLabel}>My games</span></button></span>}
          {followed && <span className={`${parts.appOnly} ${styles.calendarSlot}`}><button type="button" className={`${styles.symbol} ${styles.calendarButton}`} aria-label="Add my team's schedule to my calendar" onClick={() => void downloadTeamScheduleICS({ team: followed, games, teams, divisions, tournamentName: tournament.name, orgSlug, tournamentSlug, timeZone: zone, eventMinutes: tournament.settings?.game_duration_minutes })}><CalendarPlus size={22} aria-hidden /><span className={styles.desktopLabel}>Calendar</span></button></span>}
        </div>}
        <input id="public-schedule-search" className={styles.search} data-open={searchOpen || undefined} type="search" aria-label={teamSearchWords(teams)} placeholder={teamSearchWords(teams)} value={query} onChange={e => { setQuery(e.target.value); setMyGames(false); }} />
      </div>
      {!divisionWithheld && datesVisible && <div className={styles.days} data-rail={selection.dates.length > 5 || undefined} role="group" aria-label="Game day" ref={rail}>
        <button type="button" aria-pressed={effectiveDay === 'all'} onClick={() => setDay('all')}>All</button>
        {selection.dates.map(d => <button type="button" key={d} aria-pressed={effectiveDay === d} data-today={d === today || undefined} onClick={() => setDay(d)}>
          {d === today ? 'Today' : formatShortWeekdayDate(d).split(',')[0]}<small>{formatStoredDate(d, { withYear: false, timeZone: zone })}</small>
        </button>)}
      </div>}
      {/* The freshness line: on a phone a row of its own under the day buttons; at a desk on the day buttons' row, at the games
          column's right edge (owner 2026-12-21). The amber sentence sits under it, above the games. */}
      {fresh && <><PublicFreshnessLine view={fresh} className={styles.freshRow} /><PublicFreshnessSay view={fresh} /></>}</div>
      {divisionWithheld ? <div className={styles.state}><h2>{finished ? 'No schedule posted' : 'Division schedule coming soon'}</h2><p>{finished ? 'This tournament is finished. The organizer did not post this division’s schedule.' : 'The organizer has not posted this division’s schedule yet.'}</p></div> : <>
        {effectiveStage === 'playoff' && activeDivisions.filter(d => d.playoffConfig?.format === 'placement').map(d => {
          const standings = computePlacementStandings(games.filter(g => g.divisionId === d.id && g.isPlayoff), teams);
          return standings.some(r => r.teamName) ? <section key={d.id} className={styles.state}><PublicSectionHead title={`Final standings${!division ? ` · ${d.name}` : ''}`} /><ol className={styles.placements}>{standings.map(r => <li key={r.place}><span>{r.place}.</span> {r.teamName ?? 'TBD'}</li>)}</ol></section> : null;
        })}
        {dateKeys.map(date => {
          const dated = dayGames.filter(g => (g.date || '') === date);
          return <section key={date} className={styles.dateGroup}>
            {(effectiveDay === 'all' || !date) && <PublicSectionHead title={date ? date === today ? 'Today' : formatShortWeekdayDate(date) : 'Date to be confirmed'} />}
            {renderGames(dated, true, date === today)}
          </section>;
        })}
        {dayGames.length === 0 && <div className={styles.state}><h2>{query.trim() || myGames ? 'No matching games' : finished ? 'No games posted' : 'No games scheduled'}</h2><p>{query.trim() || myGames ? 'Try another team or clear the search.' : finished ? 'This tournament is finished. No games were posted here.' : 'Games will appear here once the organizer posts them.'}</p></div>}
        {effectiveStage === 'playoff' && !isPreview && hasPublicPlayoffBracket(tournament, divisions, games) && <PublicLinkList><PublicDoorRow href={orgHref(`${basePath}/${SCHEDULE_BRACKET_DOOR.path}`)} label={SCHEDULE_BRACKET_DOOR.label}
          sub={(doorDivision ? playoffDoorSub({ tournament, divisions, games, teams, requireFinalization }, doorDivision, clock, zone) : null) ?? SCHEDULE_BRACKET_DOOR.line} /></PublicLinkList>}
      </>}
    </>}
  </PublicPage>;
}
