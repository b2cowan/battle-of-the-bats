'use client';
import { useEffect, useRef } from 'react';
import { INSTAGRAM_POLICY_URL, INSTAGRAM_WORDS as W } from '@/lib/club-news-words';
import { useInstagramFrame } from '@/lib/use-instagram-frame';
import css from './News.module.css';

/**
 * "Check how it looks" in Write a post (Club Website Stage 4 add-on; call 5, drawing tab 4 and tab 6's third phone). The same
 * frame as the public panel (`lib/use-instagram-frame.tsx`), in the admin's own browser, on their tap, with the window's notice
 * ("you opened it", /legal addendum). Nothing loads before the tap (MUST 5 covers the window and the News list); the parent mounts
 * it keyed by the link, so editing the link puts it back to its button, and closing the window removes the frame.
 * ⚠ MUST 11: nothing here says our roster check reads the post.
 */
export default function InstagramPreview({ src }: { src: string }) {
  const { state, start, frame, statusRef } = useInstagramFrame(src);
  const boxRef = useRef<HTMLDivElement>(null);
  // Instagram's box is about 600 px tall: once it loads, bring the box and the ticks under it into view (tab 4's note).
  useEffect(() => { if (state === 'loaded') boxRef.current?.scrollIntoView({ block: 'nearest' }); }, [state]);

  return (
    <div ref={boxRef} className={css.preview}>
      <p className={css.previewNote}>
        {W.noticeWindow}{' '}
        <a href={INSTAGRAM_POLICY_URL} target="_blank" rel="noopener noreferrer">{W.policy} ↗</a>
      </p>
      <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite"
        className={state === 'loading' ? css.previewWait : state === 'failed' ? css.previewFailed : css.previewQuiet}>
        {state === 'loading' ? W.loading : state === 'failed' ? W.failedWindow : ''}
      </div>
      {frame}
      {state === 'loaded' && <p className={css.previewNote}>{W.blankHint}</p>}
      {state !== 'loading' && (
        <button type="button" className="btn btn-outline" onClick={start}>{state === 'idle' ? W.check : W.checkAgain}</button>
      )}
    </div>
  );
}
