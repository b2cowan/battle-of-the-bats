'use client';
/**
 * components/public/DesktopMyTeamRailCard.tsx
 * Persistent desktop "my team" card for the tournament side rail (J6-042): keeps the
 * followed team's live score / next game / alerts in view on EVERY page, not just
 * home + schedule. Self-gating — fetches only when a team is followed; the rail is
 * already desktop-only (CSS), so this rides that gate. While the event is on it joins the
 * tab's one schedule check (Club Website Stage 6C, S10: it used to read once and never
 * again), and reads the clock every 30 s like the dock, so a game turning live by time shows.
 */
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Star } from 'lucide-react';
import type { Game, PublicTeam } from '@/lib/types';
import { isTournamentInProgress, useFollowedTeam } from '@/lib/follow';
import { isGameLive, gameStartMs, isGameUpcoming, hasNoScoreYet, NO_SCORE_YET, DEFAULT_GAME_DURATION_MINUTES } from '@/lib/game-status';
import { tournamentToday } from '@/lib/timezone';
import { shortMonthDay } from '@/lib/public-date-words';
import { useOrgTimeZone } from '@/components/shared/OrgTimeZoneContext';
import { fetchPublicTournamentData } from '@/lib/public-tournament-client';
import { usePublicTournamentLive } from '@/lib/hooks/usePublicTournamentLive';
import { useVisibleClock } from '@/lib/hooks/useVisibleClock';
import type { PublicTournamentPageData } from '@/lib/public-tournament-data';
import { formatTime } from '@/lib/utils';
import { useOrgHref } from '@/lib/use-public-pathname';
import { tournamentFinished } from '@/lib/club-site-home';
import FollowAlertsToggle from '@/components/public/FollowAlertsToggle';
import styles from './DesktopMyTeamRailCard.module.css';

import { hideOnClubOwnHost } from '@/components/public/hideOnClubOwnHost';

type CardFeed = {
  teams: PublicTeam[]; games: Game[]; tournamentId: string; alertsEnabled: boolean; tournamentOver: boolean;
  inProgress: boolean;
  /** The answer this was read from: an unchanged check hands back the very same one (Stage 6B) and changes nothing. */
  source: PublicTournamentPageData;
};

const readCard = (data: PublicTournamentPageData, timeZone: string): CardFeed => ({
  teams: data.teams ?? [],
  games: data.games ?? [],
  tournamentId: data.tournament?.id ?? '',
  alertsEnabled: !!data.fanAlertsEnabled,
  tournamentOver: !!data.tournament && tournamentFinished(data.tournament, undefined, timeZone),
  inProgress: isTournamentInProgress(data.tournament, timeZone),
  source: data,
});

function DesktopMyTeamRailCard() {
  const zone = useOrgTimeZone(); // the club's own clock, as the layout drew the page
  const params = useParams();
  const orgSlug = (params?.orgSlug as string) || '';
  const tournamentSlug = (params?.tournamentSlug as string) || '';
  const href = useOrgHref(orgSlug);
  const { followedTeamId } = useFollowedTeam(orgSlug, tournamentSlug);

  const [feed, setFeed] = useState<CardFeed | null>(null);

  useEffect(() => {
    if (!followedTeamId || !orgSlug || !tournamentSlug) return;
    let cancelled = false;
    void fetchPublicTournamentData(orgSlug, tournamentSlug, 'schedule-preview').then(data => {
      if (cancelled || !data) return;
      setFeed(readCard(data, zone));
    });
    return () => { cancelled = true; };
  }, [followedTeamId, orgSlug, tournamentSlug, zone]);

  usePublicTournamentLive({
    orgSlug,
    tournamentSlug,
    section: 'schedule-preview',
    enabled: !!followedTeamId && !!feed?.inProgress,
    onData: data => setFeed(previous => previous?.source === data ? previous : readCard(data, zone)),
  });
  // Live and next by the clock (kickoff, the end of the window), re-read every 30 s like the dock's, never while hidden.
  const now = new Date(useVisibleClock(30_000, !!followedTeamId && !!feed?.inProgress));

  if (!followedTeamId || !feed) return null;
  const { teams, games, tournamentId, alertsEnabled, tournamentOver } = feed;
  const team = teams.find(t => t.id === followedTeamId) ?? null;
  if (!team) return null;

  const teamGames = games
    .filter(g => g.status !== 'cancelled' && (g.homeTeamId === team.id || g.awayTeamId === team.id))
    .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? '').localeCompare(b.time ?? ''));
  const today = tournamentToday(undefined, zone);
  const liveGame = teamGames.find(g => isGameLive(g, g.durationMinutes ?? DEFAULT_GAME_DURATION_MINUTES, now, zone)) ?? null;
  const nextGame = !liveGame
    ? teamGames.find(g => g.status === 'scheduled' && (gameStartMs(g, zone) == null ? g.date >= today : isGameUpcoming(g, now, zone))) ?? null
    : null;

  const opponentName = (g: Game) => {
    const oppId = g.homeTeamId === team.id ? g.awayTeamId : g.homeTeamId;
    return teams.find(t => t.id === oppId)?.name ?? (g.homeTeamId === team.id ? g.awayPlaceholder : g.homePlaceholder) ?? 'TBD';
  };
  // A live game nobody has scored yet says so, never an invented 0-0 (D2).
  const liveScore = liveGame && hasNoScoreYet(liveGame) ? NO_SCORE_YET
    : liveGame
    ? `${(liveGame.awayTeamId === team.id ? liveGame.awayScore : liveGame.homeScore) ?? 0}-${(liveGame.awayTeamId === team.id ? liveGame.homeScore : liveGame.awayScore) ?? 0}`
    : null;
  const scheduleHref = href(`/${tournamentSlug}/schedule`);

  return (
    <div className={styles.card}>
      <div className={styles.head}>
        <Star size={13} className={styles.star} fill="currentColor" aria-hidden />
        <span className={styles.name}>{team.name}</span>
      </div>
      {liveGame ? (
        <div className={styles.row}>
          <span className={styles.liveBadge}><span className={styles.liveDot} />LIVE</span>
          <span className={styles.score}>{liveScore}</span>
          <span className={styles.opp}>vs {opponentName(liveGame)}</span>
        </div>
      ) : nextGame ? (
        <div className={styles.row}>
          <span className={styles.nextLabel}>NEXT</span>
          <span className={styles.nextVal}>
            {shortMonthDay(nextGame.date, zone)}
            {nextGame.time ? ` · ${formatTime(nextGame.time)}` : ''}
          </span>
          <span className={styles.opp}>vs {opponentName(nextGame)}</span>
        </div>
      ) : (
        <div className={styles.row}><span className={styles.nextVal}>No upcoming games</span></div>
      )}
      {alertsEnabled && tournamentId && !tournamentOver && (
        <FollowAlertsToggle orgSlug={orgSlug} tournamentSlug={tournamentSlug} team={{ id: team.id, name: team.name }} />
      )}
      <Link href={scheduleHref} className={styles.link}>View schedule</Link>
    </div>
  );
}

// A club's own web address has no signed-in visitors (host-only cookies): this piece is absent there (Club Tier Stage 4e).
export default hideOnClubOwnHost(DesktopMyTeamRailCard);
