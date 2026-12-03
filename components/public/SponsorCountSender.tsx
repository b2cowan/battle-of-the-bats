'use client';

import { useEffect, useRef } from 'react';
import {
  clubStaffMarkKey, oncePerPage, sponsorNoteBody, sponsorPageKey, SPONSOR_COUNT_PATH,
  type SponsorCountKind, type SponsorCountPage,
} from '@/lib/club-sponsor-counting';

/**
 * THE PAGE'S SPONSOR NOTES (Club Website Enhancements Stage 5, Session 5B; plan §7 "Stage 5 asks S1–S18, RULED 2026-12-03").
 * A leaf inside a shipped sponsor component, which stays server-rendered: it draws one empty hidden span and watches the
 * sponsor area that holds it. Without a `page` it draws nothing and sends nothing (a preview passes none).
 *
 *   · OPEN once per page load, after the page has loaded (S2). The gate lives in a ref keyed by the page, so React's
 *     strict-mode second effect never doubles it and a client navigation to another division counts again (5A carry-forward).
 *   · SEEN once per page load, when the sponsor area first comes into view: an IntersectionObserver that disconnects on its
 *     first sighting (no timer, no scroll listener), behind the same keyed gate as the open — so a page the router hides
 *     and shows again (its effect cleaned up and re-run, as React's Activity does) is not seen twice (/review 5B).
 *   · CLICK when a sponsor's link is pressed (a click, or a middle-button press that opens it in a new tab). The link is
 *     never touched: no preventDefault, nothing waits on the note, and a failed note is swallowed (S3).
 *
 * The note carries only the club, the page, the kind and a pressed sponsor. It is sent without cookies or a referrer
 * (`credentials: 'omit'`, `referrerPolicy: 'no-referrer'`), and the route reads neither anyway. With scripts off nothing is
 * sent; the footnote says counts can be low as well as high.
 *
 * Sends nothing in a browser that runs the club (`clubStaffMarkKey`; S4, owner ruling 2026-12-03).
 */
export default function SponsorCountSender({ page }: { page?: SponsorCountPage }) {
  const marker = useRef<HTMLSpanElement>(null);
  const opened = useRef(oncePerPage());
  const seen = useRef(oncePerPage());
  const { org, surface, target } = page ?? {};

  useEffect(() => {
    const area = marker.current?.parentElement;
    if (!org || !surface || target === undefined || !area || isClubStaffBrowser(org)) return;
    const here = { org, surface, target };
    const send = (kind: SponsorCountKind, sponsor: string | null = null) => sendNote(sponsorNoteBody({ ...here, kind, sponsor }));

    const key = sponsorPageKey(here);
    if (opened.current(key)) send('open');

    const onPress = (e: MouseEvent) => {
      if (e.type === 'auxclick' && e.button !== 1) return;
      const link = e.target instanceof Element ? e.target.closest('a[data-sponsor]') : null;
      if (link && area.contains(link)) send('click', link.getAttribute('data-sponsor'));
    };
    area.addEventListener('click', onPress);
    area.addEventListener('auxclick', onPress);

    const watch = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      if (!entries.some(en => en.isIntersecting)) return;
      if (seen.current(key)) send('seen');
      watch?.disconnect();
    });
    watch?.observe(area);
    return () => {
      area.removeEventListener('click', onPress);
      area.removeEventListener('auxclick', onPress);
      watch?.disconnect();
    };
  }, [org, surface, target]);

  return page ? <span ref={marker} hidden /> : null;
}

function isClubStaffBrowser(org: string): boolean {
  try { return window.localStorage.getItem(clubStaffMarkKey(org)) === '1'; } catch { return false; }
}

/** Fire and forget: a note never waits, never retries and never shows a failure. No beacon fallback — a beacon would
 *  carry the site's cookies. */
function sendNote(body: string): void {
  void fetch(SPONSOR_COUNT_PATH, {
    method: 'POST', body, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
  }).catch(() => { /* a failed note changes nothing */ });
}
