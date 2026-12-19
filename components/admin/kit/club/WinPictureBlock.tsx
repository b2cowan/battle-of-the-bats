'use client';
import { useId, useState } from 'react';
import ck from './ClubKit.module.css';
import own from './WinPictureBlock.module.css';
import { WIN_PICTURE_WORDS as W, winPictureFileName, type WinPictureAnswer } from '@/lib/win-picture';
import { generateWinPictureBlob } from '@/lib/win-picture-draw';
import { KIT_PICTURE } from '@/lib/share-kit-picture';
import { shareScoreImage } from '@/lib/share-card';
import { usePortraitPicture } from '@/lib/hooks/usePortraitPicture';

/**
 * "Picture for Instagram" (Club Website Stage 9, Session 9D; drawing tab 5): the last block of News's win window and the
 * trophy window's (above its rare Remove door). A small preview of the portrait picture, made HERE in this browser, and Save
 * picture: the share sheet on a phone (straight to Instagram from there), a saved file elsewhere (the shipped path,
 * lib/share-card.ts). Refused, it says why in its place. Nothing is stored; FieldLogicHQ posts nothing.
 *
 * `waitFor`: a reason Save waits (the trophy window's unsaved changes: the picture is the trophy as saved).
 */
export default function WinPictureBlock({ answer, note, waitFor }: {
  answer: WinPictureAnswer;
  note: string;
  waitFor?: string | null;
}) {
  const words = answer.ok ? answer.words : null;
  const picture = usePortraitPicture(words, generateWinPictureBlob);
  const [busy, setBusy] = useState(false);
  const titleId = useId();

  async function save() {
    if (!words || !picture.png || busy) return;
    setBusy(true);
    try {
      await shareScoreImage(picture.png.blob, winPictureFileName(words), words.shareTitle);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={ck.field} role="group" aria-labelledby={titleId}>
      <span className={ck.label} id={titleId}>{W.title}</span>
      {!words ? <p className={ck.hint}>{!answer.ok && answer.reason}</p> : (
        <div className={own.row}>
          <div className={own.frame}>
            {picture.png ? (
              // eslint-disable-next-line @next/next/no-img-element -- a picture made in this browser (blob:), not a served asset
              <img className={own.picture} src={picture.png.url} width={KIT_PICTURE.width} height={KIT_PICTURE.height}
                alt={[words.chip, words.lead, words.big, words.small].filter(Boolean).join(', ')} />
            ) : <p className={own.waiting} role="status">{picture.failed ? W.failed : W.making}</p>}
          </div>
          <div className={own.side}>
            <p className={ck.hint}>{note}</p>
            {waitFor && <p className={`${ck.hint} ${own.wait}`}>{waitFor}</p>}
            <button type="button" className={`btn btn-outline ${own.save}`} disabled={!picture.png || busy || !!waitFor} onClick={() => void save()}>
              {W.save}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
