'use client';
/**
 * THE FOUR FIGURES UNDER THE SEASON SCHEDULE'S TOOLBAR (Scheduling, end to end, Stage 2: ruling 2 of 2026-11-27 and asks
 * S2·2, S2·6, S2·7 ruled the same day; drawing https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC tabs 1–5).
 *
 * Games (Played, "19 of 38", from the first game played), Each team, Open game slots, Practices: the club schedule page's
 * joined band (`JoinedBand`, used from where it lives in the club's schedule parts), across, once the division has games,
 * on every view. Open game slots opens their list while there are any; Practices opens Practice time for someone who runs
 * the season. The things that need a look stay on the Schedule health button, which already counts them.
 *
 * ⚖ On a phone the figures are rows in their own white frame (the portal's phone rule; Sponsorships' phone band is the
 * shipped pattern), and only on By team (S2·7): above Week and Month they cost about 180px of an 844px screen.
 */
import { ClubRow, ClubRowList, repKit } from '../../RepKit';
import { JoinedBand } from '../../schedules/ScheduleParts';
import { BY_TEAM_WORDS } from '@/lib/league-by-team-words';
import type { LeagueDivisionFacts } from '@/lib/league-team-facts';
import { OPEN_TIMES_WORDS } from '@/lib/league-open-times';
import css from './ByTeam.module.css';

const F = BY_TEAM_WORDS.figures;

export default function ScheduleFigures({ facts, divisionName, openSlots, slotsFailed = false, canRun, finished, phoneRows, onOpenSlots, onOpenPractices }: {
  facts: LeagueDivisionFacts;
  divisionName: string;
  /** The division's game slots from now on that no game holds and no booking made by hand uses (S5·3c). */
  openSlots: number;
  /** The slots could not be read (S5·5): a dash with "Couldn't be read", never a 0. */
  slotsFailed?: boolean;
  /** Runs the season: Practices opens Practice time. */
  canRun: boolean;
  /** A finished season: the same figures, no amber. */
  finished: boolean;
  /** Draw the phone's rows (By team only, S2·7). */
  phoneRows: boolean;
  onOpenSlots: () => void;
  onOpenPractices: () => void;
}) {
  const aWeek = facts.practicesAWeek ? F.aWeek(facts.practicesAWeek.min, facts.practicesAWeek.max) : null;
  const tiles = [
    facts.anyPlayed
      ? { key: 'games', label: F.played, value: F.ofN(facts.played, facts.games) }
      : { key: 'games', label: F.games, value: String(facts.games) },
    { key: 'each', label: F.eachTeam, value: F.range(facts.eachTeam.min, facts.eachTeam.max), amber: !finished && facts.teams.some(t => t.off.games) },
    slotsFailed
      ? { key: 'slots', label: F.openSlots, value: <>–<span className={css.figureNote}>{OPEN_TIMES_WORDS.figureFailed}</span></>, quiet: true }
      : { key: 'slots', label: F.openSlots, value: String(openSlots), onOpen: openSlots > 0 ? onOpenSlots : undefined },
    { key: 'practices', label: F.practices, value: aWeek ?? F.noPractices, quiet: !aWeek, onOpen: canRun ? onOpenPractices : undefined },
  ];

  return (
    <>
      <div className={`${css.figures} ${repKit.deskOnly}`}>
        <JoinedBand across label={F.label(divisionName)} tiles={tiles} />
      </div>
      {phoneRows && (
        <div className={`${css.figures} ${repKit.phoneOnly}`}>
          <ClubRowList label={F.label(divisionName)}>
            {tiles.map(t => {
              const trail = <span className={[css.figure, t.amber && css.amber, t.quiet && css.figureQuiet].filter(Boolean).join(' ')}>{t.value}</span>;
              return t.onOpen
                ? <ClubRow key={t.key} as="button" onClick={t.onOpen} title={t.label} trail={trail} chevron />
                : <ClubRow key={t.key} title={t.label} trail={trail} />;
            })}
          </ClubRowList>
        </div>
      )}
    </>
  );
}
