import { Calendar } from 'lucide-react';
import type { Game } from '@/lib/types';
import type { PublicTournamentPageData } from '@/lib/public-tournament-data';
import { publicGameDetailView, publicGamePageSignature } from '@/lib/public-game-detail';
import { isPublicPageEnabled } from '@/lib/public-pages';
import { tournamentFinished } from '@/lib/club-site-home';
import { gameCalendarEntry } from '@/lib/game-calendar';
import { orgTimeZone } from '@/lib/timezone';
import { isWithinEventDates } from '@/lib/tournament-phase';
import Countdown from './Countdown';
import DirectionsLink from './DirectionsLink';
import GameActions from './GameActions';
import GameDetailLiveRefresher from './GameDetailLiveRefresher';
import { GameStatusPill, ScheduleMatchup, type MatchupSide } from './PublicGameRow';
import PublicTournamentState from './PublicTournamentState';
import PublicGamePhone from './PublicGamePhone';
import SharePageButton from './SharePageButton';
import ShareScoreButton from './ShareScoreButton';
import PublicPage from './PublicPage';
import InAppFootRows from './InAppFootRows';
import type { PublicFrameHost } from '@/lib/public-frame';
import kit from './ClubKit.module.css';
import parts from './PublicParts.module.css';
import phone from './PublicGamePhone.module.css';
import styles from './PublicGameDetails.module.css';

/** The game page when the organizer hid the Schedule: the state card inside the page's own frame body (Stage 8 Part 3d —
 *  it used to sit in the old global page wrappers, whose top padding cleared a bar the frame no longer has). */
export function PublicGameUnavailable({ homeHref }: { homeHref: string }) {
  return <PublicPage data-public-game data-state="unavailable">
    <PublicTournamentState
      icon={<Calendar size={40} />}
      eyebrow="Schedule"
      title="Schedule unavailable"
      description="The organizer has hidden the schedule for this tournament."
      actions={[{ href: homeHref, label: 'Tournament Home', variant: 'ghost' as const }]}
    />
  </PublicPage>;
}

