'use client';
/**
 * lib/hooks/useClubNoticeBoxes.ts — A CLUB PAGE LEFT OPEN CORRECTS ITS NOTICE AND ITS CLOSED PLACES WHEN THE VISITOR COMES BACK
 * (Club Website loose ends, Session B; owner 2026-12-21).
 *
 * The page hands the two boxes in already said. A box takes ITSELF down at its own end time, but a Reopen or an "End now" is only
 * seen on the next load, so a family who left the tab open kept reading "Lions Park is closed today" after the club reopened it.
 * Now, when the tab has been out of sight for a minute or more and comes back, ONE small public read asks again
 * (`/api/public/club-notices/{club}`) and the boxes are replaced. Never a timer, never a loop: a visitor who never leaves the
 * tab costs nothing, and short trips (a text, a code) cost nothing.
 *
 * A read that fails, is refused or is slower than a later one is ignored: the page keeps what it shows (a database blip must not
 * say a closure was reopened).
 */
import { useEffect, useState } from 'react';
import type { ClubNoticeBoxes } from '../club-frame-data';

/** How long the tab must have been out of sight before it asks again. */
export const NOTICE_AWAY_MS = 60_000;

/** The one rule, apart from the browser so it can be tested. */
export function asksAgain(hiddenAt: number | null, now: number): boolean {
  return hiddenAt !== null && now - hiddenAt >= NOTICE_AWAY_MS;
}

/** A page that LOADS out of sight (a link opened in a new tab) has been unseen since it loaded: its clock starts then, not at a later hide. */
export function initialHiddenAt(visibility: string, now: number): number | null {
  return visibility === 'hidden' ? now : null;
}

/** Only an answer that has the two boxes in their shape is taken; anything else leaves the page as it is. */
export function takeBoxes(answer: unknown): ClubNoticeBoxes | null {
  if (!answer || typeof answer !== 'object') return null;
  const a = answer as Record<string, unknown>;
  if (!('notice' in a) || !('closures' in a)) return null;
  return { notice: (a.notice ?? null) as ClubNoticeBoxes['notice'], closures: (a.closures ?? null) as ClubNoticeBoxes['closures'] };
}

export function useClubNoticeBoxes(slug: string, { notice, closures }: ClubNoticeBoxes, enabled: boolean): ClubNoticeBoxes {
  const [boxes, setBoxes] = useState<ClubNoticeBoxes>({ notice, closures });
  // A new render from the server (a navigation, a refresh) is newer than anything asked for before it.
  // (Compared by the two boxes themselves: the caller builds its pair afresh on every render.)
  const [from, setFrom] = useState({ notice, closures });
  if (from.notice !== notice || from.closures !== closures) { setFrom({ notice, closures }); setBoxes({ notice, closures }); }

  useEffect(() => {
    if (!enabled) return;
    let hiddenAt: number | null = initialHiddenAt(document.visibilityState, Date.now());
    let asked = 0;
    let gone = false;
    const onChange = () => {
      if (document.visibilityState === 'hidden') { hiddenAt = hiddenAt ?? Date.now(); return; }
      if (!asksAgain(hiddenAt, Date.now())) { hiddenAt = null; return; }
      hiddenAt = null;
      const mine = ++asked;
      fetch(`/api/public/club-notices/${encodeURIComponent(slug)}`, { cache: 'no-store' })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          const next = takeBoxes(d);
          if (next && !gone && mine === asked) setBoxes(next);
        })
        .catch(() => {});
    };
    document.addEventListener('visibilitychange', onChange);
    return () => { gone = true; document.removeEventListener('visibilitychange', onChange); };
  }, [slug, enabled]);

  return boxes;
}
