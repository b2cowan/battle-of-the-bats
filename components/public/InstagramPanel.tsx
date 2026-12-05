'use client';
import kit from './ClubKit.module.css';
import styles from './InstagramPanel.module.css';
import { INSTAGRAM_POLICY_URL, INSTAGRAM_WORDS as W } from '@/lib/club-news-words';
import { useInstagramFrame } from '@/lib/use-instagram-frame';

/**
 * A NEWS POST'S INSTAGRAM PANEL (Club Website Stage 4 add-on; drawing tabs 1 and 2). The server page decides whether it renders
 * at all (MUST 12, `lib/club-news-instagram.ts`) and renders the plain "See this post on Instagram ↗" link under it, before and
 * after (MUST 3). This renders, on the server, only the notice and the button; the frame exists only after the tap (MUST 5).
 *
 * Order at every width: the notice, then the button (MUST 2: read before pressed). The tap moves focus to the polite status area
 * ("Loading from Instagram…"), never into Instagram's frame. Nothing is counted, timed or remembered (MUST 4, 7).
 */
export default function InstagramPanel({ src }: { src: string }) {
  const { state, start, frame, statusRef } = useInstagramFrame(src);
  const status = state === 'loading' ? W.loading : state === 'failed' ? W.failedPage : '';

  return (
    <div className={state === 'idle' ? styles.panel : styles.open}>
      <p className={styles.notice}>
        {W.noticePage}{' '}
        <a href={INSTAGRAM_POLICY_URL} target="_blank" rel="noopener noreferrer" className={styles.policy}>{W.policy} ↗</a>
      </p>
      <div ref={statusRef} tabIndex={-1} role="status" aria-live="polite"
        className={state === 'loading' ? styles.wait : state === 'failed' ? styles.failed : styles.quiet}>
        {status}
      </div>
      {frame}
      {(state === 'idle' || state === 'failed') && (
        <button type="button" className={`${kit.btn} ${kit.btnSecondary} ${kit.btnPhoneFull}`} onClick={start}>{W.show}</button>
      )}
    </div>
  );
}
