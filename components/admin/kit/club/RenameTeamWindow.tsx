'use client';
/**
 * THE RENAME WINDOW (Club Website Stage 8 follow-ups, Session 5; trimmed 2026-12-11 by the owner's ruling in
 * lib/season-team-name.ts). A team's name is read on the page and changed here, in one act: the new name. It names THIS year's
 * team; closed seasons keep the names they were played under, and one quiet line says so. No running-season choice and no
 * reach into past seasons: a past season is renamed from its own page. A coach who runs their own team gets this same window.
 * The caller saves: `save` resolves to null on success, or the words of the refusal, shown in the window.
 */
import { useState } from 'react';
import KitDialog from './KitDialog';
import ck from './ClubKit.module.css';
import { repKit } from './RepKit';
import { RENAME_WORDS as W } from '@/lib/team-rename-words';

export default function RenameTeamWindow({ identity, hint, current, maxLength, hasPastSeasons, save, onClose }: {
  /** The line under the title (the team's name, and for a coach who is not the owner who may change it). */
  identity: string;
  hint: string;
  /** The team's name today. */
  current: string;
  maxLength: number;
  /** The team has a closed season: say that it keeps its name. */
  hasPastSeasons: boolean;
  save: (name: string) => Promise<string | null>;
  onClose: () => void;
}) {
  // What the team was called when the window opened: a save that refreshes the page moves `current` under an open window.
  const [was] = useState(current);
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const next = value.trim();
  const ready = next.length > 0 && next.length <= maxLength && next !== was.trim();

  async function submit() {
    if (!ready || busy) return;
    setBusy(true);
    setError('');
    const refused = await save(next);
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
            id="rename-team-field" className={ck.input} type="text" enterKeyHint="done" value={value} maxLength={maxLength}
            onChange={e => { setValue(e.target.value); setError(''); }} required autoComplete="off" data-autofocus=""
          />
          <p className={ck.hint}>{hint} {value.length} / {maxLength}</p>
        </div>
        {hasPastSeasons && <p className={repKit.carryNote}>{W.pastKeep}</p>}
        {error && <p className={ck.hint} role="alert" style={{ color: 'var(--danger-light)' }}>{error}</p>}
      </form>
    </KitDialog>
  );
}
