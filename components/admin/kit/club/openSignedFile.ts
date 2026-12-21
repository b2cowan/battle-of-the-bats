'use client';
/**
 * OPEN A FILE BEHIND A ONE-HOUR LINK (house league's registration record, a camp sign-up's window): the door at `url` is
 * POSTed to, so a prefetch never counts as an opening, and answers `{ url }`. Throws when the file didn't open.
 */
import { moneyFetch } from '@/lib/money-fetch';

export async function openSignedFile(url: string): Promise<void> {
  // A tab made on the press itself: a browser blocks one opened after the wait for the link (Safari above all).
  const tab = window.open('about:blank', '_blank');
  const r = await moneyFetch<{ url?: string }>(url, { method: 'POST' }).catch(() => null);
  if (!r?.ok || !r.data.url) { tab?.close(); throw new Error('not opened'); }
  if (tab) { tab.opener = null; tab.location.href = r.data.url; } else window.location.assign(r.data.url);
}
