'use client';
import { useState } from 'react';
import KitDialog, { DialogCancel } from '../../KitDialog';
import { repKit } from '../../RepKit';
import ck from '../../ClubKit.module.css';
import { postGenerate, readReply } from './GenerateGamesWindow';
import { GENERATE_WORDS as W } from '@/lib/league-game-generator';

/**
 * START OVER (Scheduling, end to end, Stage 3: ruling 5 and ask S3·6 of 2026-11-27; drawing tab 4). The kit's question,
 * drawn as Remove division is: how many games go, that nobody has seen them, and what stays (practices, teams, game time).
 * Offered in Tools only for the division picked while it is a draft with games; the server refuses it once the division is
 * published (mig 561), so a page that is behind still cannot remove games families have.
 */
export default function StartOverWindow({ division, games, scored, api, orgQuery, onDone, onClose }: {
  division: { id: string; name: string };
  games: number;
  /** Of them, the games with a score: their scores go too, and the question says so (owner 2026-11-28). */
  scored: number;
  api: string;
  orgQuery: string;
  onDone: (said: string) => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function go() {
    setBusy(true);
    setError(null);
    const { ok, data } = await readReply<{ removed: number }>(await postGenerate(api, orgQuery, division.id, { step: 'start_over' }));
    setBusy(false);
    if (ok && data) { onDone(W.removed(data.removed, division.name)); return; }
    setError(data?.error ?? W.failed);
  }
  return (
    <KitDialog kind="question" title={W.startOverTitle(division.name)} onClose={onClose} busy={busy}
      footerStart={<span>{W.cantUndo}</span>}
      footer={<>
        <DialogCancel>{W.cancel}</DialogCancel>
        <button type="button" className="btn btn-danger" onClick={() => void go()} disabled={busy}>{busy ? W.removing : W.remove(games)}</button>
      </>}>
      {error && <p className={repKit.formError} role="alert">{error}</p>}
      <p className={repKit.lead}>{W.startOverBody(games, division.name)}{scored > 0 && <> {W.startOverScored(scored, games)}</>}</p>
      <p className={ck.hint}>{W.startOverHint(division.name)}</p>
    </KitDialog>
  );
}
