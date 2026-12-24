'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Flame, Shield, Swords } from 'lucide-react';
import type { PublicTournamentPageData } from '@/lib/public-tournament-data';
import { usePublicTournamentLive } from '@/lib/hooks/usePublicTournamentLive';
import { getDivisionPref, setDivisionPref } from '@/lib/division-cookie';
import { isTournamentInProgress } from '@/lib/follow';
import { qualificationCaption, standingsDivision } from '@/lib/public-standings';
import { competitionShellSignature, nextPlayoffGame } from '@/lib/public-playoffs';
import { buildPlayoffPicture } from '@/lib/playoff-picture';
import { gameDirections, getPlayoffStakes, publicGameRound } from '@/lib/public-game-detail';
import { fanPlaceholder, gameSideNames, liveCardView } from '@/lib/public-game-row';
import { resolveGameVenueLabel } from '@/lib/venue-label';
import { deriveTierChampions } from '@/lib/champions';
import { championCards } from '@/lib/public-host-card';
import { tournamentToday, formatShortWeekdayDate } from '@/lib/timezone';
import { formatTime, formatPoolName } from '@/lib/utils';
import { useOrgHref } from '@/lib/use-public-pathname';
import { TieredBracket } from '@/components/bracket/TieredBracket';
import PublicLiveCard from './PublicLiveCard';
import { ScheduleMatchup } from './PublicGameRow';
import kit from './ClubKit.module.css';
import PublicDisclosure from './PublicDisclosure';
import PublicSectionHead from './PublicSectionHead';
import PublicTournamentState from './PublicTournamentState';
import PublicChampions from './PublicChampions';
import PublicPage from './PublicPage';
import DivisionPill from './DivisionPill';
import styles from './PublicPlayoffs.module.css';
import { tournamentFinished } from '@/lib/club-site-home';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';

interface Props {
  orgSlug: string;
  tournamentSlug: string;
  initialData: PublicTournamentPageData;
  initialNow: string;
}

