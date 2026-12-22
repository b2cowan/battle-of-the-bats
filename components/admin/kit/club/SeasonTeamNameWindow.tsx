'use client';
/**
 * "TEAM NAME THAT SEASON" — the Change on a past season's page (Club Website Stage 8 follow-ups, Session 5, ruling C3).
 * One field, Save, and "Use today's name" to clear the season's own name so it reads the team's current one again. The caller
 * saves: `save` resolves to null on success, or the words of the refusal. Not drawn; built like the Name window.
 */
import { useState } from 'react';
import KitDialog from './KitDialog';
import ck from './ClubKit.module.css';
import { SEASON_NAME_WORDS as W } from '@/lib/team-rename-words';

export default function SeasonTeamNameWindow({ season, shown, today, onClose, save }: {
  season: string;
  /** The name the season reads now. */
  shown: string;
  /** The team's name today. */
  today: string;
  onClose: () => void;
  /** null clears the season's own name. */
  save: (name: string | null) => Promise<string | null>;
}) {
  const [value, setValue] = useState(shown);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const next = value.trim();
  const ready = next.length > 0 && next.length <= 100 && next !== shown;

  async function go(name: string | null) {
    if (busy) return;
    setBusy(true);
    setError('');
    const refused = await save(name);
    if (refused) { setError(refused); setBusy(false); }
  }

  return (
    <KitDialog
      kind="form"
      title={W.title}
      identity={season}
      onClose={onClose}
      busy={busy}
      footer={(
        <>
          {shown !== today && (
            <button type="button" className="btn btn-ghost" onClick={() => void go(null)} disabled={busy}>{W.useToday}</button>
          )}
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={busy}>{W.cancel}</button>
          <button type="button" className="btn btn-lime" onClick={() => void go(next)} disabled={busy || !ready}>{W.save}</button>
        </>
      )}
    >
      <form className={ck.field} onSubmit={e => { e.preventDefault(); if (ready) void go(next); }}>
        <label className={ck.label} htmlFor="season-team-name-field">{W.field}<span className={ck.required} aria-hidden>*</span></label>
        <input
          id="season-team-name-field" className={ck.input} type="text" enterKeyHint="done" value={value} maxLength={100}
          onChange={e => { setValue(e.target.value); setError(''); }} required autoComplete="off" data-autofocus=""
        />
        <p className={ck.hint}>{W.hint(today)} {value.length} / 100</p>
        {error && <p className={ck.hint} role="alert" style={{ color: 'var(--danger-light)' }}>{error}</p>}
      </form>
    </KitDialog>
  );
}
