'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import styles from '@/app/[orgSlug]/coaches/coaches.module.css';
import own from './AwardShareWindow.module.css';
import QuestionShell, { QuestionCancel } from '@/components/coaches/QuestionShell';
import {
  AWARD_SHARE_WORDS as W, awardPictureData, awardPictureFileName, awardPictureName, generateAwardPictureBlob,
  type AwardPictureSource, type AwardShareLook,
} from '@/lib/award-share-picture';
import { loadPictureLogo, pictureLook } from '@/lib/share-picture-look';
import { canShareImageFiles, shareScoreImage } from '@/lib/share-card';
import { noteNamesWarning, otherPlayersNamedInNote } from '@/lib/award-note-names';

/**
 * "Share this award" (Coach Awards and Goals Stage 4; drawing "Award Share Picture" tab 3). The 1080 × 1080 picture,
 * made HERE in the coach's browser and shown as the preview — the preview IS the picture that goes, so what the coach
 * sees is exactly what is sent (legal must 2) — then handed to the device's share sheet, or saved where it has none.
 * Nothing is stored, nothing has an address, FieldLogicHQ sends nothing (the rule: lib/share-picture-look.ts header).
 *
 * ⚖ The note is off when the window opens and the row is absent for an award with no note (R2). Ticked, the picture is
 * made again with the note word for word; a note that names another rostered player warns, never refuses (L2).
 * ⚖ The button follows what the device can do (D4): Share where the browser can share a picture file, else Save picture.
 *
 * ⚠ RAISED over the Edit award window (KitDialog's one-form-over-another layer): mount it BESIDE that window, never in its
 * body. Escape, × and Back close this one and leave the coach's typing below untouched.
 */
export default function AwardShareWindow({
  source, look, roster, raised, onClose,
}: {
  source: AwardPictureSource & { playerId: string };
  look: AwardShareLook;
  /** The team's current players, for the note's name check (first names only are read). */
  roster: readonly { id: string; firstName: string }[];
  raised?: boolean;
  onClose: () => void;
}) {
  const hasNote = !!source.note?.trim();
  const [includeNote, setIncludeNote] = useState(false);
  const [png, setPng] = useState<{ blob: Blob; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [canShare] = useState(canShareImageFiles);
  const logo = useRef<Promise<HTMLImageElement | null> | null>(null);
  const colours = useMemo(() => pictureLook(look.teamColour, look.clubColour), [look.teamColour, look.clubColour]);

  // (Re)make the picture whenever the note is ticked or unticked. The logo is fetched once per window.
  useEffect(() => {
    let off = false;
    let made: string | null = null;
    setPng(null);
    setFailed(false);
    logo.current ??= loadPictureLogo(look.logoSrc);
    (async () => {
      try {
        const img = await logo.current;
        const blob = await generateAwardPictureBlob(awardPictureData(source, includeNote), colours, img);
        if (off) return;
        made = URL.createObjectURL(blob);
        setPng({ blob, url: made });
      } catch {
        if (!off) setFailed(true);
      }
    })();
    return () => { off = true; if (made) URL.revokeObjectURL(made); };
  }, [includeNote, source, colours, look.logoSrc]);

  const named = hasNote && includeNote
    ? otherPlayersNamedInNote(source.note ?? '', roster, { id: source.playerId, firstName: source.firstName })
    : [];
  const warning = noteNamesWarning(named);

  async function send() {
    if (!png || busy) return;
    setBusy(true);
    try {
      const outcome = await shareScoreImage(png.blob, awardPictureFileName(source.firstName, source.awardedAt),
        `${source.awardName}: ${awardPictureName(source)}`);
      // Shared or saved: the job is done. Closing the share sheet without sending leaves the window as it was.
      if (outcome !== 'cancelled') onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <QuestionShell open onClose={onClose} busy={busy} raised={raised} ariaLabel={W.title} title={W.title}
      footer={<>
        <QuestionCancel className={styles.btnGhost}>Close</QuestionCancel>
        <button type="button" className={styles.btnPrimary} disabled={!png || busy} onClick={() => { void send(); }}>
          {canShare ? W.share : W.save}
        </button>
      </>}>
      <div className={styles.formBody}>
        <div className={own.frame}>
          {png ? (
            // eslint-disable-next-line @next/next/no-img-element -- a picture made in this browser (blob:), not a served asset
            <img className={own.picture} src={png.url} width={1080} height={1080}
              alt={`${source.awardName}, ${awardPictureName(source)}, ${look.teamName}`} />
          ) : (
            <p className={own.waiting} role="status">{failed ? W.failed : W.making}</p>
          )}
        </div>
        {hasNote && (
          <div>
            <label className={styles.ppTickRow}>
              <input type="checkbox" checked={includeNote} disabled={busy} onChange={e => setIncludeNote(e.target.checked)} />
              <span>{W.includeNote}</span>
            </label>
            <p className={`${styles.formHint} ${own.under}`}>{W.noteLine}</p>
          </div>
        )}
        {warning && (
          <p className={styles.awardNear} role="status">
            <span className={styles.awardNearIcon} aria-hidden>!</span>
            <span>{warning}</span>
          </p>
        )}
        <p className={styles.formHint}>{canShare ? W.canShareLine : W.saveLine}</p>
      </div>
    </QuestionShell>
  );
}