/** The bracket has exactly one preview home. Shared tournament data refreshes; device preferences hydrate separately. */
export default function PublicPlayoffs({ orgSlug, tournamentSlug, initialData, initialNow }: Props) {
  const zone = useOrgTimeZone(); // the club's own clock, as the server drew the page
  const orgHref = useOrgHref(orgSlug);
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [clock, setClock] = useState(() => new Date(initialNow));
  const [pick, setPick] = useState('');
  const initialized = useRef(false);
  const division = standingsDivision(data.divisions, pick);
  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const remembered = data.divisions.find(d => d.name === getDivisionPref(orgSlug));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- device preference stays outside the cached server HTML
    if (remembered) setPick(remembered.id);
  }, [data.divisions, orgSlug]);
  usePublicTournamentLive({ orgSlug, tournamentSlug, section: 'playoffs',
    enabled: isTournamentInProgress(data.tournament, zone),
    onData: next => {
      setData(next); setClock(new Date());
      if (competitionShellSignature(next) !== competitionShellSignature(data)) router.refresh();
    },
  });

  const tournament = data.tournament;
  if (!tournament || !data.pageEnabled) return <PublicPage data-public-playoffs="unavailable">
    <PublicTournamentState title="Playoffs unavailable" description="The organizer has hidden results and standings for this tournament." />
  </PublicPage>;

  const finished = tournamentFinished(tournament, tournamentToday(clock, zone), zone);
  const requireFinalization = data.organization.requireScoreFinalization ?? tournament.requireScoreFinalization ?? true;
  const games = division ? data.games.filter(game => game.divisionId === division.id && game.isPlayoff) : [];
  const teams = data.teams.filter(team => team.divisionId === division?.id);
  const teamName = (id?: string | null) => teams.find(team => team.id === id)?.name ?? 'TBD';
  const selected = nextPlayoffGame({ games, teams, divisions: data.divisions, divisionId: division?.id ?? '', requireFinalization, now: clock, timeZone: zone });
  const picture = buildPlayoffPicture(tournament, division ? [division] : [], teams, games, data.standingsByDivision,
    teamName, game => resolveGameVenueLabel(game, data.venues), tournamentToday(clock, zone), zone).divisions[0];
  const nextGame = selected.kind === 'live' || selected.kind === 'upcoming' ? selected.game : null;
  const names = nextGame ? gameSideNames(nextGame, teamName, fanPlaceholder) : null;
  const stakes = nextGame ? getPlayoffStakes(nextGame, games) : null;
  const card = nextGame && names ? liveCardView(selected.kind === 'live' ? nextGame : { ...nextGame, homeScore: null, awayScore: null }, names,
    publicGameRound(nextGame), resolveGameVenueLabel(nextGame, data.venues), gameDirections(nextGame, data.venues)) : null;
  if (card && selected.kind === 'upcoming') card.noScore = null;
  const champions = selected.kind === 'champion' ? championCards(deriveTierChampions(games, teams, division ? [division] : [])
    .filter(champion => champion.isTopTier), false) : [];
  const base = orgHref(`/${tournamentSlug}`);
  const qualifier = division ? qualificationCaption(division).replace(/^Top/, 'top') : '';

  return <PublicPage data-public-playoffs-ready data-public-playoffs={games.length ? selected.kind : 'empty'}>
    {division && <div className={styles.controls}>
      <DivisionPill options={data.divisions} value={division.id} onChange={id => {
        const next = data.divisions.find(d => d.id === id);
        if (!next) return;
        setPick(next.id); setDivisionPref(orgSlug, next.name);
      }} />
    </div>}
    {games.length ? <div className={styles.columns}>
      <section className={styles.next} aria-label={selected.kind === 'champion' ? 'Champion' : selected.kind === 'none' ? 'Playoff results' : 'Next playoff game'}>
        {card && nextGame ? <>
          {selected.kind === 'live'
            ? <PublicSectionHead title="Live now" count={1} />
            : <PublicSectionHead title="Up next" />}
          {selected.kind === 'live'
            // A game in play wears the Schedule's live card, so the same game reads the same on both tabs.
            ? <PublicLiveCard view={card} href={`${base}/schedule/${nextGame.id}`} foot={stakes?.gold ? stakes.text : undefined} pill={false}
              schedule={{ time: nextGame.time ? formatTime(nextGame.time) : 'TBD', division: division?.name ?? '', round: publicGameRound(nextGame) }} />
            // The game still to play on the SAME one-line row (standard R6; owner 2026-11-05, Part 3): the time and round
            // left, its day right (the toolbar already names the division), the field under the teams.
            : <div className={kit.list}><ScheduleMatchup href={`${base}/schedule/${nextGame.id}`}
              time={nextGame.time ? formatTime(nextGame.time) : 'TBD'}
              round={[nextGame.bracketLabel, publicGameRound(nextGame)].filter(Boolean).join(' · ') || null}
              division={nextGame.date ? formatShortWeekdayDate(nextGame.date) : 'Date TBD'}
              sides={card.sides.map((side, i) => ({ name: side.name, score: null, result: null,
                placeholder: !(i === 0 ? nextGame.awayTeamId : nextGame.homeTeamId) }))}
              place={{ text: resolveGameVenueLabel(nextGame, data.venues) || 'Location TBD' }} /></div>}
        </> : selected.kind === 'champion' ? <>
          <PublicSectionHead title="Champion" /><PublicChampions cards={champions} />
        </> : <PublicTournamentState title="No upcoming playoff games" description={finished
          ? 'This tournament is finished. The bracket below has the latest results.'
          : 'The bracket below has the latest results. A champion has not been decided.'} compact />}
      </section>
      <section className={styles.bracket} aria-label="Playoff bracket">
        <PublicSectionHead title="Bracket" />
        <TieredBracket games={games} teams={teams} pools={division?.pools ?? []}
          orgSlug={orgSlug} tournamentSlug={tournamentSlug} venues={data.venues} divisions={data.divisions} requireFinalization={requireFinalization} now={clock} />
      </section>
      {picture && <div className={styles.seeding}><PublicDisclosure title="How seeding works" modalOnDesktop
        sub={`${picture.formatLabel}${qualifier ? `, ${qualifier}` : ''}`}>
        <div className={styles.seedBody}>
          {picture.narrative.map(line => <p key={line}>{qualifier.includes('per pool')
            ? line.replace(`top ${picture.teamsQualifying} advancing`, `top ${picture.teamsQualifying} per pool advancing`) : line}</p>)}
          {picture.callouts.length > 0 && <div className={styles.callouts}>{picture.callouts.map(item => {
            const label = item.label === 'Best offense' ? 'Best offence' : item.label === 'Stingiest defense' ? 'Stingiest defence' : item.label;
            const Icon = label === 'Top seed' ? Crown : label === 'Best offence' ? Flame : label === 'Stingiest defence' ? Shield : Swords;
            return <article key={label}><span><Icon size={15} aria-hidden />{label}</span><b>{item.teamName}</b><small>{item.value}</small></article>;
          })}</div>}
          {picture.seeds.length > 0 && <ol className={styles.seeds} aria-label="Playoff seeds">{picture.seeds.map((seed, index) => {
            const cut = index > 0 && picture.seeds[index - 1].qualified && !seed.qualified;
            return <li key={seed.teamId} data-cut={cut || undefined} data-qualified={seed.qualified || undefined}>
              {cut && <span className={styles.cut}>Playoff cut line</span>}
              <span className={styles.seedLine}><b>{seed.seed}</b><span>{seed.teamName}{seed.poolName && <small>{formatPoolName(seed.poolName)}</small>}</span><b>{seed.pts} PTS</b></span>
              <span className={styles.seedStats}>{seed.w}-{seed.l}-{seed.t} · RD {seed.rdRaw > 0 ? '+' : ''}{seed.rdRaw}</span>
            </li>;
          })}</ol>}
          {picture.seeds.at(-1)?.qualified && <p className={styles.endCut}>Playoff cut line</p>}
        </div>
      </PublicDisclosure></div>}
    </div> : <PublicTournamentState title={finished ? 'No playoff bracket to show' : "The bracket isn't set yet"}
      description={finished ? 'This tournament is finished.' : 'The organizer will publish the playoff bracket when it is ready.'} compact />}
  </PublicPage>;
}
