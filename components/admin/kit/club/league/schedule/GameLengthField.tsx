'use client';
import ck from '../../ClubKit.module.css';
import g from './GenerateGames.module.css';
import { GENERATE_WORDS as W, type GameLengthFacts } from '@/lib/league-game-generator';

/**
 * EACH GAME (Scheduling end to end Stage 8, S8·GL3 to GL7; drawing tabs 1, 3, 4, 7): the division's game length, in Generate
 * games' step 1 and Generate the rest's first step. "The whole slot" first (today); then only the lengths shorter than the
 * division's longest slot. The line beside it names the start times the pick gives and the time left over, so the window
 * never uses "slot" for two sizes; a saved length no slot can hold any more opens as "The whole slot" and says so.
 * The facts are the parent's (`gameLengthFacts`): the same ones count its rows.
 */
export default function GameLengthField({ id, value, facts, noLongerFits, disabled, onChange }: {
  id: string;
  value: number | null;
  facts: GameLengthFacts;
  /** The saved length no slot holds any more (S8·GL4), said until a length is picked. */
  noLongerFits: number | null;
  disabled?: boolean;
  onChange: (minutes: number | null) => void;
}) {
  return (
    <div className={g.gameLength}>
      <label className={ck.field} htmlFor={id}>
        <span className={ck.label}>{W.eachGameField}</span>
        <select id={id} className={ck.select} value={value ?? ''} disabled={disabled} aria-describedby={`${id}-line`}
          onChange={e => onChange(e.target.value ? Number(e.target.value) : null)}>
          <option value="">{W.wholeSlot}</option>
          {facts.choices.map(m => <option key={m} value={m}>{W.minutes(m)}</option>)}
        </select>
      </label>
      <div id={`${id}-line`} className={g.gameLengthLine} aria-live="polite">
        {noLongerFits != null && value == null
          ? <p className={ck.hint}>{W.noLongerFits(noLongerFits)}</p>
          : facts.lines.map(line => <p key={line} className={ck.hint}>{line}</p>)}
      </div>
    </div>
  );
}
