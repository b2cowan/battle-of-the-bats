import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import type { GameRowView } from '@/lib/public-game-row';
import type { PublicGameState } from '@/lib/game-status';
import scheduleStyles from './PublicSchedule.module.css';
import RollingNumber from './RollingNumber';
import SettlingStatusPill from './SettlingStatusPill';
import { MARK_WORDS } from '@/lib/place-closures';

/**
 * A row's state: a tournament game's public state, plus the two only the house league's Schedule has (club round Part 4,
 * C7) — a game Postponed (it waits for a new date) and a game Moved (re-dated since families first heard, once the change
 * was sent) — and the club home's Place closed (a rep game whose place the club closed; Club Website Stage 2, K9). All
 * three are amber, the warning ink the house league said them in.
 */
export type GameRowState = PublicGameState | 'postponed' | 'moved' | 'placeClosed';

const STATUS_WORD: Partial<Record<GameRowState, string>> = {
  live: 'Live now', final: 'Final', unofficial: 'Unofficial', cancelled: 'Cancelled', postponed: 'Postponed', moved: 'Moved',
  // A rep game whose place the club closed (Club Website Stage 2, K9), on the club home's band: amber, as Postponed.
  placeClosed: MARK_WORDS.pill,
};

/**
 * A game's status pill, the one set every public page uses (Public page layout standard R9): Live now green, Final
 * neutral, Unofficial, Postponed and Moved amber, Cancelled in the danger colour. A game that has not started has none.
 * `className` places it (a game's page puts Cancelled at its card's top right); the look is always this one.
 */
export function GameStatusPill({ state, className, settle }: { state?: GameRowState; className?: string; settle?: boolean }) {
  const word = state ? STATUS_WORD[state] : undefined;
  if (!state || !word) return null;
  // A live pill that becomes Final under the visitor's eyes settles once (Stage 6, S5); `settle` is for a row that lands as one.
  return <SettlingStatusPill state={state} word={word} className={className} settle={settle} />;
}

export interface MatchupSide {
  name: string;
  score: number | null;
  /** Only once the game is final (or unofficial): the winner bold, the loser soft. A live game passes null (R6). */
  result: 'win' | 'lose' | null;
  /** A bracket slot no team fills yet ("Semifinal 2 winner"): drawn in dim ink. */
  placeholder?: boolean;
  /** The team whose page this is: bold in every state (a team's page puts that team first and bold, ruled 2026-10-30). */
  own?: boolean;
  /** The team's own page, on a row that is not itself a link (a game's page): the name is the link. */
  href?: string;
}

/**
 * ONE GAME, TWO FORMS (Public page layout standard R6; the Schedule's accepted compact recipe, owner 2026-10-29). The
 * head line is the time (and day or round) with the context left, the status pill right; then each team on its own
 * line owning its score, even when the name wraps.
 *
 *   · `form="wide"` (the default) — a wide desk list (Schedule, Playoffs): stacked on a phone, ONE line from 1,024 px on
 *     the 104 · rest · 104 grid for every state, live included.
 *   · `form="stacked"` — any column narrower than 600 px, at every width (the Overview, the bracket, a team's page, a
 *     game's page). `size` picks the compact bracket match (14 / 16 px), a game's page (28 px scores), or that page on a
 *     phone (`lead`: 36 px scores, 18 px names, its note a plain line; One app C4-A); a live game wears
 *     the 3 px green edge inside the row.
 *
 * Optional lines under the teams: `noScore` ("No score yet", or a countdown), `foot` (the stakes, gold as shipped; a
 * game's page passes `footTone="plain"` for its sentences) with `footAction` at its right end (a game's page's Share —
 * a foot line holding only the action is a phone's alone, as Share is), and `place` — the field, with `action` (Directions) as a
 * strip under a hairline OUTSIDE the link, because a link cannot hold a link. `pill={false}` is for a row under a
 * "Live now" heading: the edge says it, the pill would say it twice.
 */
