'use client';
/** "Open" on Your documents: asks for the one-hour link (the club's Audit log records the open first), then opens it. */
import { useState } from 'react';
import { YOURS } from '@/lib/club-people-reminder-words';
import styles from './documents.module.css';

export default function OpenOwnFile({ documentId }: { documentId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function open() {
    setBusy(true);
    setError(null);
    // The tab opens on the press (a pop-up opened after an await is blocked), then goes to the link.
    const tab = window.open('', '_blank');
    // The new tab gets no hold on this page (it loads a storage link), as every other prefetched-tab open does.
    if (tab) tab.opener = null;
    try {
      const res = await fetch(`/api/people/me/documents/${encodeURIComponent(documentId)}/file`, { method: 'POST' });
      const data = await res.json().catch(() => ({})) as { url?: string; error?: string };
      if (!res.ok || !data.url) { tab?.close(); setError(data.error ?? YOURS.openFailed); return; }
      if (tab) tab.location.href = data.url; else window.location.href = data.url;
    } catch {
      tab?.close();
      setError(YOURS.openFailed);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button type="button" className={styles.open} onClick={() => void open()} disabled={busy}>{YOURS.open}</button>
      {error && <span className={styles.error} role="alert">{error}</span>}
    </>
  );
}
