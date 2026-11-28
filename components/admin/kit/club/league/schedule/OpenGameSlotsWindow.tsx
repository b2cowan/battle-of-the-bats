'use client';
/**
 * OPEN GAME SLOTS — the list behind the figure (Scheduling, end to end, Stage 2, S2·6, owner 2026-11-27 "all as
 * recommended"; drawing https://claude.ai/artifact/8q2vYaR84QfJv858Mc3TJC tab 2). The division's game time from now on
 * that no game holds, earliest first. A read, so everyone who reads the season can open it: it counts and lists them and
 * nothing more. Putting a game into one is Stage 5's, in the game's own form.
 */
import KitDialog, { DialogCancel } from '../../KitDialog';
import { repKit } from '../../RepKit';
import { BY_TEAM_WORDS } from '@/lib/league-by-team-words';
import { dayWords } from '@/lib/calendar-recipe';
import { orgDayKey, utcToZonedInputs } from '@/lib/timezone';
import { formatTimeRange } from '@/lib/utils';
import css from './ByTeam.module.css';

const W = BY_TEAM_WORDS.slots;

export interface OpenSlotRow { slotId: string; startsAt: string; endsAt?: string; place: string }

export default function OpenGameSlotsWindow({ divisionName, slots, waiting, onClose }: {
  divisionName: string;
  slots: readonly OpenSlotRow[];
  /** The division's games waiting for a new date, said ("Rays vs Mets"). */
  waiting: readonly string[];
  onClose: () => void;
}) {
  const clock = (iso: string) => utcToZonedInputs(iso).time;
  const foot = waiting.length === 1 ? W.waiting(waiting[0]) : waiting.length > 1 ? W.waitingMany(waiting.length) : undefined;
  return (
    <KitDialog kind="form" size="medium" eyebrow={divisionName} title={W.title} onClose={onClose}
      footerStart={foot}
      footer={<DialogCancel>{W.close}</DialogCancel>}>
      <p className={css.slotLead}>{W.lead}</p>
      <div className={repKit.tableFrame}>
        <table className={repKit.table}>
          <thead>
            <tr><th scope="col">{W.date}</th><th scope="col">{W.time}</th><th scope="col">{W.place}</th></tr>
          </thead>
          <tbody>
            {slots.map(s => (
              <tr key={s.slotId}>
                <td>{dayWords(orgDayKey(s.startsAt))}</td>
                <td>{formatTimeRange(clock(s.startsAt), s.endsAt ? clock(s.endsAt) : null)}</td>
                <td>{s.place}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </KitDialog>
  );
}
