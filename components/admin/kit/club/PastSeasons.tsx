'use client';
/**
 * ONE TEAM'S PAST SEASONS, the table Past seasons and a team's History both draw (owner 2026-12-25; Club seats Stage 5B, ask
 * 10): a column for each fact, the season's name the link and the whole row its shortcut. On a phone, a row each. History adds
 * the season's record and its tryouts, the two facts its cards carried.
 *
 * No Age group column until the club has checked its age list (`ageGroups` null). Every season here is Closed (name 13).
 */
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { useIsPhone } from '@/lib/hooks/useIsPhone';
import { formatRecord } from '@/lib/coach-season-record';
import { PAST_SEASON_WORDS as W } from '@/lib/past-season-words';
import { hasDecidedGames } from '@/lib/team-season-figures';
import type { RepPastProgramYear, RepTeamHistoryYear } from '@/lib/types';
import { ClubRow, ClubRowList, RepChip, openRowLink, repKit } from './RepKit';
import css from './PastSeasons.module.css';

export type AgeGroups = Record<string, string | null> | null;
type Season = RepPastProgramYear | RepTeamHistoryYear;
const historyOf = (y: Season) => ('wins' in y ? y : null);
const recordOf = (y: Season) => {
  const h = historyOf(y);
  const tally = h && { w: h.wins, l: h.losses, t: h.ties };
  return tally && hasDecidedGames(tally) ? formatRecord(tally) : null;
};

export const ClosedChip = () => <RepChip>{W.closed}</RepChip>;

export default function PastSeasons({ teamName, years, ageGroups, hrefOf, withRecord = false }: {
  teamName: string; years: readonly Season[]; ageGroups: AgeGroups; hrefOf: (id: string) => string;
  /** The record and tryouts columns (a team's own History). */
  withRecord?: boolean;
}) {
  const isPhone = useIsPhone();
  const label = `${teamName}, past seasons`;
  const withTryouts = withRecord && years.some(y => (historyOf(y)?.tryoutTotal ?? 0) > 0);
  const tryouts = (y: Season) => { const h = historyOf(y); return W.accepted(h?.tryoutTotal ?? 0, h?.tryoutAccepted ?? 0); };

  if (isPhone) {
    return (
      <ClubRowList label={label}>
        {years.map(y => {
          const more = withRecord ? [recordOf(y), (historyOf(y)?.tryoutTotal ?? 0) > 0 ? `${tryouts(y)} at tryouts` : null].filter(Boolean).join(', ') : '';
          return (
            <ClubRow key={y.id} as="link" href={hrefOf(y.id)} chevron
              // The year shows only when the season's name doesn't already say it.
              title={<>{y.name}{!y.name.includes(String(y.year)) && <span className={css.quietYear}>{y.year}</span>}</>}
              caption={<>
                {y.playedAs && <span className={css.line}>{W.playedAs(y.playedAs)}</span>}
                {/* dot-join-ok: the age group and the players (two items; owner 2026-12-25) */}
                {[ageGroups?.[y.id], W.rosterCount(y.rosterCount)].filter(Boolean).join(' · ')}
                {more && <span className={css.line}>{more}</span>}
              </>}
              trail={<ClosedChip />} />
          );
        })}
      </ClubRowList>
    );
  }
  return (
    <div className={repKit.tableFrame}>
      <table className={`${repKit.table} ${css.table}${withRecord ? ` ${css.tableWithRecord}` : ''}`} aria-label={label}>
        <colgroup>
          <col />
          <col className={css.year} />
          {ageGroups && <col className={css.age} />}
          <col className={css.players} />
          {withRecord && <col className={css.record} />}
          {withTryouts && <col className={css.tryouts} />}
          <col className={css.status} />
          <col className={css.go} />
        </colgroup>
        <thead>
          <tr>
            <th scope="col">Season</th>
            <th scope="col">Year</th>
            {ageGroups && <th scope="col">Age group</th>}
            <th scope="col" className={repKit.num}>{W.players}</th>
            {withRecord && <th scope="col" className={repKit.num}>{W.record}</th>}
            {withTryouts && <th scope="col">Tryouts</th>}
            <th scope="col">Status</th>
            <th scope="col" className={repKit.go}><span className={repKit.srOnly}>Open</span></th>
          </tr>
        </thead>
        <tbody>
          {years.map(y => (
            <tr key={y.id} className={repKit.rowOpens} onClick={openRowLink}>
              <td>
                <Link href={hrefOf(y.id)} className={repKit.nameLink}>{y.name}</Link>
                {y.playedAs && <span className={repKit.cellSub}>{W.playedAs(y.playedAs)}</span>}
              </td>
              <td>{y.year}</td>
              {ageGroups && <td>{ageGroups[y.id] ?? '—'}</td>}
              <td className={repKit.num}>{y.rosterCount}</td>
              {withRecord && <td className={repKit.num}>{recordOf(y) ?? '—'}</td>}
              {withTryouts && <td>{tryouts(y)}</td>}
              <td><ClosedChip /></td>
              <td className={repKit.go}><ChevronRight size={16} aria-hidden /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
