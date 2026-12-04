'use client';
import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import type { DivisionPath, PathDoorKind } from '@/lib/league-path';
import { ClubSection, repKit } from '../../RepKit';
import styles from './SchedulePath.module.css';

/**
 * THE STEPS ON THE SCHEDULE TAB (Scheduling end to end, Stage 7). A division with no games yet reads where it is on the
 * way to its games: time from the club, its game time, its teams published, its games. `divisionPath` (lib/league-path.ts)
 * decides every step's state and door; this only draws it, in the shipped checklist's look. Done steps stay, with the olive
 * check (S7·7), so "2 of 4 done" can be read. A step that waits has a sentence and no button (S7·6).
 *
 * Step one's door depends on who is waiting on whom (S7·1): an owner or an admin gets one button, a league admin gets the
 * Ask for time control (`askControl`, the one the window already has) and a text door for time of their own. Never two
 * buttons in a row. The Tools menu stays for coming back later.
 */
export default function SchedulePath({ path, onDoor, onOwn, askControl }: {
  path: DivisionPath;
  /** A step's button was pressed. `ask` is never reported: its control is `askControl`, which asks by itself. */
  onDoor: (kind: Exclude<PathDoorKind, 'ask'>) => void;
  /** The league admin's "Add your own time" text door. */
  onOwn: () => void;
  /** The Ask for time control, drawn where step one's button sits. */
  askControl: ReactNode;
}) {
  return (
    <ClubSection id="schedule-path" title={path.heading} meta={path.countWords}>
      <ul className={styles.list}>
        {path.steps.map(step => (
          <li key={step.key} className={`${styles.step}${step.state === 'later' ? ` ${styles.later}` : ''}`} data-step={step.key} data-state={step.state}>
            <span
              className={`${styles.tick}${step.state === 'done' ? ` ${styles.tickDone}` : ''}`}
              role="img"
              aria-label={step.state === 'done' ? 'Done' : 'Not done'}
            >
              {step.state === 'done' ? <Check size={13} aria-hidden /> : null}
            </span>
            <span className={styles.text}>
              <span className={styles.title}>{step.title}</span>
              <span className={styles.line}>{step.line}</span>
              {step.ownDoor && (
                <button type="button" className={`${styles.ownDoor} ${repKit.inlineLink}`} onClick={onOwn}>{step.ownDoor.label}</button>
              )}
            </span>
            {step.door && (
              <span className={styles.action}>
                {step.door.kind === 'ask'
                  ? askControl
                  : <button type="button" className="btn btn-outline" onClick={() => onDoor(step.door!.kind as Exclude<PathDoorKind, 'ask'>)}>{step.door.label}</button>}
              </span>
            )}
          </li>
        ))}
      </ul>
      <p className={styles.foot}>{path.closing}</p>
    </ClubSection>
  );
}
