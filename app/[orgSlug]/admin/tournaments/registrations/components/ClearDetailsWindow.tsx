'use client';
/**
 * CLEAR PERSONAL DETAILS — the one question (Online payments, one standard, Stage 3 Session B2, ruling P2; drawing
 * ONLINE_PAYMENTS_STAGE1_P2_DRAWING.html tab 2). The shipped question window over the team's record (`raised`): the title,
 * the lead, what is cleared as a count with the names underneath, what stays, the notes, white Cancel and one lime button.
 * The owing line warns and never blocks (the house rule for unsettled money); the linked line shows only for a team tied to
 * a coach's own account or another club's team. Words: CLEAR_DETAILS_WORDS (claims checked by /legal). The route does the
 * clearing (`…/registrations/[regId]/clear-details`); a refusal keeps the window open with the reason.
 */

import { useState } from 'react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import { Callout } from '@/components/admin/kit/club/RepKit';
import { CLEAR_DETAILS_WORDS as W } from '@/lib/registration-words';
import styles from '../teams-admin.module.css';

export default function ClearDetailsWindow({ teamName, tournamentName, owing, linked, url, onClose, onCleared }: {
  teamName: string;
  tournamentName: string;
  /** What the team still owes, as money words, or null when nothing is owed. */
  owing: string | null;
  linked: boolean;
  /** The route, with `?orgSlug=`. */
  url: string;
  onClose: () => void;
  onCleared: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clear = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(url, { method: 'POST', credentials: 'same-origin' });
      const body = await res.json().catch(() => null) as { error?: string; code?: string } | null;
      // Someone else cleared it a moment ago: the record catches up and the window closes, as it would have (/review B2).
      if (!res.ok && body?.code !== 'cleared') { setError(body?.error || W.errorGeneric); return; }
      await onCleared();
      onClose();
    } catch {
      setError(W.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KitDialog kind="question" raised title={W.title(teamName)} onClose={onClose} busy={busy}
      footer={<>
        <DialogCancel />
        <button type="button" className="btn btn-lime" onClick={() => void clear()} disabled={busy}>{busy ? W.working : W.confirm}</button>
      </>}>
      <p>{W.lead(tournamentName)}</p>
      <h4 className={styles.clearHead}>{W.goesHeading(W.goes.length)}</h4>
      <ul className={styles.clearList}>
        {W.goes.map(item => <li key={item}>{item}</li>)}
      </ul>
      <h4 className={styles.clearHead}>{W.staysHeading}</h4>
      <p>{W.stays}</p>
      {linked && <p>{W.linked}</p>}
      <p className={styles.clearQuiet}>{W.sent}</p>
      {owing && <Callout tone="warn" flush>{W.owing(owing)}</Callout>}
      <p className={styles.clearQuiet}>{W.log}</p>
      {error && <Callout tone="bad" role="alert" flush>{error}</Callout>}
    </KitDialog>
  );
}