/** Server-rendered preview body. The route has already applied the public schedule and division gates. */
export default function PublicGameDetails({ game, data, orgSlug, tournamentSlug, orgHref, host = null, timeZone }: {
  game: Game; data: PublicTournamentPageData; orgSlug: string; tournamentSlug: string; orgHref: (path: string) => string;
  /** The host row inside the app (One app C1-B, P3), its door already addressed. */
  host?: PublicFrameHost | null;
  /** The club's zone (`orgTimeZone(org)`): the game's start and the event's days are the club's own clock. Omitted = Toronto. */
  timeZone?: string;
}) {
  const tournament = data.tournament!;
  // The data layer already lays the tournament's own rule over the organization's.
  const requireFinalization = data.organization.requireScoreFinalization ?? true;
  const view = publicGameDetailView(game, { ...data, requireFinalization, timeZone });
  const [away, home] = view.sides;
  const gameHref = orgHref(`/${tournamentSlug}/schedule/${game.id}`);
  const teamLinks = isPublicPageEnabled(tournament, 'teams');
  // Bold and soft only once the game is decided (final or unofficial): a live game keeps both names in full ink (R6).
  const decided = view.hasScore && !view.live;
  const sides: MatchupSide[] = view.sides.map((side, index) => {
    const other = view.sides[1 - index];
    return { name: side.name, score: side.score, placeholder: !side.teamId,
      result: decided && side.score !== other.score ? (side.trailing ? 'lose' : 'win') : null,
      href: side.teamId && teamLinks ? orgHref(`/${tournamentSlug}/teams/${side.teamId}`) : undefined };
  });
  const card = { label: view.state === 'unofficial' ? 'Share this unofficial score' : 'Share this score', menuAlign: 'right' as const, menuPlacement: 'up' as const,
    tournamentName: tournament.name, awayName: away.name, homeName: home.name, awayScore: away.score!, homeScore: home.score!,
    live: view.live, statusLabel: view.stateLabel ?? '', dateLabel: view.date, venueLabel: view.field, gameType: view.round, gameHref };
  const share = view.hasScore ? <ShareScoreButton iconOnly className={styles.share} {...card} /> : null;
  // On a phone ONE Share, for this game (One app C4 ask 5): the time and place until there is a score, then the score, as a
  // link or a picture. The event's own Share in the band steps aside there (TournamentBand).
  const matchup = `${away.name} vs ${home.name}`;
  const phoneShare = view.hasScore
    ? <ShareScoreButton className={phone.tile} wrapClassName={phone.tileWrap} {...card}
      // dot-join-ok: the one line of text a shared score sends with its link, outside the page.
      linkText={`${away.name} ${away.score} – ${home.score} ${home.name} · ${view.stateLabel} · ${tournament.name}`} />
    : <SharePageButton url={gameHref} title={matchup} ariaLabel="Share this game" className={phone.tile}
      text={`${view.cancelled ? 'Cancelled: ' : ''}${matchup}. ${[game.time && view.time, game.date && view.moment.longDate, view.place].filter(Boolean).join(', ')}`} />;
  const phoneActions = <GameActions share={phoneShare}
    calendar={view.moment.calendar ? { gameHref, entry: gameCalendarEntry({ game, awayName: away.name, homeName: home.name, division: view.division,
      round: view.round, minutes: view.minutes, place: view.place, tournamentName: tournament.name, timeZone: timeZone ?? orgTimeZone(null) }) } : null}
    // A finished event has no offer to follow (as its Overview), nor has a game that was called off.
    follow={view.cancelled || tournamentFinished(tournament, undefined, timeZone) ? null : { orgSlug, tournamentSlug, tournamentName: tournament.name,
      teams: view.sides.flatMap(side => side.teamId ? [{ id: side.teamId, name: side.name,
        divisionId: data.teams.find(t => t.id === side.teamId)?.divisionId ?? game.divisionId }] : []) }} />;
  // A GAME'S PAGE (Public page layout standard A11, A12, A14): no back link (the menu goes to the Schedule). A phone (640 px
  // and under) is drawn by moment, by PublicGamePhone; these two cards are every wider screen. There ONE reading order,
  // when and where first; from a 1,200 px window the shared columns put the score card in the main column and when-and-where beside it (placed by CSS, not re-ordered).
  return <PublicPage data-public-game data-state={view.state}>
    <GameDetailLiveRefresher orgSlug={orgSlug} tournamentSlug={tournamentSlug} gameId={game.id}
      initialSignature={publicGamePageSignature(data.games, game.id, requireFinalization, undefined, timeZone)} enabled={tournament.status === 'active' && isWithinEventDates(tournament.startDate, tournament.endDate, undefined, timeZone)} requireFinalization={requireFinalization} />
    <PublicGamePhone view={view} sides={sides} actions={phoneActions} />
    <div className={`${parts.cols} ${styles.cards}`}>
      <section className={styles.whenWhere} aria-label="When and where">
        <div className={styles.timeLine}><h1 className={view.cancelled ? styles.softTime : undefined}>{view.time}</h1>
          {view.cancelled && <GameStatusPill state="cancelled" className={styles.cancelled} />}
          {view.directions && <span className={styles.directionsSlot}><DirectionsLink href={view.directions} name={`Directions to ${view.field}`} /></span>}
        </div>
        <p className={styles.where}>{view.date} · {view.field}</p>
        {view.address && <p className={styles.address}>{view.address}</p>}
        <p className={styles.address}>{view.length}</p>
      </section>
      {/* The score card: the shared game card, large (R6). The round and division head it, said once (A12); Cancelled
          rides the when-and-where card instead, so the score card carries no pill then. */}
      <section className={`${kit.list} ${styles.scoreCard}`} aria-label="Game score">
        <ScheduleMatchup form="stacked" size="large" time="" division={`${view.round} · ${view.division}`} state={view.state}
          pill={!view.cancelled} sides={sides}
          noScore={view.countdown ? <Countdown target={view.countdown} prefix="Starts in " whenPast="Starting soon" /> : view.noScore}
          foot={view.foot} footTone={view.gold ? 'gold' : 'plain'} footAction={share} />
      </section>
    </div>
    {/* P3 (One app C1-B, 2026-12-19): the app draws no website footer, so the host stays as the page's last row there. */}
    <InAppFootRows label={`Who runs ${tournament.name}`} host={host} />
  </PublicPage>;
}

