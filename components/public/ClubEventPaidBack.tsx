'use client';

import { useEffect } from 'react';
import { paidNoteKey, spentFormMove } from '@/lib/event-paid-back';

/** The two halves of "Back from You're signed up goes to the event page" (the rule and why: lib/event-paid-back.ts). */

/** On the page that says the family paid: leave the note. Draws nothing. */
export function EventPaidNote({ eventHref }: { eventHref: string }) {
  useEffect(() => {
    try { window.sessionStorage.setItem(paidNoteKey(eventHref), '1'); } catch { /* storage off: Back behaves as it did */ }
  }, [eventHref]);
  return null;
}

/** The address behind this one in this tab's history, where the browser says (Navigation API); null when it doesn't. */
function previousPath(): string | null {
  const nav = (window as unknown as { navigation?: { currentEntry?: { index: number } | null; entries(): { url: string | null }[] } }).navigation;
  const at = nav?.currentEntry?.index ?? 0;
  const url = at > 0 ? nav!.entries()[at - 1]?.url : null;
  return url ? new URL(url).pathname : null;
}

/** Was this address loaded by Back? A move inside the app (a link) leaves the document's own navigation pointing elsewhere. */
function loadedByBack(): boolean {
  const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  return entry?.type === 'back_forward' && new URL(entry.name).pathname === window.location.pathname;
}

/** On the sign-up page, whatever it shows: a form already paid for, reached by Back, steps on to the event page. */
export function LeaveSpentSignupForm({ eventHref }: { eventHref: string }) {
  useEffect(() => {
    const look = (byBack: boolean) => {
      let noted = false;
      try {
        noted = window.sessionStorage.getItem(paidNoteKey(eventHref)) !== null;
        window.sessionStorage.removeItem(paidNoteKey(eventHref));
      } catch { return; }
      const eventPath = new URL(eventHref, window.location.href).pathname;
      const move = spentFormMove({ noted, byBack, previousPath: previousPath(), eventPath });
      if (move === 'back') window.history.back();
      else if (move === 'replace') window.location.replace(eventHref);
    };
    look(loadedByBack());
    // A browser that kept the page alive shows it again without loading it.
    const shownAgain = (e: PageTransitionEvent) => { if (e.persisted) look(true); };
    window.addEventListener('pageshow', shownAgain);
    return () => window.removeEventListener('pageshow', shownAgain);
  }, [eventHref]);
  return null;
}
