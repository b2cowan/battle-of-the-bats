'use client';
/**
 * BY TEAM — A HOUSE LEAGUE DIVISION, ONE ROW A TEAM (Scheduling, end to end, Stage 2: ruling 1 of 2026-11-27 and asks
 * S2·1, S2·2, S2·7, S2·9 ruled the same day; drawing https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC tabs 1–5).
 *
 * The facts are lib/league-team-facts.ts's, which reads Schedule health's own numbers; the columns are
 * `byTeamColumns`'s, which the Excel sheet reads too: this view only draws them. Games, Home, Away, Opponents ("5 of 5"),
 * the games at each start time under one "Games starting at" heading (S2·1), Practices, Next game and Against. Played
 * joins from the first game played, Postponed while a game waits for a new date, and Next game and Against go once nothing
 * is ahead (S2·2). A figure that is off is amber; a finished season reads with no amber, because nothing can be done there.
 *
 * The whole row opens the team's season (the page's `onOpenTeam`: List with that team picked on a computer, Week on a
 * phone, which has no List). The name is the row's door and one chevron ends it, as every kit table has it.
 * Both forms render and the stylesheet decides (the kit's `deskOnly` / `phoneOnly`): the kit table on a computer, one
 * frame of hairlined rows on a phone.
 */
import { ChevronDown, ChevronRight, Users } from 'lucide-react';
import { EmptyCard, repKit } from '../../RepKit';
import { BY_TEAM_WORDS, byTeamColumns, type ByTeamColumn } from '@/lib/league-by-team-words';
import { pairKey, type LeagueDivisionFacts, type LeagueTeamFacts } from '@/lib/league-team-facts';
import css from './ByTeam.module.css';

const W = BY_TEAM_WORDS.table;
/** Class names, the falsy ones dropped. */
const cls = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');

export function ByTeamEmpty({ divisionName }: { divisionName: string }) {
  return (
    <EmptyCard icon={<Users size={28} aria-hidden />} title={BY_TEAM_WORDS.empty.title(divisionName)}>
      {BY_TEAM_WORDS.empty.body}
    </EmptyCard>
  );
}

export default function ByTeamView({ facts, divisionName, teamName, finished, onOpenTeam }: {
  facts: LeagueDivisionFacts;
  divisionName: string;
  teamName: (id: string) => string;
  /** A finished season reads in place, locked: the same figures with no amber. */
  finished: boolean;
  onOpenTeam: (teamId: string) => void;
}) {
  const columns = byTeamColumns(facts, teamName);
  const startCols = columns.filter(c => c.start);
  const amber = (off: boolean) => off && !finished && css.amber;
  /** A cell's words: a dash for an empty or zero figure where the column says so. */
  const said = (c: ByTeamColumn, t: LeagueTeamFacts) => {
    const v = c.value(t);
    return c.dash && !v ? W.none : v;
  };
  const open = (teamId: string) => () => { if (window.getSelection()?.toString()) return; onOpenTeam(teamId); };

  const desk = (
    <div className={cls(repKit.tableFrame, repKit.deskOnly)}>
      <table className={repKit.table} aria-label={W.label(divisionName)}>
        <thead>
          <tr>
            <th scope="col" rowSpan={2} className={css.lead}>{W.team}</th>
            {columns.map(c => c.start
              ? c === startCols[0] && <th key="starting" scope="colgroup" colSpan={startCols.length} className={css.groupHead}>{W.startingAt}</th>
              : <th key={c.key} scope="col" rowSpan={2} className={cls(c.num && repKit.num, css.lead)}>{c.label}</th>)}
            <th scope="col" rowSpan={2} className={cls(repKit.go, css.lead)}><span className={repKit.srOnly}>{W.open}</span></th>
          </tr>
          <tr>
            {startCols.map(c => <th key={c.key} scope="col" className={cls(repKit.num, css.clock)}>{c.label}</th>)}
          </tr>
        </thead>
        <tbody>
          {facts.teams.map(t => (
            <tr key={t.teamId} className={repKit.rowOpens} onClick={open(t.teamId)}>
              <td>
                <button type="button" className={cls(repKit.nameButton, repKit.nameLink)}
                  onClick={e => { e.stopPropagation(); onOpenTeam(t.teamId); }}>{t.name}</button>
              </td>
              {columns.map(c => (
                <td key={c.key} className={cls(c.num && repKit.num, c.dash && !c.value(t) ? repKit.dim : amber(!!c.off?.(t)))}>{said(c, t)}</td>
              ))}
              <td className={repKit.go}><span className={repKit.goLink} aria-hidden><ChevronRight size={16} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const facing = columns.filter(c => !c.line);
  const phone = (
    <ul className={cls(css.rows, repKit.phoneOnly)} aria-label={W.label(divisionName)}>
      {facts.teams.map(t => (
        <li key={t.teamId}>
          <button type="button" className={css.row} onClick={() => onOpenTeam(t.teamId)}>
            <span className={css.rowHead}>{t.name}<ChevronRight size={16} aria-hidden /></span>
            <dl className={css.facts}>
              {facing.map(c => <div key={c.key}><dt>{c.label}</dt><dd className={amber(!!c.off?.(t)) || undefined}>{said(c, t)}</dd></div>)}
            </dl>
            {t.next && (
              <span className={css.next}>{W.next} <b>{columns.find(c => c.key === 'next')?.value(t)}</b> {columns.find(c => c.key === 'against')?.value(t)}</span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {desk}
      {phone}
      <details className={css.fold}>
        <summary className={css.foldSummary}><ChevronDown size={14} aria-hidden className={css.foldChevron} />{BY_TEAM_WORDS.whoPlaysWhom}</summary>
        <WhoPlaysWhomTable facts={facts} finished={finished} className={css.foldBody} />
      </details>
    </>
  );
}

/** Who plays whom: how often each pair meets, a pair meeting far less than the rest amber. The fold above, and Generate
 *  games' drafts (Stage 3, the drawing's c7), read the same grid. */
export function WhoPlaysWhomTable({ facts, finished, className }: { facts: LeagueDivisionFacts; finished: boolean; className?: string }) {
  const lowPairs = new Set(facts.lowPairs);
  const amber = (off: boolean) => off && !finished && css.amber;
  return (
    <div className={cls(repKit.tableFrame, className)}>
      <table className={cls(repKit.table, css.grid)}>
        <thead>
          <tr>
            <th scope="col">{BY_TEAM_WORDS.timesTheyMeet}</th>
            {facts.teams.map(t => <th key={t.teamId} scope="col">{t.name}</th>)}
          </tr>
        </thead>
        <tbody>
          {facts.teams.map(row => (
            <tr key={row.teamId}>
              <td className={css.gridName}>{row.name}</td>
              {facts.teams.map(col => col.teamId === row.teamId
                ? <td key={col.teamId} className={repKit.dim}>{W.none}</td>
                : <td key={col.teamId} className={amber(lowPairs.has(pairKey(row.teamId, col.teamId))) || undefined}>{row.meetings[col.teamId]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
