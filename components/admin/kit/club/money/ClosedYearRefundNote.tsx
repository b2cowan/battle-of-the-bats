'use client';

import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import fy from './FiscalYear.module.css';
import type { FiscalSetting } from '@/lib/club-fiscal-year';
import { closedYearRefundSentence, type RefundRecord } from '@/lib/hand-refund-words';

/**
 * ⚖ A HAND REFUND DATED IN A CLOSED FISCAL YEAR (Online payments Stage 4, C3; Ask 4 A, ruled 2026-12-14): one behaviour on
 * every path — the record keeps the real day, the book line goes on today — and the window SAYS so under the date as soon as
 * the date falls in a closed year, before saving. The button is unchanged. Used by the house league desk (ending a
 * registration with a refund, a price corrected below what was paid), Events' Refund by hand and a tournament team's hand
 * refund. The Ledger's own Add an entry still refuses a closed day (`ClosedDayField`): there the line is the only record.
 */

/** The club's years for a staff window (no closings), read once when the window opens; null until read or if it fails
 *  (the server still books the line on today and stamps the sent day — the sentence is the notice, not the rule). */
export function useClubFiscalYears(orgQuery: string): FiscalSetting | null {
  const [fiscal, setFiscal] = useState<FiscalSetting | null>(null);
  useEffect(() => {
    const ctl = new AbortController();
    // org-slug-ok: `orgQuery` is the screen's "orgSlug=…" carrier (with or without its "?"), passed in as a prop
    fetch(`/api/admin/club-books/fiscal-years?${orgQuery.replace(/^\?/, '')}`, { signal: ctl.signal })
      .then(r => (r.ok ? r.json() : null))
      .then(d => { if (d?.fiscal) setFiscal(d.fiscal as FiscalSetting); })
      .catch(() => { /* the note is a courtesy; the server holds the rule */ });
    return () => ctl.abort();
  }, [orgQuery]);
  return fiscal;
}

export default function ClosedYearRefundNote({ id, day, fiscal, record }: {
  id?: string; day: string; fiscal: FiscalSetting | null; record: RefundRecord;
}) {
  const text = closedYearRefundSentence(day, fiscal, record);
  if (!text) return null;
  return (
    <p className={fy.reopenedNote} id={id} role="status">
      <Lock size={14} aria-hidden /><span>{text}</span>
    </p>
  );
}
