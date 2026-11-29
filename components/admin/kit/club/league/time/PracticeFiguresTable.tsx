'use client';
import { useId } from 'react';
import clsx from 'clsx';
import { repKit } from '../../RepKit';
import { BY_TEAM_WORDS, startColumnLabels } from '@/lib/league-by-team-words';
import { PRACTICE_FIGURES_WORDS as W, type PracticeFigures, type PracticeTeamFigures } from '@/lib/league-practice-figures';
import bt from '../schedule/ByTeam.module.css';
import p from './PracticeTime.module.css';

/** One figure column, read by the desk table and the phone rows alike: its heading, its value, whether none is a dash
 *  (Weeks off and the start columns, as By team's start columns), and whether it is amber. */
interface FigureColumn {
  key: string; label: string; value: (t: PracticeTeamFigures) => number; dash?: true; amber?: (t: PracticeTeamFigures) => boolean;
}

/**
 * EACH TEAM'S PRACTICES, BEFORE THEY ARE HANDED OUT (Scheduling, end to end, Stage 4; drawing
 * https://claude.ai/artifact/2ikX1f4jjRufXWw4HEqYBg; rulings S4·1–S4·3 in the plan's §5 Stage 4). Drawn as By team draws its
 * table (the kit's `.table`, By team's "Starting at" group heading and phone rows), with three departures by drawing: the
 * group reads "Starting at", Practices comes first (here it is the answer), and a row opens nothing (no chevron, no tint:
 * these practices do not exist yet). Mounted under the result line, OUTSIDE its `aria-live` block, so a reader hears the
 * line change, never the table. Both forms render from one column list; the kit's `deskOnly` / `phoneOnly` decide.
 */
export default function PracticeFiguresTable({ figures }: { figures: PracticeFigures }) {
  const captionId = useId();
  const starts = startColumnLabels({ startColumns: figures.columns });
  const lead: FigureColumn[] = [
    { key: 'practices', label: W.practices, value: t => t.practices, amber: t => t.off },
    ...(figures.anyWeeksOff ? [{ key: 'weeksOff', label: W.weeksOff, value: (t: PracticeTeamFigures) => t.weeksOff, dash: true as const, amber: (t: PracticeTeamFigures) => t.off }] : []),
  ];
  const startCols: FigureColumn[] = starts.map((label, i) => ({ key: `start${i}`, label, value: t => t.starts[i], dash: true }));
  const columns = [...lead, ...startCols];
  /** A figure's words and tone: none is a grey dash where the column says so (By team's), else amber where it is off — so
   *  a team handed no practice reads an amber 0. */
  const none = (c: FigureColumn, t: PracticeTeamFigures) => !!c.dash && !c.value(t);
  const said = (c: FigureColumn, t: PracticeTeamFigures) => (none(c, t) ? BY_TEAM_WORDS.table.none : c.value(t));
  const tone = (c: FigureColumn, t: PracticeTeamFigures, dim: string) => (none(c, t) ? dim : c.amber?.(t) && bt.amber);

  return (
    <div className={p.figures}>
      <p className={p.figCaption} id={captionId}>{W.caption(figures.from, figures.to)}</p>
      <div className={clsx(repKit.tableFrame, repKit.deskOnly, p.figFrame)}>
        <table className={repKit.table} aria-labelledby={captionId}>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className={bt.lead}>{W.team}</th>
              {lead.map(c => <th key={c.key} scope="col" rowSpan={2} className={clsx(repKit.num, bt.lead)}>{c.label}</th>)}
              <th scope="colgroup" colSpan={startCols.length} className={bt.groupHead}>{W.startingAt}</th>
            </tr>
            <tr>{startCols.map(c => <th key={c.key} scope="col" className={clsx(repKit.num, bt.clock)}>{c.label}</th>)}</tr>
          </thead>
          <tbody>
            {figures.teams.map(t => (
              <tr key={t.teamId}>
                <td className={bt.gridName}>{t.name}{t.where && <span className={repKit.cellSub}>{t.where}</span>}</td>
                {columns.map(c => <td key={c.key} className={clsx(repKit.num, tone(c, t, repKit.dim))}>{said(c, t)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className={clsx(bt.rows, repKit.phoneOnly)} aria-labelledby={captionId}>
        {figures.teams.map(t => (
          <li key={t.teamId} className={bt.rowStatic}>
            <span className={bt.rowHead}>{t.name}</span>
            <dl className={bt.facts}>
              {columns.map(c => <div key={c.key}><dt>{c.label}</dt><dd className={clsx(tone(c, t, p.figNone)) || undefined}>{said(c, t)}</dd></div>)}
            </dl>
            {t.where && <span className={bt.next}>{t.where}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
