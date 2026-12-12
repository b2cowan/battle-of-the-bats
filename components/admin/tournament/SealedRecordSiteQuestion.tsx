'use client';
/**
 * TAKE A SEALED RECORD OFF THE CLUB'S SITE, OR PUT IT BACK — the one question (Club Website Stage 8 follow-ups, Phase E;
 * owner rulings E1-E4, 2026-12-09). Opened from the record's Permanent record section and from the Tournaments list's
 * Sealed records band (the band is the only door once the tournament is deleted). Asks first, in the kit's question
 * window; the route (app/api/admin/sealed-record-site) is the authority, and its refusal shows in words. Sends nothing.
 */
import { useState } from 'react';
import KitDialog, { DialogCancel } from '@/components/admin/kit/club/KitDialog';
import { adminPost } from '@/components/admin/tournament/adminPost';
import { screenParts } from '@/components/admin/tournament/ScreenParts';
import { SEALED_SITE_WORDS as SW } from '@/lib/tournament-status-words';

const REFUSED = 'Something went wrong. Nothing was changed.';

export default function SealedRecordSiteQuestion({ orgSlug, archiveId, name, to, stillListed, onClose, onDone }: {
  orgSlug: string;
  archiveId: string;
  /** The tournament's name, as the record or the band shows it. */
  name: string;
  /** 'off' takes it off the site; 'on' puts it back. */
  to: 'off' | 'on';
  /** The tournament is Completed, so Past tournaments lists it again as an ordinary finished one (E1). */
  stillListed: boolean;
  onClose: () => void;
  /** The switch landed: re-read. */
  onDone: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function go() {
    setBusy(true);
    setError('');
    try {
      await adminPost(`/api/admin/sealed-record-site?orgSlug=${encodeURIComponent(orgSlug)}`, { archiveId, onSite: to === 'on' }, REFUSED);
    } catch (err) {
      setError(err instanceof Error ? err.message : REFUSED);
      setBusy(false);
      return;
    }
    // The switch landed: a re-read that fails must never read as "Nothing was changed" (/review 2026-12-12). The list
    // says its own load failure.
    await onDone().catch(() => {});
    setBusy(false);
    onClose();
  }

  return (
    <KitDialog
      kind="question"
      title={to === 'off' ? SW.takeOffQuestion(name) : SW.putBackQuestion(name)}
      onClose={() => { if (!busy) onClose(); }}
      busy={busy}
      footer={(
        <>
          <DialogCancel />
          <button type="button" className="btn btn-lime" onClick={() => void go()} disabled={busy}>
            {to === 'off' ? SW.takeOff : SW.putBack}
          </button>
        </>
      )}
    >
      <p>{to === 'off' ? SW.takeOffBody(stillListed) : SW.putBackBody}</p>
      {error && <p className={screenParts.recordBefore} role="alert">{error}</p>}
    </KitDialog>
  );
}
