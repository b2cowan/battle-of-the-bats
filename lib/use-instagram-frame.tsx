'use client';
import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { INSTAGRAM_WORDS } from './club-news-words';
import { INSTAGRAM_ORIGIN, measuredHeight } from './instagram-frame-message';

/**
 * INSTAGRAM'S OWN POST FRAME, ADDED BY US AT A TAP (Club Website Stage 4 add-on; owner ruling 2026-12-04 "frame only", after the
 * build spike). The ONE place the frame is built, for the public post page (`components/public/InstagramPanel.tsx`) and the add
 * window's "Check how it looks" (`components/admin/kit/club/news/InstagramPreview.tsx`).
 *
 *  · Nothing exists before the tap (MUST 5): the frame is rendered only in `loading`/`loaded`, so the server renders none.
 *  · Sized from Instagram's own message: a `message` listener that accepts ONLY `origin === https://www.instagram.com` AND
 *    `source === this frame's window`, reads `{type:'MEASURE', details:{height}}` and nothing else, stores nothing, logs nothing.
 *  · Failure = no MEASURE within 10 seconds (a dead, private or embedding-off post, a blocker, Instagram down all look the same:
 *    the spike saw a dead post send only LOADING and a blocked one nothing). The frame and the listener go; never says why.
 *    A MEASURE under 20 px counts as none (the spike's dead post drew at 2 px: nobody would see it, and "didn't load here" is
 *    the honest line).
 *  · Clean-up (MUST 5): on failure and on unmount (a client navigation away, the window closing) the frame, the listener and the
 *    timer all go. With this route nothing of Instagram's ever runs on our page (no global, no listener, no request after).
 *  · Per tap, never remembered (MUST 4): no cookie, no localStorage, no sessionStorage, no address state.
 *  · Locked down (the stricter frame setting, ruled 2026-12-04, §625 call 4; built 2026-12-21): the frame carries a browser
 *    sandbox, so nothing inside Instagram's box can move the club's page (top navigation), open a pop-up window of its own, or
 *    raise an alert. Measured against Instagram's real box 2026-12-21 (`.probe/ig-spike/probe5-sandbox.cjs`): with no sandbox a
 *    script inside the frame DID move the club's page away; with this one it stays, and the photo, a carousel and a playing Reel
 *    are unchanged and a link inside the box still opens Instagram in a new tab.
 *    `allow-same-origin` is REQUIRED, not a convenience: without it the frame's messages arrive from origin "null", the
 *    sizing check above rejects them, and every box stays 2 px tall ("didn't load here"). Instagram's frame is a different
 *    origin from ours, so scripts + same-origin there does not let it reach our page.
 *    `allow-popups-to-escape-sandbox` lets the link it opens (Instagram itself) run as a normal tab, not a locked one.
 *    Never add `allow-top-navigation*`, `allow-modals` or `allow-forms`.
 */

export type InstagramFrameState = 'idle' | 'loading' | 'loaded' | 'failed';
const INSTAGRAM_WAIT_MS = 10_000;
export const INSTAGRAM_FRAME_SANDBOX = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation';

export function useInstagramFrame(src: string): { state: InstagramFrameState; start: () => void; frame: ReactNode; statusRef: RefObject<HTMLDivElement | null> } {
  const [state, setState] = useState<InstagramFrameState>('idle');
  const [height, setHeight] = useState(0);
  /** Each tap is a fresh frame (Check again, or the button back after a failure). */
  const [attempt, setAttempt] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);
  /** The polite status area both surfaces render; the tap moves focus to it, never into Instagram's frame. */
  const statusRef = useRef<HTMLDivElement>(null);
  const live = state === 'loading' || state === 'loaded';

  useEffect(() => { if (state === 'loading') statusRef.current?.focus(); }, [state]);

  useEffect(() => {
    if (!live) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== INSTAGRAM_ORIGIN) return;
      const win = frameRef.current?.contentWindow;
      if (!win || e.source !== win) return;
      const h = measuredHeight(e.data);
      if (h === null) return;
      setHeight(h);
      setState('loaded');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [live, attempt]);

  useEffect(() => {
    if (state !== 'loading') return;
    const timer = window.setTimeout(() => setState('failed'), INSTAGRAM_WAIT_MS);
    return () => window.clearTimeout(timer);
  }, [state, attempt]);

  const start = useCallback(() => { setHeight(0); setAttempt(a => a + 1); setState('loading'); }, []);

  const frame = live ? (
    <iframe
      key={attempt}
      ref={frameRef}
      src={src}
      title={INSTAGRAM_WORDS.frameTitle}
      referrerPolicy="strict-origin"
      sandbox={INSTAGRAM_FRAME_SANDBOX}
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      style={{
        display: 'block', width: '100%', maxWidth: 540, height, boxSizing: 'border-box',
        border: height ? '1px solid #dbdbdb' : 0, // token-exempt: Instagram's own box edge (build prompt), not a brand colour
        borderRadius: 3, background: 'transparent',
      }}
    />
  ) : null;
  return { state, start, frame, statusRef };
}
