'use client';
/**
 * THE RENAME WINDOW (Club Website Stage 8 follow-ups, Session 5; drawing tab 4, rulings C1 to C3).
 *
 * A team's name is no longer a field that saves as you type. It is read on the page and changed here, in one act that also
 * says what each season will read: the running season's choice is ALWAYS on screen and comes ticked by the door that opened
 * the window (the new name from the team page, the old name from Start next season); closed seasons keep the names they
 * were played under; a box reaches back for a spelling mistake and touches only the seasons that read the name being
 * replaced. A coach who runs their own team gets this same window. The caller saves: `save` resolves to null on success, or
 * the words of the refusal, shown in the window.
 */
import { useState } from 'react';
import KitDialog from './KitDialog';
import ck from './ClubKit.module.css';
import { repKit } from './RepKit';
import { RENAME_WORDS as W } from '@/lib/team-rename-words';
import { renamePreview, type RenameChoices, type RenameSeason } from '@/lib/season-team-name';

export default function RenameTeamWindow({ identity, hint, current, maxLength, seasons, runningDefault, save, onClose }: {
  /** The line under the title (the team's name, and for a coach who is not the owner who may change it). */
  identity: string;
  hint: string;
  /** The team's name today. */
  current: string;
  maxLength: number;
  seasons: readonly RenameSeason[];
  /** Which running-season choice comes ticked: 'new' from the team page, 'old' from Start next season. */
  runningDefault: 'new' | 'old';
  save: (name: string, choices: RenameChoices) => Promise<string | null>;
  onClose: () => void;
}) {
  // What the team was called when the window opened: a save that refreshes the page moves `current` under an open window.
  const [was] = useState(current);
  const [value, setValue] = useState(current);
  const [choice, setChoice] = useState<'new' | 'old'>(runningDefault);
  const [fixPast, setFixPast] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const next = value.trim();
  const ready = next.length > 0 && next.length <= maxLength && next !== was.trim();
  const preview = renamePreview({ name: was }, seasons);
  const running = preview.running;
  // What closed seasons keep: with the box ticked, the ones reading the old name move, so say only what stays.
  const keeping = preview.closed.filter(c => !(fixPast && c.reads === was));
  const shown = keeping.slice(0, 3);

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    const refused = await save(next, { runningKeepsOld: running ? choice === 'old' : false, fixPast: fixPast && preview.fixable > 0 });
    if (refused) { setError(refused); setBusy(false); }
    // On success the caller closes the window; `busy` stays on until it does.
  }

  return (
    <KitDialog
      kind="form"
      title={W.title}
      identity={identity}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.cancel}</button>
          <button type="button" className="btn btn-lime" onClick={() => void submit()} disabled={busy || !ready}>{busy ? W.saving : W.save}</button>
        </>
      )}
    >
      <form onSubmit={e => { e.preventDefault(); void submit(); }}>
        <div className={ck.field}>
          <label className={ck.label} htmlFor="rename-team-field">{W.field}<span className={ck.required} aria-hidden>*</span></label>
          <input
            id="rename-team-field" className={ck.input} type="text" value={value} maxLength={maxLength}
            onChange={e => { setValue(e.target.value); setError(''); }} required autoComplete="off" data-autofocus=""
          />
          <p className={ck.hint}>{hint} {value.length} / {maxLength}</p>
        </div>

        {running && (
          <fieldset className={repKit.rollChoices}>
            <legend className={repKit.carryLabel}>{W.runningLabel(running.name)}</legend>
            <div className={repKit.carry}>
              {(['new', 'old'] as const).map(which => (
                <label key={which} className={`${repKit.carryRow} ${choice === which ? repKit.carryRowOn : ''}`}>
                  <input type="radio" name="renameRunning" checked={choice === which} onChange={() => setChoice(which)} />
                  <span className={repKit.carryText}><b>{which === 'new' ? W.newName(next) : W.oldName(running.reads)}</b></span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {shown.length > 0 && (
          <div className={repKit.carryNote}>
            {shown.map(c => <div key={c.name}>{W.keeps(c.name, c.reads)}</div>)}
            {keeping.length > shown.length && <div>{W.keepsMore}</div>}
          </div>
        )}

        {preview.fixable > 0 && (
          <label className={repKit.carryRow}>
            <input type="checkbox" checked={fixPast} onChange={e => setFixPast(e.target.checked)} />
            <span className={repKit.carryText}><b>{W.fixBox(was)}</b><span className={repKit.carryNote}>{W.fixNote}</span></span>
          </label>
        )}
        {error && <p className={ck.hint} role="alert" style={{ color: 'var(--danger-light)' }}>{error}</p>}
      </form>
    </KitDialog>
  );
}
