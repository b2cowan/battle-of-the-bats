'use client';
/**
 * components/public/GameActions.tsx — what a visitor came to a game's page to do, on a phone (One app C4-A, ruled
 * 2026-12-30): Add to calendar, Follow, Share, each its symbol AND its word. That is this page's named exception to the
 * phone rule that a secondary action is its symbol alone (PH16): these are what the visitor came for, and a star alone
 * does not say who it follows.
 *
 * FOLLOW lives in the app only (owner 2026-10-28), decided as the page first draws (`.appOnly`), and never on a club's own
 * web address (no one is signed in there). It asks WHO, in a sheet: either team, or the whole tournament. It reads
 * "Following" once one of them is followed. The follows themselves are lib/follow.ts's, as on a team's page and the
 * Overview: one team per tournament on a device nobody is signed in on, so the sheet says which team a new one replaces;
 * a signed-in account keeps both.
 */
import { useState, type ReactNode } from 'react';
import { CalendarPlus, Star } from 'lucide-react';
import BottomSheet from '@/components/admin/BottomSheet';
import { isStandalonePWA, useStandalonePWA } from '@/lib/device';
import { readFollowedTeam, unfollowTeamEverywhere, useAccountFollowedTeamIds, useFollowedTeam } from '@/lib/follow';
import { addGameToCalendar, type GameCalendarEntry } from '@/lib/game-calendar';
import { useTournamentFollowToggle } from '@/lib/hooks/useTournamentFollowToggle';
import { useClientSignedIn } from '@/lib/use-client-signed-in';
import { useClubBase } from '@/lib/use-public-pathname';
import FollowRow from './FollowRow';
import FollowSignInNote from './FollowSignInNote';
import UnfollowConfirmSheet from './UnfollowConfirmSheet';
import parts from './PublicParts.module.css';
import styles from './PublicGamePhone.module.css';

export interface GameFollowChoices {
  orgSlug: string;
  tournamentSlug: string;
  tournamentName: string;
  /** The sides a team already fills. An undecided side ("Semifinal 1 winner") offers no one to follow. */
  teams: { id: string; name: string; divisionId: string }[];
}

export default function GameActions({ calendar, share, follow }: {
  /** Null once the game has started, was called off, or has no day yet. */
  calendar: { entry: GameCalendarEntry; gameHref: string } | null;
  share: ReactNode;
  /** Null once the whole tournament is finished, and on a game that was called off. */
  follow: GameFollowChoices | null;
}) {
  const ownHost = useClubBase()?.ownHost === true;
  const calendarTile = calendar && (
    <button type="button" className={styles.tile} onClick={() => { void addGameToCalendar(calendar.entry, calendar.gameHref); }}>
      <CalendarPlus size={20} aria-hidden />Add to calendar
    </button>
  );
  if (!follow || ownHost) return <div className={styles.tiles} data-game-actions>{calendarTile}{share}</div>;
  return <ActionsWithFollow calendarTile={calendarTile} share={share} follow={follow} />;
}

function ActionsWithFollow({ calendarTile, share, follow }: { calendarTile: ReactNode; share: ReactNode; follow: GameFollowChoices }) {
  const { orgSlug, tournamentSlug, tournamentName, teams } = follow;
  const { followedTeamId, follow: followTeam } = useFollowedTeam(orgSlug, tournamentSlug);
  const accountIds = useAccountFollowedTeamIds(orgSlug, tournamentSlug);
  const inApp = useStandalonePWA();
  const tournament = useTournamentFollowToggle(orgSlug, tournamentSlug, tournamentName, inApp);
  const signedIn = useClientSignedIn(inApp);
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState<GameFollowChoices['teams'][number] | null>(null);

  const isFollowed = (id: string) => followedTeamId === id || accountIds.has(id);
  const following = tournament.following || teams.some(t => isFollowed(t.id));
  // Nobody signed in: the device holds one team here, so a new one takes its place. Said before the tap, by name.
  const held = open && !signedIn && followedTeamId ? readFollowedTeam(orgSlug, tournamentSlug) : null;

  function chooseTeam(team: GameFollowChoices['teams'][number]) {
    if (!isStandalonePWA()) return;
    if (isFollowed(team.id)) { setLeaving(team); return; }
    setOpen(false);
    followTeam(team);
  }

  return <>
    <div className={styles.tiles} data-game-actions>
      {calendarTile}
      <div className={parts.appOnly}>
        <button type="button" className={styles.tile} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
          <Star size={20} fill={following ? 'currentColor' : 'none'} aria-hidden />{following ? 'Following' : 'Follow'}
        </button>
      </div>
      {share}
    </div>
    {tournament.showNudge && <div className={parts.appOnly}>
      <FollowSignInNote className={styles.signInNote} onDismiss={tournament.dismissNudge} />
    </div>}
    <BottomSheet open={open} onClose={() => setOpen(false)} title="Follow">
      <ul className={styles.choices}>
        {teams.map(team => <li key={team.id}>
          <FollowRow name={team.name} followed={isFollowed(team.id)} onToggle={() => chooseTeam(team)}
            says={held && !isFollowed(team.id)
              ? `Their games show on Home and Scores, in place of ${held.name || 'the team you follow now'}`
              : 'Their games show on Home and Scores'} />
        </li>)}
        <li><FollowRow name="The whole tournament" says={tournamentName} followed={tournament.following}
          onToggle={() => { setOpen(false); tournament.toggle(); }} /></li>
      </ul>
    </BottomSheet>
    <UnfollowConfirmSheet open={leaving !== null} teamName={leaving?.name ?? ''} onCancel={() => setLeaving(null)}
      onConfirm={() => {
        if (leaving && isStandalonePWA()) unfollowTeamEverywhere(orgSlug, tournamentSlug, leaving.id);
        setLeaving(null);
        setOpen(false);
      }} />
  </>;
}
