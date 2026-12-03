'use client';

import { useEffect } from 'react';
import { clubStaffMarkKey } from '@/lib/club-sponsor-counting';

/**
 * Marks this browser as one the club's own staff use (Club Website Stage 5, S4; owner ruling 2026-12-03 "mark the admin's
 * browser"), so the club's public pages opened in it add nothing to its sponsors' counts. Mounted once by the admin layout;
 * draws nothing. Storage the browser refuses (a private window that blocks it) is simply no mark.
 */
export default function ClubStaffBrowserMark({ orgSlug }: { orgSlug: string }) {
  useEffect(() => {
    try { window.localStorage.setItem(clubStaffMarkKey(orgSlug), '1'); } catch { /* no storage: no mark */ }
  }, [orgSlug]);
  return null;
}