export function ScheduleMatchup({ time, division, pool, round, state, sides, href, noScore, foot, footTone = 'gold',
  footAction, form = 'wide', size, pill = true, place, keepTime = false, settle = false, freshSides }: {
  /** Empty on a stacked result that leads with its context; a wide row always has one ("TBD" at worst). */
  time: string; division: string | null; pool?: string | null; round?: string | null; state?: GameRowState;
  sides: MatchupSide[];
  href?: string; noScore?: ReactNode; foot?: string | null; footTone?: 'gold' | 'plain'; footAction?: ReactNode;
  form?: 'wide' | 'stacked'; size?: 'compact' | 'large' | 'lead'; pill?: boolean;
  place?: { text: string; action?: ReactNode };
  /** A played game keeps its start time on a phone. Only for a page whose games have no page of their own (the house
   *  league's Schedule, a past tournament's record): the tournament Schedule drops it because the game's page holds it. */
  keepTime?: boolean;
  /** A row that LANDS as a Final (the club home's row changes band): its pill settles once on arrival (Stage 6, S5). */
  settle?: boolean;
  /** Which sides a team has JUST filled (a bracket slot's placeholder became a team): they wash once (Stage 6, S5). */
  freshSides?: readonly boolean[];
}) {
  const stacked = form === 'stacked';
  const tone = footTone === 'plain' ? 'plain' : undefined;
  const strip = place?.action != null;
  const body = <>
    <span className={scheduleStyles.gameHead}>
      <span className={scheduleStyles.gameMeta}>
        {/* A stacked result may lead with its context alone (the Overview's Latest results: no time, the pill says Final). */}
        {time && <span className={scheduleStyles.gameTime}>{time}{round && <small className={scheduleStyles.desktopRound}>{round}</small>}</span>}
        <span className={scheduleStyles.gameContext}>{[division, pool].filter(Boolean).join(' · ')}{round && <span className={scheduleStyles.phoneRound}>{division || pool ? ' · ' : ''}{round}</span>}</span>
      </span>
      {pill && <GameStatusPill state={state} settle={settle} />}
    </span>
    <span className={scheduleStyles.gameTeams}>
      {sides.map((side, i) => <Fragment key={`${i}:${side.name}`}>
        {/* Desktop only: the "vs" sits between the two sides, so it is equally close to both. */}
        {i === 1 && <span className={scheduleStyles.gameVs} aria-hidden />}
        <span className={scheduleStyles.gameSide} data-result={side.result ?? undefined} data-placeholder={side.placeholder || undefined}
          data-own={side.own || undefined} data-fresh={freshSides?.[i] || undefined}>
          {side.href && !href ? <Link className={scheduleStyles.gameName} href={side.href}>{side.name}</Link>
            : <span className={scheduleStyles.gameName}>{side.name}</span>}
          {side.score != null && <RollingNumber className={scheduleStyles.gameScore} value={side.score} />}
        </span>
      </Fragment>)}
    </span>
    {noScore && <span className={scheduleStyles.gameNoScore}>{noScore}</span>}
    {footAction ? <span className={`${scheduleStyles.stakes} ${scheduleStyles.footRow}`} data-tone={tone}
      data-action-only={foot ? undefined : true}><span>{foot}</span>{footAction}</span>
      : foot && <span className={scheduleStyles.stakes} data-tone={tone}>{foot}</span>}
    {place && !strip && <span className={scheduleStyles.gamePlace}>{place.text}</span>}
  </>;
  const edge = stacked && state === 'live' ? ` ${scheduleStyles.edge}` : '';
  const cls = `${scheduleStyles.matchLink} ${stacked ? scheduleStyles.stacked : scheduleStyles.wideForm}${strip ? '' : edge}`;
  const row = href
    ? <Link href={href} className={cls} data-state={state} data-size={stacked ? size : undefined} data-keep-time={keepTime || undefined}>{body}</Link>
    : <div className={cls} data-state={state} data-size={stacked ? size : undefined} data-keep-time={keepTime || undefined}>{body}</div>;
  if (!strip) return row;
  return <div className={`${scheduleStyles.withPlace}${edge}`}>
    {row}
    <div className={scheduleStyles.placeStrip}><span>{place.text}</span>{place.action}</div>
  </div>;
}

/**
 * A row of the Schedule's wide game list: the one-line row (`ScheduleMatchup`, form "wide") in the
 * list item the Schedule's day groups and highlight read. The words are lib/public-game-row.ts's (`gameRowView`); this
 * only draws them. `href` (optional) makes the row a door to the game's page; no chevron (R5's game-row exception).
 * The Overview's and a team's page's lists are the stacked form, drawn by each page itself (standard A3, A13).
 */
export function PublicGameRow({ view, href }: { view: GameRowView; href?: string }) {
  return <li className={scheduleStyles.gameRow}>
    <ScheduleMatchup time={view.head} division={view.sub} pool={view.poolTag} round={view.when} state={view.status}
      sides={view.sides} href={href} />
  </li>;
}
