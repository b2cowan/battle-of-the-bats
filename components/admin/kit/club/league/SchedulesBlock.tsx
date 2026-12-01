'use client';
/**
 * THE SEASON OVERVIEW'S SCHEDULES (Scheduling, end to end, Stage 2: ruling 9 of 2026-11-27, asks S2·5 and S2·8 ruled the
 * same day; drawing https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC tab 6).
 *
 * Every division's schedule in one table: Division, Teams, Game time, Games, Practices, Schedule, Families told, Changes to
 * send. Amber where something is still to do. A row opens that division's Schedule tab on By team. The Divisions table
 * keeps its own facts and its own door (the division's settings); adding these columns to it would make it too wide.
 *
 * ⚖ FAMILIES TOLD IS A COUNT (S2·5). Publishing a division's schedule is the moment its families are emailed, so a "told"
 * date beside the published date would always repeat it. The column counts the families the schedule reached ("66 of 68",
 * amber when some did not send), and Changes to send counts the changes since that families have not been told about.
 *
 * The rows are the season read's (`schedules`, lib/league-schedule-summary-server.ts), summed on the server by the same
 * rules as By team, so the Overview never reads the whole schedule. Hidden while the season is getting ready (the caller);
 * every reader sees it, and it holds no door that changes anything. Both forms render and the kit's `deskOnly` /
 * `phoneOnly` decide: the kit table on a computer, one frame of rows on a phone.
 */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ClubRow, ClubRowList, ClubSection, LoadFailed, repKit } from '../RepKit';
import { BY_TEAM_WORDS } from '@/lib/league-by-team-words';
import { hoursAWeek } from '@/lib/league-time';
import { formatStoredDate, orgDayKey } from '@/lib/timezone';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import type { DivisionScheduleSummary } from '@/lib/league-team-facts';
import css from './schedule/ByTeam.module.css';
import s from './LeagueSeason.module.css';

const O = BY_TEAM_WORDS.overview;

export default function SchedulesBlock({ seasonId, orgSlug, divisions, summary, finished, onRetry }: {
  seasonId: string;
  orgSlug: string;
  divisions: readonly { id: string; name: string; teamCount: number }[];
  /** The season read's rows by division; null when its summary failed. */
  summary: Record<string, DivisionScheduleSummary> | null;
  /** A finished season: the same facts, no amber (nothing can be done there). */
  finished: boolean;
  onRetry: () => void;
}) {
  const router = useRouter();
  const isPhone = useIsPhone();
  if (!summary) {
    return <ClubSection title={O.title}><LoadFailed title={O.loadFailed} onRetry={onRetry} /></ClubSection>;
  }

  const rows = divisions.map(d => {
    const r = summary[d.id];
    const pub = r?.publishing ?? null;
    const games = r?.games ?? 0;
    const toldShort = !!pub && pub.families != null && pub.reached < pub.families;
    // "None yet" is a division with no games and no game time. A division with games whose time has run out (the read is
    // the time still ahead) says nothing rather than claiming it has none.
    const noTime = r?.gameMinutes === 0 && games === 0;
    return {
      id: d.id, name: d.name, teams: d.teamCount, games,
      gameTime: r?.gameMinutes ? hoursAWeek(r.gameMinutes) : noTime ? O.noTime : null,
      noTime,
      practices: r?.practicesAWeek ? BY_TEAM_WORDS.figures.aWeek(r.practicesAWeek.min, r.practicesAWeek.max) : null,
      schedule: pub ? O.published(formatStoredDate(orgDayKey(pub.publishedAt), { withYear: false })) : games > 0 ? O.draft : null,
      draft: !pub && games > 0,
      told: pub && pub.families != null ? O.told(pub.reached, pub.families) : null,
      toldShort,
      held: pub?.held ?? 0,
    };
  });

  const href = (id: string) => `/${orgSlug}/admin/house-league/seasons/${seasonId}/schedule?division=${encodeURIComponent(id)}&view=team`;
  const none = <span className={repKit.dim}>{O.none}</span>;
  const amber = (on: boolean) => (on && !finished ? css.amber : undefined);

  return (
    <ClubSection title={O.title} list={isPhone}>
      <div className={`${s.tableWrap} ${repKit.deskOnly}`}>
        <table className={repKit.table}>
          <thead>
            <tr>
              <th scope="col">{O.division}</th>
              <th scope="col" className={repKit.num}>{O.teams}</th>
              <th scope="col">{O.gameTime}</th>
              <th scope="col" className={repKit.num}>{O.games}</th>
              <th scope="col">{O.practices}</th>
              <th scope="col">{O.schedule}</th>
              <th scope="col" className={repKit.num}>{O.familiesTold}</th>
              <th scope="col" className={repKit.num}>{O.changesToSend}</th>
              <th scope="col" className={repKit.go}><span className={repKit.srOnly}>{O.open}</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r.id} className={repKit.rowOpens} onClick={() => { if (window.getSelection()?.toString()) return; router.push(href(r.id)); }}>
                <td><Link href={href(r.id)} className={repKit.nameLink} onClick={e => e.stopPropagation()}>{r.name}</Link></td>
                <td className={repKit.num}>{r.teams}</td>
                <td className={amber(r.noTime)}>{r.gameTime ?? none}</td>
                <td className={repKit.num}>{r.games || none}</td>
                <td>{r.practices ?? none}</td>
                <td className={amber(r.draft)}>{r.schedule ?? none}</td>
                <td className={[repKit.num, amber(r.toldShort)].filter(Boolean).join(' ')}>{r.told ?? none}</td>
                <td className={[repKit.num, amber(r.held > 0)].filter(Boolean).join(' ')}>{r.held || none}</td>
                <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* A phone: one frame of rows, each the division, one fact, and on the right the one thing still to do. */}
      <div className={repKit.phoneOnly}>
        <ClubRowList inset label={O.title}>
          {rows.map(r => {
            const todo = r.noTime ? { text: O.noTimePhone, amber: true }
              : r.draft ? { text: O.draft, amber: true }
              : r.held ? { text: O.changes(r.held), amber: true }
              : r.toldShort ? { text: r.told!, amber: true }
              : r.schedule ? { text: r.schedule, amber: false } : null;
            return (
              <ClubRow key={r.id} as="link" href={href(r.id)} title={r.name}
                caption={r.games ? O.gamesCount(r.games) : O.teamsCount(r.teams)}
                trail={todo ? <span className={amber(todo.amber)}>{todo.text}</span> : undefined} chevron />
            );
          })}
        </ClubRowList>
      </div>
    </ClubSection>
  );
}
